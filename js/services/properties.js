import {
    collection,
    doc,
    getDocFromServer,
    getDocsFromServer,
    addDoc,
    updateDoc,
    serverTimestamp,
    runTransaction
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { auth, db, functions } from "./firebase.js";

import { httpsCallable } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js";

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

// Atualiza a galeria de fotografias de forma transacional.
async function updatePropertyPhotos(propertyId, callback) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Sessão expirada.");
    }

    const propertyRef = doc(propertiesRef, propertyId);

    return runTransaction(db, async transaction => {

        const snapshot = await transaction.get(propertyRef);

        if (!snapshot.exists()) {
            throw new Error("Imóvel não encontrado.");
        }

        const property = snapshot.data();

        if (!["draft", "hidden"].includes(property.status)) {
            throw new Error("Este imóvel não permite alterações nas fotografias.");
        }

        const photos = {
            images: [...(property.photos?.images ?? [])],
            coverImage: property.photos?.coverImage ?? null
        };

        const result = callback(photos);

        transaction.update(propertyRef, {
            photos,
            updatedAt: serverTimestamp(),
            updatedBy: user.uid
        });

        return result;
    });
}

// Adiciona uma fotografia à galeria.
export async function addPropertyImage(propertyId, image) {

    const expectedPath =
        `properties/${propertyId}/photos/${image?.name}`;

    if (!image?.name || image.path !== expectedPath) {
        throw new Error("Dados da fotografia inválidos.");
    }

    return updatePropertyPhotos(propertyId, photos => {

        if (photos.images.some(item => item.path === image.path)) {
            throw new Error("Fotografia já cadastrada.");
        }

        photos.images.push(image);

        // A primeira fotografia se torna a capa automaticamente.
        if (!photos.coverImage) {
            photos.coverImage = image.path;
        }
    });
}

// Define a fotografia de capa.
export async function setPropertyCoverImage(propertyId, imagePath) {

    return updatePropertyPhotos(propertyId, photos => {

        if (!photos.images.some(image => image.path === imagePath)) {
            throw new Error("Fotografia não pertence ao imóvel.");
        }

        photos.coverImage = imagePath;
    });
}

// Remove uma fotografia da galeria.
export async function removePropertyImage(propertyId, imagePath) {

    return updatePropertyPhotos(propertyId, photos => {

        if (!photos.images.some(image => image.path === imagePath)) {
            throw new Error("Fotografia não encontrada.");
        }

        photos.images = photos.images.filter(
            image => image.path !== imagePath
        );

        // Define outra capa quando necessário.
        if (!photos.images.some(image => image.path === photos.coverImage)) {

            photos.coverImage = photos.images[0]?.path ?? null;

        }

        return {
            removedPath: imagePath,
            coverImage: photos.coverImage
        };
    });
}

// Altera a posição de uma fotografia.
export async function movePropertyImage(propertyId, imagePath, direction) {

    if (![-1, 1].includes(direction)) {
        throw new Error("Direção inválida.");
    }

    return updatePropertyPhotos(propertyId, photos => {

        const images = photos.images;

        const currentIndex = images.findIndex(
            image => image.path === imagePath
        );

        if (currentIndex === -1) {
            throw new Error("Fotografia não encontrada.");
        }

        const newIndex = currentIndex + direction;

        if (newIndex < 0 || newIndex >= images.length) {
            throw new Error("Não é possível mover a fotografia.");
        }

        [images[currentIndex], images[newIndex]] =
            [images[newIndex], images[currentIndex]];

        return images;
    });
}

// Remove todas as fotografias registradas na galeria.
export async function removeAllPropertyImages(propertyId) {

    return updatePropertyPhotos(propertyId, photos => {

        const removedPaths = photos.images.map(
            image => image.path
        );

        photos.images = [];
        photos.coverImage = null;

        return removedPaths;
    });
}

// Solicita o arquivamento ou a restauração de um imóvel ao backend.
export async function changePropertyArchiveStatus(propertyId, action) {

    const callable = httpsCallable(
        functions,
        "changePropertyArchiveStatus"
    );

    const result = await callable({
        propertyId,
        action
    });

    return result.data;
}

// Solicita a exclusão definitiva do imóvel ao backend.
export async function deleteProperty(propertyId) {

    const callable = httpsCallable(
        functions,
        "deleteProperty",
        { timeout: 135000 }
    );

    const result = await callable({ propertyId });

    return result.data;
}

// Solicita a publicação ou ocultação de um imóvel.
export async function changePropertyPublicationStatus(
    propertyId,
    action
) {

    const callable = httpsCallable(
        functions,
        "changePropertyPublicationStatus"
    );

    const result = await callable({
        propertyId,
        action
    });

    return result.data;

}