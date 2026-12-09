import {
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { auth } from "../services/firebase.js";
import { isAuthorized } from "./authGuard.js";

const form = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const message = document.getElementById("login-message");
const button = document.getElementById("login-button");

// Controla o estado do formulário.
function setLoading(loading) {
    button.disabled = loading;
    emailInput.disabled = loading;
    passwordInput.disabled = loading;

    button.textContent = loading
        ? "Aguarde..."
        : "Entrar";
}

// Trata o envio do formulário.
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    message.textContent = "";
    setLoading(true);

    try {
        const credential = await signInWithEmailAndPassword(
            auth,
            emailInput.value.trim(),
            passwordInput.value
        );

        const authorized = await isAuthorized(credential.user);

        if (!authorized) {
            await signOut(auth);

            message.textContent =
                "Usuário sem permissão administrativa.";

            return;
        }

        window.location.replace("./painel.html");

    } catch (error) {
        console.error("Falha no login:", error.code || error);

        // Encerra a sessão caso a autorização não possa ser validada.
        if (auth.currentUser) {
            await signOut(auth).catch(console.error);
        }

        if (
            error.code === "auth/invalid-credential" ||
            error.code === "auth/invalid-email" ||
            error.code === "auth/user-not-found" ||
            error.code === "auth/wrong-password"
        ) {
            message.textContent = "E-mail ou senha incorretos.";

        } else if (error.code === "auth/too-many-requests") {
            message.textContent =
                "Muitas tentativas. Tente novamente mais tarde.";

        } else if (error.code === "auth/network-request-failed") {
            message.textContent =
                "Verifique sua conexão com a internet.";

        } else {
            message.textContent =
                "Não foi possível entrar. Tente novamente.";
        }

    } finally {
        passwordInput.value = "";
        setLoading(false);
    }
});

// Verifica se já existe uma sessão autenticada.
async function checkSession() {
    setLoading(true);

    try {
        await auth.authStateReady();

        const user = auth.currentUser;

        if (!user) return;

        if (await isAuthorized(user)) {
            window.location.replace("./painel.html");
        } else {
            await signOut(auth);
        }

    } catch (error) {
        console.error("Falha ao verificar sessão:", error);

        if (auth.currentUser) {
            await signOut(auth).catch(console.error);
        }

        message.textContent =
            "Não foi possível verificar sua sessão.";

    } finally {
        setLoading(false);
    }
}

checkSession();