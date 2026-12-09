import {
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { auth } from "../services/firebase.js";
import { protectAdminPage } from "./authGuard.js";

const adminEmail = document.getElementById("admin-email");
const logoutButton = document.getElementById("logout-button");
const logoutMessage = document.getElementById("logout-message");

// Inicializa o painel após verificar a autorização.
protectAdminPage((user) => {
    adminEmail.textContent = user.email || "";
});

// Encerra a sessão administrativa.
logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "Saindo...";
    logoutMessage.textContent = "";

    try {
        await signOut(auth);

        window.location.replace("./index.html");

    } catch (error) {
        console.error("Erro ao encerrar sessão:", error);

        logoutMessage.textContent =
            "Não foi possível sair. Tente novamente.";

        logoutButton.disabled = false;
        logoutButton.textContent = "Sair";
    }
});