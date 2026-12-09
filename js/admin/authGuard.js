import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDocFromServer
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { auth, db } from "../services/firebase.js";

// Verifica se a conta possui autorização administrativa.
export async function isAuthorized(user) {
    if (!user) return false;

    const adminRef = doc(db, "admins", user.uid);
    const adminDoc = await getDocFromServer(adminRef);

    return adminDoc.exists()
        && adminDoc.data().active === true
        && adminDoc.data().role === "admin";
}

// Protege uma página administrativa antes de exibir seu conteúdo.
export function protectAdminPage(onAuthorized = () => {}) {
    const loading = document.getElementById("loading");
    const adminContent = document.getElementById("admin-content");

    onAuthStateChanged(auth, async (user) => {
        loading.hidden = false;
        adminContent.hidden = true;

        if (!user) {
            window.location.replace("./index.html");
            return;
        }

        try {
            const authorized = await isAuthorized(user);

            if (!authorized) {
                await signOut(auth);
                window.location.replace("./index.html");
                return;
            }

            await onAuthorized(user);

            // Confirma que a sessão não mudou durante a verificação.
            if (auth.currentUser?.uid !== user.uid) return;

            loading.hidden = true;
            adminContent.hidden = false;

        } catch (error) {
            console.error("Erro na página administrativa:", error);

            loading.textContent =
                "Não foi possível carregar esta página. Tente novamente.";

            adminContent.hidden = true;
        }

    }, (error) => {
        console.error("Erro na autenticação:", error);

        adminContent.hidden = true;
        loading.hidden = false;

        loading.textContent =
            "Não foi possível verificar sua sessão. Tente novamente.";
    });
}