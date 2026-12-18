import { showToast } from "./toast.js";

const STORAGE_KEY = "imovelpro-admin-flash";

// Armazena uma confirmação para a próxima página.
export function setFlashMessage(message, type = "success") {

    try {

        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ message, type })
        );

    } catch (error) {

        console.warn("Não foi possível armazenar a mensagem.", error);

    }
}

// Exibe a mensagem uma única vez.
export function showFlashMessage() {

    try {

        const storedMessage = sessionStorage.getItem(STORAGE_KEY);

        if (!storedMessage) return;

        sessionStorage.removeItem(STORAGE_KEY);

        const { message, type } = JSON.parse(storedMessage);

        showToast(message, type);

    } catch (error) {

        console.warn("Não foi possível recuperar a mensagem.", error);

    }
}