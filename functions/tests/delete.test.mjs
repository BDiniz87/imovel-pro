import { test, before, after } from "node:test";
import assert from "node:assert/strict";

import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

// Impede a execução dos testes fora dos emuladores.
if (
    !process.env.FIRESTORE_EMULATOR_HOST ||
    !process.env.FIREBASE_STORAGE_EMULATOR_HOST
) {
    throw new Error("Execute os testes utilizando os emuladores.");
}

process.env.GCLOUD_PROJECT = "demo-imovelpro";

process.env.FIREBASE_CONFIG = JSON.stringify({
    projectId: "demo-imovelpro",
    storageBucket: "demo-imovelpro.appspot.com"
});

const { deleteProperty } = await import("../index.js");

const db = getFirestore();
const bucket = getStorage().bucket();

const adminUid = "delete-admin";
const inactiveUid = "delete-inactive";

// Executa a Cloud Function como administrador.
function executeDelete(propertyId, uid = adminUid) {

    return deleteProperty.run({
        auth: uid ? { uid } : undefined,
        data: { propertyId }
    });

}

// Cria um imóvel de teste.
async function createProperty(propertyId, status) {

    await db.collection("properties").doc(propertyId).set({
        title: "Imóvel de teste",
        status,
        photos: {
            coverImage: null,
            images: []
        }
    });

}

// Cria uma fotografia simulada no Storage.
async function createPhoto(propertyId, fileName) {

    const path = `properties/${propertyId}/photos/${fileName}`;

    const file = bucket.file(path);

    await file.save(Buffer.from("Fotografia de teste"), {
        resumable: false,
        contentType: "image/webp"
    });

    return file;

}

// Verifica se o imóvel ainda existe.
async function propertyExists(propertyId) {

    const snapshot = await db
        .collection("properties")
        .doc(propertyId)
        .get();

    return snapshot.exists;

}

// Prepara os usuários utilizados nos testes.
before(async () => {

    await db.collection("admins").doc(adminUid).set({
        active: true,
        role: "admin"
    });

    await db.collection("admins").doc(inactiveUid).set({
        active: false,
        role: "admin"
    });

});

after(async () => {

    await db.terminate();

});

// Imóveis que podem ser excluídos.
test("Exclui imóveis em rascunho, ocultos e arquivados", async () => {

    for (const status of ["draft", "hidden", "archived"]) {

        const propertyId = `delete-test-${status}`;

        await createProperty(propertyId, status);

        const result = await executeDelete(propertyId);

        assert.equal(result.deleted, true);
        assert.equal(await propertyExists(propertyId), false);

    }

});

// Exclusão de fotografias e preservação de outros imóveis.
test("Exclui fotografias sem afetar outros imóveis", async () => {

    const propertyId = "delete-test-photos";
    const otherPropertyId = "delete-test-photos-other";

    await createProperty(propertyId, "hidden");
    await createProperty(otherPropertyId, "hidden");

    const photo1 = await createPhoto(propertyId, "photo1.webp");
    const photo2 = await createPhoto(propertyId, "photo2.webp");
    const otherPhoto = await createPhoto(otherPropertyId, "other.webp");

    const publicRef = db.collection("publicProperties").doc(propertyId);

    await publicRef.set({
        title: "Publicação de teste"
    });

    await executeDelete(propertyId);

    assert.equal((await photo1.exists())[0], false);
    assert.equal((await photo2.exists())[0], false);
    assert.equal((await otherPhoto.exists())[0], true);

    assert.equal(await propertyExists(propertyId), false);
    assert.equal(await propertyExists(otherPropertyId), true);
    assert.equal((await publicRef.get()).exists, false);

});

// Imóveis publicados precisam ser retirados do site.
test("Impede a exclusão de imóveis publicados", async () => {

    const propertyId = "delete-test-published";

    await createProperty(propertyId, "published");

    const photo = await createPhoto(propertyId, "photo.webp");

    await assert.rejects(
        () => executeDelete(propertyId),
        { code: "failed-precondition" }
    );

    assert.equal(await propertyExists(propertyId), true);
    assert.equal((await photo.exists())[0], true);

});

// Proteção contra usuários sem autorização.
test("Rejeita usuários sem autorização", async () => {

    const propertyId = "delete-test-forbidden";

    await createProperty(propertyId, "draft");

    await assert.rejects(
        () => executeDelete(propertyId, null),
        { code: "unauthenticated" }
    );

    for (const uid of ["unknown-user", inactiveUid]) {

        await assert.rejects(
            () => executeDelete(propertyId, uid),
            { code: "permission-denied" }
        );

    }

    assert.equal(await propertyExists(propertyId), true);

});

// Proteção contra identificadores inválidos.
test("Rejeita identificadores inválidos", async () => {

    for (const propertyId of [null, "", 123, "../outro-imovel"]) {

        await assert.rejects(
            () => executeDelete(propertyId),
            { code: "invalid-argument" }
        );

    }

});

// Simula uma exclusão anteriormente interrompida.
test("Permite concluir uma exclusão pendente", async () => {

    const propertyId = "delete-test-pending";

    await createProperty(propertyId, "deleting");

    const photo = await createPhoto(propertyId, "remaining.webp");

    const result = await executeDelete(propertyId);

    assert.equal(result.deleted, true);
    assert.equal(await propertyExists(propertyId), false);
    assert.equal((await photo.exists())[0], false);

});

// Uma solicitação repetida não deve causar erro.
test("Permite repetir uma exclusão já concluída", async () => {

    const propertyId = "delete-test-repeat";

    await createProperty(propertyId, "draft");

    await executeDelete(propertyId);

    const result = await executeDelete(propertyId);

    assert.equal(result.deleted, true);
    assert.equal(await propertyExists(propertyId), false);

});