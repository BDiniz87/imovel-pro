import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";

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