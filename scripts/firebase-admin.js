import {
    initializeApp,
    applicationDefault
} from "firebase-admin/app";

import {
    getFirestore
} from "firebase-admin/firestore";

// Projeto autorizado para os scripts administrativos.
const PROJECT_ID = "imovelpro-bdiniz";

// Inicializa o Firebase Admin SDK.
const app = initializeApp({
    credential: applicationDefault(),
    projectId: PROJECT_ID
});

// Disponibiliza a conexão com o Firestore.
export const db = getFirestore(app);
export { PROJECT_ID };