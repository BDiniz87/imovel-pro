import {
    collection,
    doc,
    getDocFromServer,
    getDocsFromServer,
    addDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { auth, db } from "./firebase.js";

const propertiesRef = collection(db, "properties");

// Retorna todos os imóveis cadastrados.
export async function getProperties() {

    const snapshot = await getDocsFromServer(propertiesRef);

    return snapshot.docs.map(document => ({
        ...document.data(),
        id: document.id
    }));
}

// Busca um imóvel pelo identificador.
export async function getPropertyById(id) {

    const snapshot = await getDocFromServer(
        doc(propertiesRef, id)
    );

    if (!snapshot.exists()) {
        return null;
    }

    return {
        ...snapshot.data(),
        id: snapshot.id
    };
}

// Cria um novo rascunho.
export async function createProperty(property) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Sessão expirada.");
    }

    const reference = await addDoc(propertiesRef, {
        ...property,

        status: "draft",

        photos: {
            images: [],
            coverImage: null
        },

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        publishedAt: null,

        createdBy: user.uid,
        updatedBy: user.uid
    });

    return reference.id;
}

// Atualiza os dados de um imóvel existente.
export async function updateProperty(id, property) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Sessão expirada.");
    }

    await updateDoc(doc(propertiesRef, id), {
        ...property,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid
    });
}