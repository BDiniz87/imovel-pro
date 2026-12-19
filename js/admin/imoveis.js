import { protectAdminPage } from "./authGuard.js";
import {
    getProperties,
    changePropertyArchiveStatus,
    deleteProperty,
    changePropertyPublicationStatus
} from "../services/properties.js";
import { handleError, normalizeText } from "../utils.js";
import {
    createAdminPropertyCard,
    loadAdminPropertyCover
} from "../components/adminPropertyCard.js";
import { showFlashMessage } from "../components/flashMessage.js";
import {
    showConfirm,
    showAlert
} from "../components/modal.js";
import { showToast } from "../components/toast.js";
import {
    validatePublication
} from "../modules/propertyValidator.js";

const propertiesMessage = document.getElementById("properties-message");
const propertiesRetry = document.getElementById("properties-retry");
const propertiesList = document.getElementById("properties-list");

let properties = [];
let propertiesLoaded = false;
let propertyActionPending = false;

const propertySearch = document.getElementById("property-search");
const propertyType = document.getElementById("property-type");
const propertyPurpose = document.getElementById("property-purpose");
const propertyStatus = document.getElementById("property-status");
const clearFiltersButton = document.getElementById("clear-filters");

// Carrega as fotografias conforme os cards se aproximam da área visível.
const coverObserver = new IntersectionObserver(entries => {

    entries.forEach(entry => {

        if (!entry.isIntersecting) return;

        coverObserver.unobserve(entry.target);

        void loadAdminPropertyCover(entry.target);

    });

}, {
    rootMargin: "200px"
});

// Renderiza os imóveis na listagem administrativa.
function renderProperties(items) {

    coverObserver.disconnect();

    propertiesList.replaceChildren();

    const fragment = document.createDocumentFragment();

    items.forEach(property => {

        const card = createAdminPropertyCard(property);

        fragment.appendChild(card);

        if (card.dataset.coverPath) {
            coverObserver.observe(card);
        }

    });

    propertiesList.appendChild(fragment);
}

// Aplica os filtros da listagem administrativa.
function applyFilters() {

    if (!propertiesLoaded) return;

    const search = normalizeText(propertySearch.value);
    const type = propertyType.value;
    const purpose = propertyPurpose.value;
    const status = propertyStatus.value;

    const filteredProperties = properties.filter(property => {
        const matchesType = type === "todos" || property.type === type;
        const matchesPurpose = purpose === "todos" || (property.purposes ?? []).includes(purpose);
        const matchesStatus =
            status === "todos" ||
            (status === "active" &&
                !["archived", "deleting"].includes(property.status)) ||
            property.status === status;

        const title = normalizeText(property.title);
        const neighborhood = normalizeText(property.location?.neighborhood);
        const city = normalizeText(property.location?.city);

        const matchesSearch = !search || title.includes(search) || neighborhood.includes(search) || city.includes(search);

        return matchesType && matchesPurpose && matchesStatus && matchesSearch;
    });

    // Atualiza a listagem com os imóveis filtrados.
    renderProperties(filteredProperties);

    // Atualiza a mensagem de resultados.
    if (filteredProperties.length === 0) {
        propertiesMessage.textContent = properties.length === 0
            ? "Nenhum imóvel cadastrado."
            : "Nenhum imóvel corresponde aos filtros.";
    } else {
        const count = filteredProperties.length;

        propertiesMessage.textContent = count === 1
            ? "1 imóvel encontrado."
            : `${count} imóveis encontrados.`;
    }

}

// Restaura os valores iniciais dos filtros.
function clearFilters() {

    propertySearch.value = "";
    propertyType.value = "todos";
    propertyPurpose.value = "todos";
    propertyStatus.value = "active";

    applyFilters();
}

// Consulta os imóveis cadastrados no Firestore.
async function loadProperties() {
    propertiesLoaded = false;

    propertiesMessage.textContent = "Carregando imóveis...";
    propertiesRetry.hidden = true;
    propertiesList.replaceChildren();

    try {
        properties = await getProperties();

        propertiesLoaded = true;

        applyFilters();

    } catch (error) {
        properties = [];
        propertiesLoaded = false;

        propertiesMessage.textContent =
            "Não foi possível carregar os imóveis.";

        propertiesRetry.hidden = false;

        handleError(error, "Erro ao carregar os imóveis.");
    }
}

// Gerencia o arquivamento e a restauração de imóveis.
async function handleArchiveAction(event) {

    const button = event.target.closest(
        '[data-action="archive"], [data-action="restore"]'
    );

    if (!button || button.disabled || propertyActionPending) return;

    const card = button.closest(".admin-property-card");
    const propertyId = card.dataset.propertyId;
    const action = button.dataset.action;

    const property = properties.find(item => item.id === propertyId);

    if (!property) return;

    const isArchive = action === "archive";
    const label = isArchive ? "Arquivar" : "Restaurar";

    propertyActionPending = true;

    try {

        const confirmed = await showConfirm({

            title: `${label} imóvel`,

            message: isArchive
                ? `Deseja arquivar "${property.title}"? O imóvel será retirado da carteira ativa e do site, se estiver publicado.`
                : `Deseja restaurar "${property.title}"? O imóvel retornará à carteira como oculto.`,

            confirmText: label,
            cancelText: "Cancelar"

        });

        if (!confirmed) return;

        button.disabled = true;

        button.textContent = isArchive
            ? "Arquivando..."
            : "Restaurando...";

        await changePropertyArchiveStatus(propertyId, action);

        showToast(
            isArchive
                ? "Imóvel arquivado com sucesso!"
                : "Imóvel restaurado com sucesso!",
            "success"
        );

        await loadProperties();

    } catch (error) {

        handleError(error, `Não foi possível ${label.toLowerCase()} o imóvel.`);

    } finally {

        propertyActionPending = false;
        button.disabled = false;
        button.textContent = label;

    }
}

// Gerencia a exclusão definitiva de imóveis.
async function handleDeleteAction(event) {

    const button = event.target.closest('[data-action="delete"]');

    if (!button || button.disabled || propertyActionPending) return;

    const card = button.closest(".admin-property-card");
    const propertyId = card.dataset.propertyId;

    const property = properties.find(item => item.id === propertyId);

    if (!property) return;

    propertyActionPending = true;

    try {

        const confirmed = await showConfirm({

            title: "Excluir imóvel",

            message: `Deseja excluir definitivamente "${property.title}"? Todos os dados e fotografias serão removidos. Esta ação não poderá ser desfeita pelo painel.`,

            confirmText: "Excluir",
            cancelText: "Cancelar",
            variant: "danger"

        });

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Excluindo...";

        await deleteProperty(propertyId);

        showToast("Imóvel excluído com sucesso!", "success");

        await loadProperties();

    } catch (error) {

        // Atualiza a listagem para identificar uma exclusão pendente.
        await loadProperties();

        const updatedProperty = properties.find(
            item => item.id === propertyId
        );

        if (updatedProperty?.status === "deleting") {

            propertyStatus.value = "deleting";

            applyFilters();

            handleError(
                error,
                "A exclusão não foi concluída. Tente novamente."
            );

        } else {

            handleError(
                error,
                "Não foi possível confirmar a exclusão do imóvel."
            );

        }

    } finally {

        propertyActionPending = false;
        button.disabled = false;
        button.textContent = "Excluir";

    }
}

// Gerencia a publicação e a ocultação dos imóveis.
async function handlePublicationAction(event) {

    const button = event.target.closest(
        '[data-action="publish"], [data-action="hide"]'
    );

    if (!button || button.disabled || propertyActionPending) return;

    const card = button.closest(".admin-property-card");
    const propertyId = card.dataset.propertyId;
    const action = button.dataset.action;

    const property = properties.find(
        item => item.id === propertyId
    );

    if (!property) return;

    const isPublishing = action === "publish";

    const label = isPublishing
        ? "Publicar"
        : "Retirar do site";

    propertyActionPending = true;

    try {

        // Identifica pendências antes de solicitar a publicação.
        if (isPublishing) {

            const errors = validatePublication(property);

            if (errors.length > 0) {

                await showAlert({

                    title: "Imóvel incompleto",

                    message:
                        "Corrija as seguintes pendências antes de publicar:\n\n" +
                        errors.map(error => `• ${error}`).join("\n")

                });

                return;

            }

        }

        const confirmed = await showConfirm({

            title: isPublishing
                ? "Publicar imóvel"
                : "Retirar imóvel do site",

            message: isPublishing
                ? `Deseja publicar "${property.title}" no catálogo público?`
                : `Deseja retirar "${property.title}" do site? Os dados e as fotografias serão preservados.`,

            confirmText: label,
            cancelText: "Cancelar"

        });

        if (!confirmed) return;

        button.disabled = true;

        button.textContent = isPublishing
            ? "Publicando..."
            : "Retirando...";

        await changePropertyPublicationStatus(
            propertyId,
            action
        );

        showToast(
            isPublishing
                ? "Imóvel publicado com sucesso!"
                : "Imóvel retirado do site com sucesso!",
            "success"
        );

        await loadProperties();

    } catch (error) {

        console.error("Erro ao alterar publicação:", error);

        // Exibe as pendências identificadas pelo backend.
        if (Array.isArray(error.details?.errors)) {

            await showAlert({

                title: "Não foi possível publicar",

                message: error.details.errors
                    .map(message => `• ${message}`)
                    .join("\n")

            });

        } else if (error.code === "functions/failed-precondition") {

            await showAlert({
                title: "Operação não permitida",
                message: error.message
            });

        } else {

            handleError(
                error,
                "Não foi possível confirmar a alteração da publicação."
            );

        }

        await loadProperties();

    } finally {

        propertyActionPending = false;
        button.disabled = false;
        button.textContent = label;

    }

}

// Atualiza a listagem quando os filtros são alterados.
propertySearch.addEventListener("input", applyFilters);
propertyType.addEventListener("change", applyFilters);
propertyPurpose.addEventListener("change", applyFilters);
propertyStatus.addEventListener("change", applyFilters);
clearFiltersButton.addEventListener("click", clearFilters);

// Permite repetir a consulta em caso de falha.
propertiesRetry.addEventListener("click", loadProperties);

// Gerencia as ações de arquivamento e restauração dos cards.
propertiesList.addEventListener("click", handleArchiveAction);

// Gerencia a exclusão dos imóveis.
propertiesList.addEventListener("click", handleDeleteAction);

// Gerencia a publicação e a retirada de imóveis do site.
propertiesList.addEventListener("click", handlePublicationAction);

// Inicializa a página após verificar a autorização.
protectAdminPage(() => {

    void loadProperties();

    showFlashMessage();

});