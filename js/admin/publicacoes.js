import { protectAdminPage } from "./authGuard.js";
import { getPublicProperties } from "../services/publicProperties.js";
import { siteConfig } from "../config.js";
import { showConfirm } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import {
    generateInstagramCaption,
    generateInstagramStoryLink,
    getPublicationPropertyLabel,
    countCaptionCharacters,
    isCaptionWithinLimit,
    MAX_CAPTION_LENGTH
} from "../modules/propertyPublication.js";

const propertySelect = document.getElementById("publication-property");
const message = document.getElementById("publication-message");
const retryButton = document.getElementById("publication-retry");
const captionInput = document.getElementById("publication-caption");
const captionCounter = document.getElementById("caption-counter");
const linkInput = document.getElementById("publication-link");
const generateCaptionButton = document.getElementById("generate-caption");
const generateLinkButton = document.getElementById("generate-link");
const copyCaptionButton = document.getElementById("copy-caption");
const copyLinkButton = document.getElementById("copy-link");

let properties = [];
let selectedPropertyId = "";
let confirmationPending = false;

function updateCaptionCounter() {
    const count = countCaptionCharacters(captionInput.value);
    const withinLimit = isCaptionWithinLimit(captionInput.value);

    captionCounter.textContent =
        count + " / " + MAX_CAPTION_LENGTH + " caracteres" +
        (withinLimit ? "" : " — reduza a legenda");

    captionCounter.classList.toggle("is-over-limit", !withinLimit);
    captionInput.setAttribute("aria-invalid", String(!withinLimit));

    copyCaptionButton.disabled =
        !selectedPropertyId || !captionInput.value.trim() || !withinLimit;
}

function updateSelection() {
    const hasSelection = Boolean(selectedPropertyId);

    generateCaptionButton.disabled = !hasSelection;
    generateLinkButton.disabled = !hasSelection;
    captionInput.disabled = !hasSelection;
    copyLinkButton.disabled = !linkInput.value;
    updateCaptionCounter();
}

// A consulta à projeção pública exclui rascunhos, ocultos e arquivados.
// Não carrega fotografias nem consulta a coleção privada.
async function loadProperties() {
    message.textContent = "Carregando imóveis...";
    propertySelect.disabled = true;
    retryButton.hidden = true;
    properties = [];
    selectedPropertyId = "";
    captionInput.value = "";
    linkInput.value = "";
    updateSelection();

    try {
        const published = await getPublicProperties();

        properties = published
            .filter(property => Array.isArray(property.purposes) && property.purposes.length)
            .sort((a, b) => getPublicationPropertyLabel(a)
                .localeCompare(getPublicationPropertyLabel(b), "pt-BR"));

        propertySelect.replaceChildren(new Option("Selecione um imóvel", ""));

        properties.forEach(property => {
            propertySelect.add(new Option(
                getPublicationPropertyLabel(property),
                property.id
            ));
        });

        propertySelect.disabled = properties.length === 0;

        message.textContent = properties.length
            ? properties.length + (properties.length === 1
                ? " imóvel disponível para divulgação."
                : " imóveis disponíveis para divulgação.")
            : "Nenhum imóvel publicado foi encontrado.";

    } catch (error) {
        console.error("Erro ao carregar imóveis:", error);

        propertySelect.replaceChildren(new Option("Não foi possível carregar", ""));
        message.textContent = "Não foi possível carregar os imóveis.";
        retryButton.hidden = false;
    }
}

// Confirma antes de descartar uma legenda já existente.
async function confirmDiscard(title) {
    if (!captionInput.value.trim()) return true;
    if (confirmationPending) return false;

    confirmationPending = true;

    try {
        return await showConfirm({
            title,
            message: "A legenda atual será substituída. Deseja continuar?",
            confirmText: "Continuar",
            cancelText: "Cancelar"
        });
    } finally {
        confirmationPending = false;
    }
}

propertySelect.addEventListener("change", async () => {
    const nextId = propertySelect.value;

    // Mantém a seleção anterior até a confirmação.
    propertySelect.value = selectedPropertyId;

    if (!await confirmDiscard("Trocar de imóvel?")) return;

    selectedPropertyId = nextId;
    propertySelect.value = selectedPropertyId;
    captionInput.value = "";
    linkInput.value = "";
    updateSelection();
});

generateCaptionButton.addEventListener("click", async () => {
    const property = properties.find(item => item.id === selectedPropertyId);
    if (!property || !await confirmDiscard("Gerar nova legenda?")) return;

    captionInput.value = generateInstagramCaption(property, siteConfig.site.name);
    updateCaptionCounter();

    if (isCaptionWithinLimit(captionInput.value)) {
        showToast("Legenda gerada! Revise antes de publicar.", "success");
    } else {
        showToast("A legenda excede o limite. Reduza o texto antes de copiar.", "warning");
    }
});

captionInput.addEventListener("input", updateCaptionCounter);

generateLinkButton.addEventListener("click", () => {
    try {
        linkInput.value = generateInstagramStoryLink(
            selectedPropertyId,
            siteConfig.site.publicBaseUrl
        );

        copyLinkButton.disabled = false;
        showToast("Link gerado com sucesso!", "success");

    } catch (error) {
        console.error("Erro ao gerar link:", error);
        linkInput.value = "";
        copyLinkButton.disabled = true;
        showToast("Não foi possível gerar o link. Verifique a configuração do site.", "error");
    }
});

// Reutiliza o mesmo comportamento para copiar legenda ou link.
async function copyField(field, successMessage) {
    try {
        await navigator.clipboard.writeText(field.value);
        showToast(successMessage, "success");
    } catch (error) {
        field.focus();
        field.select();
        showToast("Texto selecionado. Copie manualmente.", "info");
    }
}

copyCaptionButton.addEventListener("click", () => {
    if (captionInput.value.trim() && isCaptionWithinLimit(captionInput.value)) {
        void copyField(captionInput, "Legenda copiada!");
    }
});

copyLinkButton.addEventListener("click", () => {
    if (linkInput.value) void copyField(linkInput, "Link copiado!");
});

retryButton.addEventListener("click", loadProperties);

// Nenhuma consulta é realizada antes da autorização administrativa.
protectAdminPage(loadProperties);
