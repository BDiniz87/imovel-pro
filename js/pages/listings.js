import { initTheme } from "../modules/theme.js";
import { initMenu } from "../modules/menu.js";
import { initFooter } from "../modules/footer.js";

import {
    getPublicProperties
} from "../services/publicProperties.js";

import {
    createPublicPropertyCard
} from "../modules/publicPropertyCard.js";

import {
    initFavoriteButtons,
    updateFavoritesCount
} from "../modules/favorites.js";

import {
    paginateProperties,
    getTotalPages,
    renderPagination
} from "../modules/pagination.js";

import {
    filterPublicProperties,
    getPublicCities,
    getPublicNeighborhoods,
    getPublicPriceConfig,
    sortPublicProperties
} from "../modules/publicPropertyFilters.js";

import { formatPrice } from "../modules/formatters.js";

const listingsGrid = document.getElementById("listings-grid");
const paginationContainer = document.getElementById("pagination");
const paginationPages = document.getElementById("pagination-pages");
const previousPageButton = document.getElementById("previous-page");
const nextPageButton = document.getElementById("next-page");

const listingsFilterForm = document.getElementById("listings-filter-form");
const typeSelect = document.getElementById("listing-type");
const citySelect = document.getElementById("listing-city");
const neighborhoodSelect = document.getElementById("listing-neighborhood");

const priceInput = document.getElementById("listing-price");
const priceValue = document.getElementById("listing-price-value");

const clearFiltersButton = document.getElementById("clear-listings-filters");
const sortSelect = document.getElementById("listing-sort");

const buyLink = document.getElementById("nav-buy");
const rentLink = document.getElementById("nav-rent");
const listingsTitle = document.getElementById("listings-title");

// Identifica a finalidade do catálogo pela URL.
const urlParams = new URLSearchParams(window.location.search);

const initialPurpose = urlParams.get("finalidade") === "aluguel"
    ? "aluguel"
    : "venda";

listingsTitle.textContent = initialPurpose === "aluguel"
    ? "Imóveis para alugar"
    : "Imóveis à venda";

buyLink.classList.toggle("active", initialPurpose === "venda");
rentLink.classList.toggle("active", initialPurpose === "aluguel");

if (initialPurpose === "venda") {

    buyLink.setAttribute("aria-current", "page");

} else {

    rentLink.setAttribute("aria-current", "page");

}

document.title = `${listingsTitle.textContent} | ImóvelPro`;

// Armazena os imóveis em memória após a consulta.
let defaultProperties = [];
let filteredProperties = [];

const propertiesPerPage = 4;
let currentPage = 1;

// Controla o intervalo de atualização dos filtros de preço.
let priceFilterTimeout;

// Habilita ou desabilita os filtros durante o carregamento.
function setFiltersDisabled(disabled) {

    listingsFilterForm
        .querySelectorAll("input, select, button")
        .forEach(element => {
            element.disabled = disabled;
        });

    sortSelect.disabled = disabled;

}

// Exibe mensagens de carregamento, erro ou ausência de resultados.
function showListingsMessage(message) {

    const paragraph = document.createElement("p");

    paragraph.classList.add("no-results");
    paragraph.setAttribute("role", "status");
    paragraph.textContent = message;

    listingsGrid.replaceChildren(paragraph);

    paginationContainer.hidden = true;

}

// Preenche as cidades disponíveis para a finalidade atual.
function updateCities() {

    citySelect.innerHTML = `
        <option value="">Todas as cidades</option>
    `;

    getPublicCities(defaultProperties).forEach(city => {

        const option = document.createElement("option");

        option.value = city;
        option.textContent = city;

        citySelect.appendChild(option);

    });

}

// Atualiza os bairros conforme a cidade selecionada.
function updateNeighborhoods(selectedCity) {

    neighborhoodSelect.innerHTML = `
        <option value="">Todos os bairros</option>
    `;

    getPublicNeighborhoods(
        defaultProperties,
        selectedCity
    ).forEach(neighborhood => {

        const option = document.createElement("option");

        option.value = neighborhood;
        option.textContent = neighborhood;

        neighborhoodSelect.appendChild(option);

    });

}

// Exibe o limite de preço selecionado.
function updatePriceDisplay() {

    const currentPrice = Number(priceInput.value);

    priceValue.textContent =
        currentPrice === Number(priceInput.max)
            ? "Sem limite"
            : formatPrice(currentPrice, initialPurpose);

}

// Configura dinamicamente o controle de preço.
function updatePriceRange() {

    const config = getPublicPriceConfig(
        defaultProperties,
        initialPurpose
    );

    priceInput.min = config.min;
    priceInput.max = config.max;
    priceInput.step = config.step;
    priceInput.value = config.value;

    updatePriceDisplay();

}

/* =========================================
   FILTROS RECEBIDOS PELA URL
========================================= */

// Restaura um valor de localização, mesmo se ele
// não estiver mais entre as opções disponíveis.
function restoreLocationOption(select, value) {

    if (!value) return;

    const exists = Array.from(select.options)
        .some(option => option.value === value);

    if (!exists) {

        const option = document.createElement("option");

        option.value = value;
        option.textContent = value;

        select.append(option);

    }

    select.value = value;

}


// Preenche os filtros a partir dos parâmetros da URL.
function restoreFiltersFromUrl() {

    const params = new URLSearchParams(
        window.location.search
    );

    const type = params.get("tipo") || "";
    const city = params.get("cidade") || "";
    const neighborhood = params.get("bairro") || "";
    const price = params.get("preco");

    const validType = Array.from(typeSelect.options)
        .some(option => option.value === type);

    typeSelect.value = validType ? type : "";

    restoreLocationOption(citySelect, city);

    updateNeighborhoods(citySelect.value);

    restoreLocationOption(
        neighborhoodSelect,
        neighborhood
    );

    // Restaura o preço somente quando for válido.
    if (price !== null && /^\d+$/.test(price)) {

        const value = Number(price);

        const step = Number(priceInput.step);

        if (
            Number.isSafeInteger(value) &&
            Number.isSafeInteger(value + step)
        ) {

            const normalizedPrice =
                Math.floor(value / step) * step;

            // Mantém um preço explícito diferente
            // da opção "Sem limite".
            if (normalizedPrice >= Number(priceInput.max)) {

                priceInput.max = normalizedPrice + step;

            }

            priceInput.value = normalizedPrice;

        }

    }

    updatePriceDisplay();

}


// Atualiza a URL sem recarregar a página.
function updateFiltersUrl() {

    const url = new URL(window.location.href);

    const params = url.searchParams;

    params.set("finalidade", initialPurpose);

    const filters = [
        ["tipo", typeSelect.value],
        ["cidade", citySelect.value],
        ["bairro", neighborhoodSelect.value],
        [
            "preco",
            Number(priceInput.value) === Number(priceInput.max)
                ? ""
                : priceInput.value
        ]
    ];

    filters.forEach(([name, value]) => {

        if (value !== "") {

            params.set(name, value);

        } else {

            params.delete(name);

        }

    });

    window.history.replaceState(
        window.history.state,
        "",
        url.href
    );

}


// Centraliza a aplicação dos filtros.
function applyFilters() {

    const selectedPrice = Number(priceInput.value);

    const filters = {

        purpose: initialPurpose,

        type: typeSelect.value,

        city: citySelect.value,

        neighborhood: neighborhoodSelect.value,

        price: selectedPrice === Number(priceInput.max)
            ? null
            : selectedPrice

    };

    filteredProperties = filterPublicProperties(
        defaultProperties,
        filters
    );

    handlePageChange(1);

}

// Aplica os filtros e sincroniza os parâmetros da URL.
function applyAndSyncFilters() {

    clearTimeout(priceFilterTimeout);

    applyFilters();

    updateFiltersUrl();

}

// Renderiza os imóveis da página atual.
function renderListings() {

    if (filteredProperties.length === 0) {

        showListingsMessage(
            defaultProperties.length === 0
                ? "Nenhum imóvel disponível no momento."
                : "Nenhum imóvel encontrado com os filtros selecionados."
        );

        return;

    }

    const sortedProperties = sortPublicProperties(
        filteredProperties,
        sortSelect.value,
        initialPurpose
    );

    const paginatedProperties = paginateProperties(
        sortedProperties,
        currentPage,
        propertiesPerPage
    );

    const cards = paginatedProperties.map(property =>
        createPublicPropertyCard(property, initialPurpose)
    );

    listingsGrid.replaceChildren(...cards);

}

// Atualiza os controles de paginação.
function updatePagination() {

    const totalPages = getTotalPages(
        filteredProperties.length,
        propertiesPerPage
    );

    renderPagination(
        paginationContainer,
        paginationPages,
        previousPageButton,
        nextPageButton,
        currentPage,
        totalPages,
        handlePageChange
    );

}

// Altera a página atual.
function handlePageChange(page) {

    currentPage = page;

    renderListings();
    updatePagination();

}

// Consulta os imóveis publicados no Firestore.
async function loadListings() {

    setFiltersDisabled(true);

    showListingsMessage("Carregando imóveis...");

    try {

        const properties = await getPublicProperties();

        defaultProperties = filterPublicProperties(
            properties,
            { purpose: initialPurpose }
        );

        currentPage = 1;

        updateCities();
        updateNeighborhoods("");
        updatePriceRange();

        restoreFiltersFromUrl();

        applyFilters();

        setFiltersDisabled(false);

    } catch (error) {

        console.error("Erro ao carregar imóveis:", error);

        showListingsMessage(
            "Não foi possível carregar os imóveis. Tente novamente."
        );

        const retryButton = document.createElement("button");

        retryButton.type = "button";
        retryButton.classList.add("search-button");
        retryButton.textContent = "Tentar novamente";

        retryButton.addEventListener("click", loadListings);

        listingsGrid.appendChild(retryButton);

    }

}

// Impede o recarregamento da página pelo formulário.
listingsFilterForm.addEventListener("submit", event => {

    event.preventDefault();

    applyAndSyncFilters();

});

// Aplica automaticamente o filtro de tipo.
typeSelect.addEventListener("change", applyAndSyncFilters);

// Atualiza os bairros e aplica o filtro de cidade.
citySelect.addEventListener("change", () => {

    updateNeighborhoods(citySelect.value);

    applyAndSyncFilters();

});

// Aplica automaticamente o filtro de bairro.
neighborhoodSelect.addEventListener(
    "change",
    applyAndSyncFilters
);

// Atualiza o preço durante a movimentação do slider.
priceInput.addEventListener("input", () => {

    updatePriceDisplay();

    clearTimeout(priceFilterTimeout);

    priceFilterTimeout = setTimeout(
        applyAndSyncFilters,
        200
    );

});

// Aplica imediatamente ao concluir a movimentação.
priceInput.addEventListener(
    "change",
    applyAndSyncFilters
);

// Atualiza a ordenação dos resultados.
sortSelect.addEventListener("change", applyAndSyncFilters);

// Limpa os filtros.
clearFiltersButton.addEventListener("click", () => {

    typeSelect.value = "";

    updateCities();

    updateNeighborhoods("");

    updatePriceRange();

    sortSelect.value = "default";

    applyAndSyncFilters();

});

// Navegação entre as páginas.
nextPageButton.addEventListener("click", () => {

    const totalPages = getTotalPages(
        filteredProperties.length,
        propertiesPerPage
    );

    if (currentPage < totalPages) {

        handlePageChange(currentPage + 1);

    }

});

previousPageButton.addEventListener("click", () => {

    if (currentPage > 1) {

        handlePageChange(currentPage - 1);

    }

});

// Inicializa os componentes da página.
initTheme();
initMenu();
initFooter();
initFavoriteButtons(listingsGrid);
updateFavoritesCount();

// Carrega o catálogo.
void loadListings();