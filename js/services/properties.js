import {
    collection,
    getDocsFromServer,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { auth, db } from "./firebase.js";

const propertiesRef = collection(db, "properties");

// Retorna todos os imóveis cadastrados.
export async function getProperties() {
    const snapshot = await getDocsFromServer(propertiesRef);

    return snapshot.docs.map((document) => ({
        ...document.data(),
        id: document.id
    }));
}

// Cria exclusivamente um novo rascunho e retorna seu ID.
export async function createProperty(property) {
    const user = auth.currentUser;
    if (!user) throw new Error("Sessão expirada.");

    const reference = await addDoc(propertiesRef, {
        ...property,
        status: "draft",
        photos: { images: [], coverImage: null },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        publishedAt: null,
        createdBy: user.uid,
        updatedBy: user.uid
    });

    return reference.id;
}
