import {
    collection,
    doc,
    getDocsFromServer,
    getDocFromServer,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { db } from "./firebase.js";

// Coleção destinada exclusivamente à divulgação.
const publicPropertiesRef = collection(db, "publicProperties");

// Endpoint responsável pelas fotografias públicas.
const imageEndpoint =
    "https://southamerica-east1-imovelpro-bdiniz.cloudfunctions.net/getPublicPropertyImage";

// Retorna os imóveis publicados, do mais recente ao mais antigo.
export async function getPublicProperties() {

    const propertiesQuery = query(
        publicPropertiesRef,
        orderBy("publishedAt", "desc")
    );

    const snapshot = await getDocsFromServer(propertiesQuery);

    return snapshot.docs.map(document => ({
        ...document.data(),
        id: document.id
    }));

}

// Consulta um imóvel publicado pelo identificador.
export async function getPublicPropertyById(propertyId) {

    if (
        typeof propertyId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,150}$/.test(propertyId)
    ) {
        return null;
    }

    const snapshot = await getDocFromServer(
        doc(publicPropertiesRef, propertyId)
    );

    if (!snapshot.exists()) {
        return null;
    }

    return {
        ...snapshot.data(),
        id: snapshot.id
    };

}

// Constrói a URL pública de uma fotografia.
export function getPublicPropertyImageUrl(propertyId, path) {

    if (
        typeof propertyId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,150}$/.test(propertyId) ||
        typeof path !== "string"
    ) {
        return null;
    }

    const prefix = `properties/${propertyId}/photos/`;

    if (!path.startsWith(prefix)) {
        return null;
    }

    const fileName = path.slice(prefix.length);

    if (!/^[a-zA-Z0-9-]{1,150}\.webp$/.test(fileName)) {
        return null;
    }

    const url = new URL(imageEndpoint);

    url.searchParams.set("propertyId", propertyId);
    url.searchParams.set("fileName", fileName);

    return url.href;

}