import { readFileSync } from "node:fs";
import { test, before, after } from "node:test";

import {
    initializeTestEnvironment,
    assertSucceeds,
    assertFails
} from "@firebase/rules-unit-testing";

import {
    doc,
    setDoc,
    updateDoc,
    serverTimestamp
} from "firebase/firestore";

import {
    ref,
    uploadBytes,
    getMetadata,
    deleteObject
} from "firebase/storage";

const projectId = "demo-imovelpro";

let env, admin, inactive, visitor, anonymous;

const image = new Uint8Array([1, 2, 3, 4]);
const metadata = { contentType: "image/webp" };

before(async () => {

    env = await initializeTestEnvironment({
        projectId,

        firestore: {
            host: "127.0.0.1",
            port: 8080,
            rules: readFileSync(
                new URL("../firestore.rules", import.meta.url), "utf8"
            )
        },

        storage: {
            host: "127.0.0.1",
            port: 9199,
            rules: readFileSync(
                new URL("../storage.rules", import.meta.url), "utf8"
            )
        }
    });

    await env.clearFirestore();
    await env.clearStorage();

    await env.withSecurityRulesDisabled(async context => {

        const db = context.firestore();

        await setDoc(doc(db, "admins", "admin"), {
            active: true,
            role: "admin"
        });

        await setDoc(doc(db, "admins", "inactive"), {
            active: false,
            role: "admin"
        });

        for (const status of ["draft", "hidden", "published", "archived"]) {

            await setDoc(doc(db, "properties", status), {
                status,
                photos: {
                    images: [],
                    coverImage: null
                }
            });
        }
    });

    admin = env.authenticatedContext("admin");
    inactive = env.authenticatedContext("inactive");
    visitor = env.authenticatedContext("visitor");
    anonymous = env.unauthenticatedContext();
});

after(async () => {
    if (env) await env.cleanup();
});

function photoRef(context, id, name = "teste.webp") {

    return ref(
        context.storage(`gs://${projectId}.appspot.com`),
        `properties/${id}/photos/${name}`
    );
}

function updatePhotos(context, id, uid = "admin") {

    const path = `properties/${id}/photos/teste.webp`;

    return updateDoc(
        doc(context.firestore(), "properties", id),
        {
            photos: {
                images: [{ name: "teste.webp", path }],
                coverImage: path
            },
            updatedAt: serverTimestamp(),
            updatedBy: uid
        }
    );
}

test("Administrador pode enviar, consultar e excluir fotografias", async () => {

    for (const id of ["draft", "hidden"]) {

        const photo = photoRef(admin, id);

        await assertSucceeds(uploadBytes(photo, image, metadata));
        await assertSucceeds(getMetadata(photo));
        await assertSucceeds(deleteObject(photo));
    }
});

test("Administrador pode atualizar a galeria no Firestore", async () => {

    await assertSucceeds(updatePhotos(admin, "draft"));
    await assertSucceeds(updatePhotos(admin, "hidden"));
});

test("Usuários sem autorização não podem acessar ou alterar fotografias", async () => {

    const photo = photoRef(admin, "draft");

    await assertSucceeds(uploadBytes(photo, image, metadata));

    for (const context of [inactive, visitor, anonymous]) {

        await assertFails(getMetadata(photoRef(context, "draft")));

        await assertFails(uploadBytes(
            photoRef(context, "draft", "outra.webp"),
            image,
            metadata
        ));

        await assertFails(deleteObject(photoRef(context, "draft")));

        await assertFails(updatePhotos(context, "draft"));
    }

    await assertSucceeds(deleteObject(photo));
});

test("Imóveis publicados e arquivados não permitem alterações", async () => {

    for (const id of ["published", "archived"]) {

        await assertFails(uploadBytes(
            photoRef(admin, id), image, metadata
        ));

        await assertFails(updatePhotos(admin, id));
    }
});

test("Arquivos fora do padrão são rejeitados", async () => {

    await assertFails(uploadBytes(
        photoRef(admin, "draft", "teste.jpg"),
        image,
        { contentType: "image/jpeg" }
    ));

    await assertFails(uploadBytes(
        photoRef(admin, "draft"),
        image,
        { contentType: "application/pdf" }
    ));

    await assertFails(uploadBytes(
        photoRef(admin, "draft"),
        new Uint8Array(5 * 1024 * 1024),
        metadata
    ));
});

test("Não permite enviar fotografia para imóvel inexistente", async () => {

    await assertFails(uploadBytes(
        photoRef(admin, "inexistente"),
        image,
        metadata
    ));
});