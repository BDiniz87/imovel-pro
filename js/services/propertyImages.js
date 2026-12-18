import {
    ref,
    uploadBytes,
    getBlob,
    deleteObject
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

import { storage } from "./firebase.js";
import { compressImage } from "../modules/imageCompression.js";

// Limite de segurança por fotografia comprimida.
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Monta o caminho de armazenamento.
function getPhotoPath(propertyId, fileName) {

    return `properties/${propertyId}/photos/${fileName}`;

}

// Envia uma fotografia para o Firebase Storage.
export async function uploadPropertyImage(propertyId, file) {

    if (!propertyId || propertyId.includes("/")) {
        throw new Error("Identificador do imóvel inválido.");
    }

    const compressedFile = await compressImage(file);

    if (compressedFile.size >= MAX_FILE_SIZE) {
        throw new Error("A imagem ultrapassou o limite de 5 MB.");
    }

    const path = getPhotoPath(propertyId, compressedFile.name);
    const storageReference = ref(storage, path);

    await uploadBytes(storageReference, compressedFile, {
        contentType: "image/webp"
    });

    return {
        path,
        name: compressedFile.name
    };
}

// Recupera uma fotografia privada.
export async function getPropertyImageBlob(path) {

    if (!path) {
        throw new Error("Caminho da fotografia não informado.");
    }

    return getBlob(ref(storage, path));
}

// Exclui uma fotografia do Storage.
export async function deletePropertyImage(path) {

    if (!path) {
        throw new Error("Caminho da fotografia não informado.");
    }

    await deleteObject(ref(storage, path));
}