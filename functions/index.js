import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { getStorage } from "firebase-admin/storage";

// Inicializa os serviços administrativos do Firebase.
initializeApp();

const db = getFirestore();

// Arquiva ou restaura um imóvel.
export const changePropertyArchiveStatus = onCall({

    region: "southamerica-east1"

}, async (request) => {

    // Verifica a autenticação.
    if (!request.auth) {
        throw new HttpsError(
            "unauthenticated",
            "É necessário estar autenticado."
        );
    }

    const uid = request.auth.uid;
    const { propertyId, action } = request.data ?? {};

    // Valida os parâmetros recebidos.
    if (
        typeof propertyId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,150}$/.test(propertyId)
    ) {
        throw new HttpsError(
            "invalid-argument",
            "Identificador do imóvel inválido."
        );
    }

    if (!["archive", "restore"].includes(action)) {
        throw new HttpsError(
            "invalid-argument",
            "Ação inválida."
        );
    }

    const adminRef = db.collection("admins").doc(uid);
    const propertyRef = db.collection("properties").doc(propertyId);
    const publicRef = db.collection("publicProperties").doc(propertyId);

    return db.runTransaction(async transaction => {

        // Verifica a autorização administrativa.
        const adminSnapshot = await transaction.get(adminRef);
        const admin = adminSnapshot.data();

        if (admin?.active !== true || admin?.role !== "admin") {
            throw new HttpsError(
                "permission-denied",
                "Você não possui autorização para realizar esta operação."
            );
        }

        // Consulta o imóvel.
        const propertySnapshot = await transaction.get(propertyRef);

        if (!propertySnapshot.exists) {
            throw new HttpsError(
                "not-found",
                "Imóvel não encontrado."
            );
        }

        const property = propertySnapshot.data();

        let newStatus;

        if (action === "archive") {

            if (!["draft", "hidden", "published"].includes(property.status)) {
                throw new HttpsError(
                    "failed-precondition",
                    "Este imóvel não pode ser arquivado."
                );
            }

            newStatus = "archived";

        } else {

            if (property.status !== "archived") {
                throw new HttpsError(
                    "failed-precondition",
                    "Este imóvel não está arquivado."
                );
            }

            newStatus = "hidden";

        }

        // Atualiza a situação e os metadados administrativos.
        transaction.update(propertyRef, {

            status: newStatus,
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: uid

        });

        // Garante que o imóvel não permaneça no catálogo público.
        transaction.delete(publicRef);

        return {
            propertyId,
            status: newStatus
        };

    });

});

// Exclui definitivamente um imóvel e suas fotografias.
export const deleteProperty = onCall({

    region: "southamerica-east1",
    timeoutSeconds: 120

}, async (request) => {

    // Verifica a autenticação.
    if (!request.auth) {
        throw new HttpsError(
            "unauthenticated",
            "É necessário estar autenticado."
        );
    }

    const uid = request.auth.uid;
    const { propertyId } = request.data ?? {};

    // Valida o identificador do imóvel.
    if (
        typeof propertyId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,150}$/.test(propertyId)
    ) {
        throw new HttpsError(
            "invalid-argument",
            "Identificador do imóvel inválido."
        );
    }

    const adminRef = db.collection("admins").doc(uid);
    const propertyRef = db.collection("properties").doc(propertyId);
    const publicRef = db.collection("publicProperties").doc(propertyId);

    // Autoriza e prepara o imóvel para exclusão.
    const shouldDelete = await db.runTransaction(async transaction => {

        const adminSnapshot = await transaction.get(adminRef);
        const admin = adminSnapshot.data();

        if (admin?.active !== true || admin?.role !== "admin") {
            throw new HttpsError(
                "permission-denied",
                "Você não possui autorização para excluir imóveis."
            );
        }

        const propertySnapshot = await transaction.get(propertyRef);

        // Permite repetir uma solicitação já concluída.
        if (!propertySnapshot.exists) {
            return false;
        }

        const property = propertySnapshot.data();

        if (!["draft", "hidden", "archived", "deleting"].includes(property.status)) {
            throw new HttpsError(
                "failed-precondition",
                "Retire o imóvel do site antes de excluí-lo."
            );
        }

        // Bloqueia alterações durante a exclusão.
        transaction.update(propertyRef, {

            status: "deleting",
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: uid

        });

        // Garante a remoção de uma eventual publicação.
        transaction.delete(publicRef);

        return true;

    });

    if (!shouldDelete) {
        return {
            propertyId,
            deleted: true
        };
    }

    try {

        // Consulta todas as fotografias pertencentes ao imóvel.
        const bucket = getStorage().bucket();

        const prefix = `properties/${propertyId}/photos/`;

        const [files] = await bucket.getFiles({ prefix });

        // Exclui as fotografias, incluindo arquivos órfãos.
        for (const file of files) {

            await file.delete({
                ignoreNotFound: true
            });

        }

        // Remove os documentos após a exclusão das fotografias.
        await db.runTransaction(async transaction => {

            const snapshot = await transaction.get(propertyRef);

            if (!snapshot.exists) return;

            if (snapshot.data().status !== "deleting") {
                throw new Error("Situação do imóvel alterada.");
            }

            transaction.delete(propertyRef);
            transaction.delete(publicRef);

        });

        return {
            propertyId,
            deleted: true
        };

    } catch (error) {

        console.error("Erro ao excluir imóvel:", propertyId, error);

        throw new HttpsError(
            "internal",
            "Não foi possível concluir a exclusão. Tente novamente."
        );

    }

});