import test, { before, after } from "node:test";
import assert from "node:assert/strict";

import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

// Impede a execução acidental em produção.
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

const { changePropertyPublicationStatus } = await import("../index.js");

const { servePublicPropertyImage } = await import(
    "../publicPropertyImage.js"
);

const db = getFirestore();
const bucket = getStorage().bucket();

const adminUid = "publication-admin";
const propertyId = "test-publication-property";

const propertyRef = db.collection("properties").doc(propertyId);
const publicRef = db.collection("publicProperties").doc(propertyId);

const photoPath = `properties/${propertyId}/photos/fachada.webp`;

const privateLocation = {

    city: "Botucatu",
    state: "SP",
    neighborhood: "Centro",
    street: "Rua de teste",
    number: "150",
    complement: "Casa 2",
    zipCode: "18600-000",
    visibility: "neighborhood"

};

// Prepara um imóvel válido para publicação.
async function seedProperty(overrides = {}) {

    await publicRef.delete();

    await propertyRef.set({

        title: "Casa de teste",
        description: "Casa espaçosa com excelente localização.",
        type: "casa",
        subtype: null,
        status: "draft",
        featured: false,

        purposes: ["venda"],

        salePrice: 500000,
        salePriceOnRequest: false,
        saleStatus: "available",

        rentPrice: null,
        rentPriceOnRequest: false,
        rentStatus: null,

        characteristics: {
            bedrooms: 3,
            suites: 1,
            bathrooms: 2,
            halfBathrooms: 0,
            parkingSpaces: 2,
            rooms: null,
            floor: null
        },

        areas: {
            landArea: 300,
            builtArea: 180,
            privateArea: null
        },

        costs: {
            condominiumFee: null,
            iptu: {
                amount: null,
                frequency: null
            }
        },

        features: {
            property: ["Piscina"],
            condominium: [],
            custom: []
        },

        location: { ...privateLocation },

        photos: {
            images: [
                {
                    name: "fachada.webp",
                    path: photoPath
                }
            ],
            coverImage: photoPath
        },

        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: adminUid,
        updatedBy: adminUid,
        publishedAt: null,

        ...overrides

    });

}

// Executa a Cloud Function com uma identidade simulada.
function executeAction(action, uid = adminUid, id = propertyId) {

    return changePropertyPublicationStatus.run({

        auth: uid ? { uid } : undefined,

        data: {
            propertyId: id,
            action
        }

    });

}

// Simula uma requisição HTTP de fotografia.
async function requestPhoto(
    id = propertyId,
    fileName = "fachada.webp",
    method = "GET"
) {

    const request = {
        method,

        query: {
            propertyId: id,
            fileName
        }
    };

    const response = {

        statusCode: 200,
        headers: {},
        body: null,

        set(name, value) {
            this.headers[name] = value;
            return this;
        },

        status(code) {
            this.statusCode = code;
            return this;
        },

        send(body) {
            this.body = body;
            return this;
        }

    };

    await servePublicPropertyImage(request, response);

    return response;

}

before(async () => {

    await db.collection("admins").doc(adminUid).set({
        active: true,
        role: "admin"
    });

    await db.collection("admins").doc("publication-inactive").set({
        active: false,
        role: "admin"
    });

    await bucket.file(photoPath).save(
        Buffer.from("Fotografia de teste"),
        {
            resumable: false,
            contentType: "image/webp"
        }
    );

});

after(async () => {

    await db.terminate();

});

test("Publica um imóvel válido sem expor metadados privados", async () => {

    await seedProperty();

    const result = await executeAction("publish");

    const privateData = (await propertyRef.get()).data();
    const publicData = (await publicRef.get()).data();

    assert.equal(result.status, "published");
    assert.equal(privateData.status, "published");
    assert.equal(privateData.updatedBy, adminUid);

    assert.equal(publicData.title, privateData.title);
    assert.equal(publicData.salePrice, 500000);
    assert.deepEqual(publicData.photoPaths, [photoPath]);

    assert.ok(privateData.publishedAt);
    assert.ok(publicData.publishedAt);

    for (const field of [
        "createdAt",
        "createdBy",
        "updatedAt",
        "updatedBy",
        "status"
    ]) {
        assert.equal(Object.hasOwn(publicData, field), false);
    }

});

test("Respeita os três níveis de privacidade do endereço", async () => {

    const expectedLocations = {

        full: {
            ...privateLocation,
            visibility: "full"
        },

        neighborhood: {
            visibility: "neighborhood",
            city: "Botucatu",
            state: "SP",
            neighborhood: "Centro"
        },

        hidden: {
            visibility: "hidden"
        }

    };

    for (const visibility of ["full", "neighborhood", "hidden"]) {

        await seedProperty({
            location: {
                ...privateLocation,
                visibility,
                privateNote: "Informação que não deve ser publicada"
            }
        });

        await executeAction("publish");

        const publicData = (await publicRef.get()).data();
        const privateData = (await propertyRef.get()).data();

        assert.deepEqual(
            publicData.location,
            expectedLocations[visibility]
        );

        assert.equal(
            privateData.location.street,
            privateLocation.street
        );

    }

});

test("Oculta e republica preservando a data da primeira publicação", async () => {

    await seedProperty();

    await executeAction("publish");

    const firstPublication = (await propertyRef.get()).data();

    await executeAction("hide");

    const hiddenProperty = (await propertyRef.get()).data();

    assert.equal(hiddenProperty.status, "hidden");
    assert.equal((await publicRef.get()).exists, false);
    assert.equal((await bucket.file(photoPath).exists())[0], true);

    assert.deepEqual(
        hiddenProperty.photos,
        firstPublication.photos
    );

    await propertyRef.update({
        "location.visibility": "hidden"
    });

    await executeAction("publish");

    const republishedProperty = (await propertyRef.get()).data();
    const publicData = (await publicRef.get()).data();

    assert.ok(
        republishedProperty.publishedAt.isEqual(
            firstPublication.publishedAt
        )
    );

    assert.deepEqual(publicData.location, {
        visibility: "hidden"
    });

});

test("Publica preço sob consulta e exclui finalidades concluídas", async () => {

    await seedProperty({

        purposes: ["venda", "aluguel"],

        salePrice: null,
        salePriceOnRequest: true,
        saleStatus: "available",

        rentPrice: 2500,
        rentPriceOnRequest: false,
        rentStatus: "rented"

    });

    await executeAction("publish");

    const publicData = (await publicRef.get()).data();

    assert.deepEqual(publicData.purposes, ["venda"]);
    assert.equal(publicData.salePrice, null);
    assert.equal(publicData.salePriceOnRequest, true);

    assert.equal(Object.hasOwn(publicData, "rentPrice"), false);
    assert.equal(Object.hasOwn(publicData, "rentStatus"), false);
    assert.equal(Object.hasOwn(publicData, "rentPriceOnRequest"), false);

});

test("Rejeita imóveis com informações obrigatórias ausentes", async () => {

    await seedProperty({

        description: "",
        salePrice: null

    });

    await assert.rejects(
        () => executeAction("publish"),
        error => {

            assert.equal(error.code, "failed-precondition");
            assert.ok(Array.isArray(error.details.errors));

            return true;

        }
    );

    assert.equal((await publicRef.get()).exists, false);
    assert.equal((await propertyRef.get()).data().status, "draft");

});

test("Rejeita imóveis sem fotos, com arquivos ausentes ou de outro imóvel", async () => {

    // Galeria vazia.
    await seedProperty({
        photos: {
            images: [],
            coverImage: null
        }
    });

    await assert.rejects(
        () => executeAction("publish"),
        { code: "failed-precondition" }
    );

    // Caminho válido, mas arquivo inexistente.
    const missingPath =
        `properties/${propertyId}/photos/ausente.webp`;

    await seedProperty({
        photos: {
            images: [
                { name: "ausente.webp", path: missingPath }
            ],
            coverImage: missingPath
        }
    });

    await assert.rejects(
        () => executeAction("publish"),
        { code: "failed-precondition" }
    );

    // Fotografia vinculada a outro imóvel.
    const otherPath = "properties/other-property/photos/foto.webp";

    await seedProperty({
        photos: {
            images: [
                { name: "foto.webp", path: otherPath }
            ],
            coverImage: otherPath
        }
    });

    await assert.rejects(
        () => executeAction("publish"),
        { code: "failed-precondition" }
    );

    assert.equal((await publicRef.get()).exists, false);

});

test("Rejeita situações inválidas de publicação e ocultação", async () => {

    for (const status of ["archived", "deleting", "published"]) {

        await seedProperty({ status });

        await assert.rejects(
            () => executeAction("publish"),
            { code: "failed-precondition" }
        );

    }

    await seedProperty({
        saleStatus: "sold"
    });

    await assert.rejects(
        () => executeAction("publish"),
        { code: "failed-precondition" }
    );

    await seedProperty();

    await assert.rejects(
        () => executeAction("hide"),
        { code: "failed-precondition" }
    );

});

test("Rejeita usuários sem autorização e parâmetros inválidos", async () => {

    await seedProperty();

    await assert.rejects(
        () => executeAction("publish", null),
        { code: "unauthenticated" }
    );

    for (const uid of ["common-user", "publication-inactive"]) {

        await assert.rejects(
            () => executeAction("publish", uid),
            { code: "permission-denied" }
        );

    }

    await assert.rejects(
        () => executeAction("invalid-action"),
        { code: "invalid-argument" }
    );

    await assert.rejects(
        () => executeAction("publish", adminUid, "../invalid"),
        { code: "invalid-argument" }
    );

    assert.equal((await publicRef.get()).exists, false);
    assert.equal((await propertyRef.get()).data().status, "draft");

});

test("Fotografias ficam acessíveis somente durante a publicação", async () => {

    await seedProperty();

    // Imóvel em rascunho.
    let response = await requestPhoto();

    assert.equal(response.statusCode, 404);

    // Publica o imóvel.
    await executeAction("publish");

    response = await requestPhoto();

    assert.equal(response.statusCode, 200);

    assert.equal(
        response.headers["Content-Type"],
        "image/webp"
    );

    assert.equal(
        response.headers["Cache-Control"],
        "private, no-store"
    );

    assert.ok(Buffer.isBuffer(response.body));

    assert.equal(
        response.body.toString(),
        "Fotografia de teste"
    );

    // Retira o imóvel do site.
    await executeAction("hide");

    response = await requestPhoto();

    assert.equal(response.statusCode, 404);

    // Confirma que a fotografia não foi excluída.
    assert.equal(
        (await bucket.file(photoPath).exists())[0],
        true
    );

    // Publica novamente.
    await executeAction("publish");

    response = await requestPhoto();

    assert.equal(response.statusCode, 200);

});

test("Bloqueia fotografias que não pertencem à galeria pública", async () => {

    await seedProperty();

    await executeAction("publish");

    const orphanPath =
        `properties/${propertyId}/photos/orfa.webp`;

    // Cria um arquivo que existe no Storage,
    // mas não pertence à galeria publicada.
    await bucket.file(orphanPath).save(
        Buffer.from("Fotografia privada"),
        {
            resumable: false,
            contentType: "image/webp"
        }
    );

    try {

        const response = await requestPhoto(
            propertyId,
            "orfa.webp"
        );

        assert.equal(response.statusCode, 404);

    } finally {

        await bucket.file(orphanPath).delete({
            ignoreNotFound: true
        });

    }

});

test("Rejeita parâmetros e métodos HTTP inválidos", async () => {

    const invalidRequests = [

        ["../invalid", "fachada.webp"],

        [propertyId, "../fachada.webp"],

        [propertyId, "fachada.jpg"],

        [propertyId, ""],

        ["", "fachada.webp"]

    ];

    for (const [id, fileName] of invalidRequests) {

        const response = await requestPhoto(
            id,
            fileName
        );

        assert.equal(response.statusCode, 400);

    }

    const response = await requestPhoto(
        propertyId,
        "fachada.webp",
        "POST"
    );

    assert.equal(response.statusCode, 405);

});

test("Trata fotografias indisponíveis no Storage", async () => {

    await seedProperty();

    await executeAction("publish");

    // Simula um arquivo removido indevidamente do Storage.
    await bucket.file(photoPath).delete();

    try {

        const response = await requestPhoto();

        assert.equal(response.statusCode, 404);

    } finally {

        // Restaura o arquivo utilizado pelos testes.
        await bucket.file(photoPath).save(
            Buffer.from("Fotografia de teste"),
            {
                resumable: false,
                contentType: "image/webp"
            }
        );

    }

});