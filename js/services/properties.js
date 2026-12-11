import {
    collection,
    getDocsFromServer
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { db } from "./firebase.js";

const propertiesRef = collection(db, "properties");

// Retorna todos os imóveis cadastrados.
export async function getProperties() {
    const snapshot = await getDocsFromServer(propertiesRef);

    return snapshot.docs.map((document) => ({
        ...document.data(),
        id: document.id
    }));
}