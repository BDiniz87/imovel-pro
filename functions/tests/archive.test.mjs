import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { getFirestore } from "firebase-admin/firestore";

// Impede a execução acidental no banco de produção.
if (!process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("Execute os testes utilizando o emulador.");
}

process.env.GCLOUD_PROJECT = "demo-imovelpro";

process.env.FIREBASE_CONFIG = JSON.stringify({
    projectId: "demo-imovelpro"
});

const { changePropertyArchiveStatus } = await import("../index.js");

const db = getFirestore();

const propertyId = "test-archive-property";
const adminUid = "admin-test";

const propertyRef = db.collection("properties").doc(propertyId);
const publicRef = db.collection("publicProperties").doc(propertyId);

// Executa a Cloud Function com uma identidade simulada.
function executeAction(action, uid = adminUid) {

    return changePropertyArchiveStatus.run({

        auth: uid ? { uid } : undefined,

        data: {
            propertyId,
            action
        }

    });
}

// Prepara um imóvel para os testes.
async function seedProperty(status) {

    await propertyRef.set({
        title: "Casa de teste",
        status,
        photos: {
            images: [{ path: "foto-teste.webp" }],
            coverImage: "foto-teste.webp"
        }
    });

    await publicRef.delete();

    if (status === "published") {
        await publicRef.set({
            title: "Casa de teste"
        });
    }
}

before(async () => {

    await db.collection("admins").doc(adminUid).set({
        active: true,
        role: "admin"
    });

    await db.collection("admins").doc("inactive-admin").set({
        active: false,
        role: "admin"
    });

});

after(async () => {
    await db.terminate();
});

test("Arquiva rascunhos e imóveis ocultos", async () => {

    for (const status of ["draft", "hidden"]) {

        await seedProperty(status);

        await executeAction("archive");

        const snapshot = await propertyRef.get();

        assert.equal(snapshot.data().status, "archived");
    }

});

test("Arquiva imóvel publicado e remove anúncio público", async () => {

    await seedProperty("published");

    await executeAction("archive");

    const snapshot = await propertyRef.get();
    const publicSnapshot = await publicRef.get();

    assert.equal(snapshot.data().status, "archived");
    assert.equal(snapshot.data().updatedBy, adminUid);
    assert.equal(snapshot.data().photos.coverImage, "foto-teste.webp");

    assert.equal(publicSnapshot.exists, false);

});

test("Restaura imóvel como oculto, preservando os dados", async () => {

    await seedProperty("archived");

    await executeAction("restore");

    const snapshot = await propertyRef.get();

    assert.equal(snapshot.data().status, "hidden");
    assert.equal(snapshot.data().title, "Casa de teste");
    assert.equal(snapshot.data().photos.images.length, 1);
    assert.equal((await publicRef.get()).exists, false);

});

test("Rejeita usuários sem autorização", async () => {

    await seedProperty("draft");

    await assert.rejects(
        () => executeAction("archive", null),
        { code: "unauthenticated" }
    );

    for (const uid of ["common-user", "inactive-admin"]) {

        await assert.rejects(
            () => executeAction("archive", uid),
            { code: "permission-denied" }
        );

    }

    assert.equal((await propertyRef.get()).data().status, "draft");

});

test("Rejeita transições e ações inválidas", async () => {

    await seedProperty("draft");

    await assert.rejects(
        () => executeAction("restore"),
        { code: "failed-precondition" }
    );

    await assert.rejects(
        () => executeAction("invalid"),
        { code: "invalid-argument" }
    );

    await seedProperty("archived");

    await assert.rejects(
        () => executeAction("archive"),
        { code: "failed-precondition" }
    );

});