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
    getPublicPriceConfig
} from "../modules/publicPropertyFilters.js";

import { initCarousel } from "../modules/carousel.js";

import { formatPrice } from "../modules/formatters.js";


/* =========================================
   ELEMENTOS DA PÁGINA
========================================= */

const searchForm = document.getElementById("search-form");

const purposeButtons = document.querySelectorAll(
    ".purpose-button"
);

const typeSelect = document.getElementById("property-type");
const citySelect = document.getElementById("city");
const neighborhoodSelect = document.getElementById("neighborhood");

const priceInput = document.getElementById("price");
const priceValue = document.getElementById("price-value");

const propertiesContainer = document.getElementById(
    "featured-properties"
);

const carouselContainer = document.getElementById(
    "featured-carousel"
);

const featuredCarousel = initCarousel(
    carouselContainer
);


/* =========================================
   ESTADO DA PÁGINA
========================================= */

let properties = [];
let featuredProperties = [];

let selectedPurpose = "venda";

/* =========================================
   FORMULÁRIO DE PESQUISA
========================================= */

function getPropertiesByPurpose() {

    return filterPublicProperties(properties, {
        purpose: selectedPurpose
    });

}


function setSearchDisabled(disabled) {

    searchForm.querySelectorAll("input, select, button")
        .forEach(element => {

            element.disabled = disabled;

        });

}


function updatePurposeButtons() {

    purposeButtons.forEach(button => {

        const selected =
            button.dataset.purpose === selectedPurpose;

        button.classList.toggle("active", selected);

        button.setAttribute(
            "aria-pressed",
            String(selected)
        );

    });

}


function updateCities() {

    citySelect.innerHTML = `
        <option value="">Todas</option>
    `;

    getPublicCities(getPropertiesByPurpose())
        .forEach(city => {

            const option = document.createElement("option");

            option.value = city;
            option.textContent = city;

            citySelect.append(option);

        });

}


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

        neighborhoodSelect.append(option);

    });

}


function updatePriceDisplay() {

    const currentPrice = Number(priceInput.value);

    priceValue.textContent =
        currentPrice === Number(priceInput.max)
            ? "Sem limite"
            : formatPrice(currentPrice, selectedPurpose);

}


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


/* =========================================
   REDIRECIONAMENTO DA PESQUISA
========================================= */

function redirectToListings() {

    const url = new URL(
        "imoveis.html",
        window.location.href
    );

    const params = url.searchParams;

    params.set("finalidade", selectedPurpose);

    if (typeSelect.value) {

        params.set("tipo", typeSelect.value);

    }

    if (citySelect.value) {

        params.set("cidade", citySelect.value);

    }

    if (neighborhoodSelect.value) {

        params.set("bairro", neighborhoodSelect.value);

    }

    const selectedPrice = Number(priceInput.value);

    if (selectedPrice !== Number(priceInput.max)) {

        params.set("preco", String(selectedPrice));

    }

    window.location.assign(url.href);

}

/* =========================================
   IMÓVEIS EM DESTAQUE
========================================= */

function showPropertiesMessage(message) {

    propertiesContainer.classList.remove(
        "has-slides"
    );

    const paragraph = document.createElement("p");

    paragraph.className = "no-results";

    paragraph.setAttribute("role", "status");

    paragraph.textContent = message;

    propertiesContainer.replaceChildren(paragraph);

    featuredCarousel.refresh();

}


function renderFeaturedProperties() {

    if (featuredProperties.length === 0) {

        showPropertiesMessage(
            "Nenhum imóvel em destaque no momento."
        );

        return;

    }

    // Cria os cards apenas durante a renderização inicial.
    const cards = featuredProperties.map(property => {

        const card = createPublicPropertyCard(
            property,
            "inicio"
        );

        card.classList.add("carousel-slide");

        return card;

    });

    propertiesContainer.classList.add(
        "has-slides"
    );

    propertiesContainer.replaceChildren(...cards);

    featuredCarousel.refresh();

}

/* =========================================
   CONSULTA AO FIREBASE
========================================= */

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

        renderFeaturedProperties();

        setSearchDisabled(false);

    } catch (error) {

        console.error(
            "Erro ao carregar imóveis:",
            error
        );

        showPropertiesMessage(
            "Não foi possível carregar os imóveis. Tente novamente."
        );

        const retryButton = document.createElement("button");

        retryButton.type = "button";
        retryButton.className = "search-button";
        retryButton.textContent = "Tentar novamente";

        retryButton.addEventListener(
            "click",
            loadHomeProperties
        );

        propertiesContainer.append(retryButton);

    }

}


/* =========================================
   EVENTOS
========================================= */

purposeButtons.forEach(button => {

    button.addEventListener("click", () => {

        selectedPurpose = button.dataset.purpose;

        updatePurposeButtons();
        updateCities();
        updateNeighborhoods("");
        updatePriceRange();

    });

});


citySelect.addEventListener("change", () => {

    updateNeighborhoods(citySelect.value);

});


priceInput.addEventListener(
    "input",
    updatePriceDisplay
);


searchForm.addEventListener("submit", event => {

    event.preventDefault();

    redirectToListings();

});

/* =========================================
   INICIALIZAÇÃO
========================================= */

initTheme();
initMenu();
initFooter();

initFavoriteButtons(propertiesContainer);

updateFavoritesCount();

void loadHomeProperties();