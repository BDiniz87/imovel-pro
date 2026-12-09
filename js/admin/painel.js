import {
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { auth } from "../services/firebase.js";
import { protectAdminPage } from "./authGuard.js";
import { showConfirm } from "../components/modal.js";
import { handleError } from "../utils.js";

const adminEmail = document.getElementById("admin-email");
const logoutButton = document.getElementById("logout-button");

// Inicializa o painel após verificar a autorização.
protectAdminPage((user) => {
    adminEmail.textContent = user.email
        ? `Conectado como ${user.email}`
        : "";
});

// Encerra a sessão administrativa após confirmação.
logoutButton.addEventListener("click", async () => {

    const confirmed = await showConfirm({
        title: "Encerrar sessão?",
        message: "Você deseja sair do painel administrativo?",
        confirmText: "Sair",
        cancelText: "Cancelar"
    });

    if (!confirmed) return;

    logoutButton.disabled = true;
    logoutButton.textContent = "Saindo...";

    try {
        await signOut(auth);

        window.location.replace("./index.html");

    } catch (error) {
        handleError(error, "Não foi possível sair. Tente novamente.");

        logoutButton.disabled = false;
        logoutButton.textContent = "Sair";
    }
});