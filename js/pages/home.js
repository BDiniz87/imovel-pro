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
    filterPublicProperties,
    getPublicCities,
    getPublicNeighborhoods,
    getPublicPriceConfig,
    sortPublicProperties
} from "../modules/publicPropertyFilters.js";

import {
    paginateProperties,
    getTotalPages,
    renderPagination as renderPaginationButtons
} from "../modules/pagination.js";

import { formatPrice } from "../modules/formatters.js";

const priceInput = document.getElementById("price");
const priceValue = document.getElementById("price-value");

const typeSelect = document.getElementById("property-type");
const citySelect = document.getElementById("city");
const neighborhoodSelect = document.getElementById("neighborhood");

const propertiesContainer = document.getElementById("featured-properties");
const propertiesTitle = document.getElementById("properties-title");
const propertiesDescription = document.getElementById("properties-description");

const clearFiltersButton = document.getElementById("clear-filters");
const purposeButtons = document.querySelectorAll(".purpose-button");
const searchForm = document.getElementById("search-form");
const sortSelect = document.getElementById("sort-properties");

const paginationPages = document.getElementById("pagination-pages");
const previousPageButton = document.getElementById("previous-page");
const nextPageButton = document.getElementById("next-page");
const paginationContainer = document.getElementById("pagination");

// Estado da listagem pública.
let properties = [];
let featuredProperties = [];
let currentProperties = [];

let selectedPurpose = "venda";
let searchPurpose = null;

const propertiesPerPage = 4;
let currentPage = 1;

// Retorna os imóveis da finalidade selecionada.
function getPropertiesByPurpose() {

    return filterPublicProperties(properties, {
        purpose: selectedPurpose
    });

}

// Controla os campos de pesquisa durante o carregamento.
function setSearchDisabled(disabled) {

    searchForm.querySelectorAll("input, select, button")
        .forEach(element => {
            element.disabled = disabled;
        });

    sortSelect.disabled = disabled || searchPurpose === null;

}

// Atualiza a situação visual dos botões Comprar e Alugar.
function updatePurposeButtons() {

    purposeButtons.forEach(button => {

        const selected = button.dataset.purpose === selectedPurpose;

        button.classList.toggle("active", selected);

        button.setAttribute("aria-pressed", String(selected));

    });

}

// Preenche as cidades da finalidade selecionada.
function updateCities() {

    citySelect.innerHTML = `
        <option value="">Todas</option>
    `;

    getPublicCities(getPropertiesByPurpose()).forEach(city => {

        const option = document.createElement("option");

        option.value = city;
        option.textContent = city;

        citySelect.appendChild(option);

    });

}

// Preenche os bairros conforme a cidade selecionada.
function updateNeighborhoods(selectedCity) {

    neighborhoodSelect.innerHTML = `
        <option value="">Todos</option>
    `;

    getPublicNeighborhoods(
        getPropertiesByPurpose(),
        selectedCity
    ).forEach(neighborhood => {

        const option = document.createElement("option");

        option.value = neighborhood;
        option.textContent = neighborhood;

        neighborhoodSelect.appendChild(option);

    });

}

// Atualiza o valor apresentado pelo slider.
function updatePriceDisplay() {

    const currentPrice = Number(priceInput.value);

    priceValue.textContent =
        currentPrice === Number(priceInput.max)
            ? "Sem limite"
            : formatPrice(currentPrice, selectedPurpose);

}

// Configura o intervalo de preços.
function updatePriceRange() {

    const config = getPublicPriceConfig(
        properties,
        selectedPurpose
    );

    priceInput.min = config.min;
    priceInput.max = config.max;
    priceInput.step = config.step;
    priceInput.value = config.value;

    updatePriceDisplay();

}

// Exibe mensagens na área dos imóveis.
function showPropertiesMessage(message) {

    const paragraph = document.createElement("p");

    paragraph.classList.add("no-results");
    paragraph.setAttribute("role", "status");
    paragraph.textContent = message;

    propertiesContainer.replaceChildren(paragraph);

    paginationContainer.hidden = true;

}

// Atualiza o cabeçalho dos resultados.
function updateResultsHeader(count) {

    if (count === 0) {

        propertiesTitle.textContent = "Nenhum imóvel encontrado";

        propertiesDescription.textContent =
            "Tente alterar os filtros da sua busca.";

    } else {

        propertiesTitle.textContent = count === 1
            ? "1 imóvel encontrado"
            : `${count} imóveis encontrados`;

        propertiesDescription.textContent = count === 1
            ? "Confira o imóvel que corresponde aos filtros selecionados."
            : "Confira os imóveis que correspondem aos filtros selecionados.";

    }

}

// Renderiza os imóveis da página atual.
function renderCurrentPage() {

    if (currentProperties.length === 0) {

        showPropertiesMessage(
            searchPurpose === null
                ? "Nenhum imóvel em destaque no momento."
                : "Nenhum imóvel encontrado com os filtros selecionados."
        );

        return;

    }

    const sortedProperties = searchPurpose === null
        ? currentProperties
        : sortPublicProperties(
            currentProperties,
            sortSelect.value,
            searchPurpose
        );

    const paginatedProperties = paginateProperties(
        sortedProperties,
        currentPage,
        propertiesPerPage
    );

    const cards = paginatedProperties.map(property =>
        createPublicPropertyCard(property, "inicio")
    );

    propertiesContainer.replaceChildren(...cards);

}

// Atualiza a paginação.
function renderPagination() {

    const totalPages = getTotalPages(
        currentProperties.length,
        propertiesPerPage
    );

    renderPaginationButtons(
        paginationContainer,
        paginationPages,
        previousPageButton,
        nextPageButton,
        currentPage,
        totalPages,
        handlePageChange
    );

}

// Altera a página dos resultados.
function handlePageChange(page) {

    currentPage = page;

    renderCurrentPage();
    renderPagination();

    propertiesContainer.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}

// Restaura a exibição dos imóveis em destaque.
function showFeaturedProperties() {

    searchPurpose = null;
    currentProperties = featuredProperties;
    currentPage = 1;

    propertiesTitle.textContent = "Imóveis em destaque";

    propertiesDescription.textContent =
        "Confira algumas das melhores oportunidades disponíveis.";

    sortSelect.value = "default";
    sortSelect.disabled = true;

    clearFiltersButton.hidden = true;

    renderCurrentPage();
    renderPagination();

}

// Consulta os dados públicos do Firebase.
async function loadHomeProperties() {

    setSearchDisabled(true);

    showPropertiesMessage("Carregando imóveis...");

    try {

        properties = await getPublicProperties();

        featuredProperties = properties.filter(
            property => property.featured === true
        );

        updateCities();
        updateNeighborhoods("");
        updatePriceRange();

        showFeaturedProperties();

        setSearchDisabled(false);

    } catch (error) {

        console.error("Erro ao carregar imóveis:", error);

        showPropertiesMessage(
            "Não foi possível carregar os imóveis. Tente novamente."
        );

        const retryButton = document.createElement("button");

        retryButton.type = "button";
        retryButton.classList.add("search-button");
        retryButton.textContent = "Tentar novamente";

        retryButton.addEventListener("click", loadHomeProperties);

        propertiesContainer.appendChild(retryButton);

    }

}

// Alterna entre compra e aluguel.
purposeButtons.forEach(button => {

    button.addEventListener("click", () => {

        selectedPurpose = button.dataset.purpose;

        updatePurposeButtons();
        updateCities();
        updateNeighborhoods("");
        updatePriceRange();

    });

});

// Atualiza os bairros após selecionar a cidade.
citySelect.addEventListener("change", () => {

    updateNeighborhoods(citySelect.value);

});

priceInput.addEventListener("input", updatePriceDisplay);

// Realiza a pesquisa dos imóveis.
searchForm.addEventListener("submit", event => {

    event.preventDefault();

    const selectedPrice = Number(priceInput.value);

    searchPurpose = selectedPurpose;

    currentProperties = filterPublicProperties(properties, {

        purpose: searchPurpose,

        type: typeSelect.value,

        city: citySelect.value,

        neighborhood: neighborhoodSelect.value,

        price: selectedPrice === Number(priceInput.max)
            ? null
            : selectedPrice

    });

    sortSelect.disabled = false;

    clearFiltersButton.hidden = false;

    updateResultsHeader(currentProperties.length);

    handlePageChange(1);

});

// Limpa os filtros e restaura os destaques.
clearFiltersButton.addEventListener("click", () => {

    selectedPurpose = "venda";

    typeSelect.value = "";

    updatePurposeButtons();
    updateCities();
    updateNeighborhoods("");
    updatePriceRange();

    showFeaturedProperties();

});

// Atualiza a ordenação.
sortSelect.addEventListener("change", () => {

    handlePageChange(1);

});

// Navegação da paginação.
nextPageButton.addEventListener("click", () => {

    const totalPages = getTotalPages(
        currentProperties.length,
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
initFavoriteButtons(propertiesContainer);
updateFavoritesCount();

// Carrega os imóveis públicos.
void loadHomeProperties();