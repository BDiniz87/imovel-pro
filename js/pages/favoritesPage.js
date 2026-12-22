import { initTheme } from "../modules/theme.js";
import { initMenu } from "../modules/menu.js";
import { initFooter } from "../modules/footer.js";

import {
    initFavoriteButtons,
    updateFavoritesCount,
    getFavoriteIds,
    isFavorite,
    toggleFavorite
} from "../modules/favorites.js";

import {
    getPublicPropertyById
} from "../services/publicProperties.js";

import {
    createPublicPropertyCard
} from "../modules/publicPropertyCard.js";


const favoritesGrid = document.getElementById(
    "favorites-grid"
);

// Identificadores de imóveis que não estão disponíveis.
let unavailableIds = [];


/* =========================================
   MENSAGENS DA PÁGINA
========================================= */

function showMessage(title, message) {

    const container = document.createElement("div");

    container.className = "favorites-empty";

    const heading = document.createElement("h2");

    heading.textContent = title;

    const paragraph = document.createElement("p");

    paragraph.textContent = message;

    paragraph.setAttribute("role", "status");

    container.append(heading, paragraph);

    favoritesGrid.append(container);

    return container;

}


function showEmptyFavorites() {

    const container = showMessage(
        "Nenhum imóvel favorito ainda",
        "Explore nossos imóveis e salve os que mais gostar."
    );

    const link = document.createElement("a");

    link.href = "imoveis.html";
    link.className = "favorites-explore";
    link.textContent = "Explorar imóveis";

    container.append(link);

}


/* =========================================
   IMÓVEIS INDISPONÍVEIS
========================================= */

function removeUnavailableFavorites() {

    unavailableIds.forEach(id => {

        if (isFavorite(id)) {

            toggleFavorite(id);

        }

    });

    unavailableIds = [];

    updateFavoritesCount();

    refreshFavorites();

}


function showUnavailableFavorites() {

    const count = unavailableIds.length;

    const message = count === 1
        ? "Um dos seus imóveis favoritos está indisponível no momento."
        : `${count} dos seus imóveis favoritos estão indisponíveis no momento.`;

    const container = showMessage(
        "Imóveis indisponíveis",
        message
    );

    container.classList.add("favorites-unavailable");

    const button = document.createElement("button");

    button.type = "button";
    button.className = "favorites-explore";

    button.textContent = "Remover indisponíveis dos favoritos";

    button.addEventListener(
        "click",
        removeUnavailableFavorites
    );

    container.append(button);

}


/* =========================================
   ATUALIZAÇÃO DOS FAVORITOS
========================================= */

function refreshFavorites() {

    // Remove somente os cards que deixaram
    // de pertencer aos favoritos.
    const cards = favoritesGrid.querySelectorAll(
        ".property-card"
    );

    cards.forEach(card => {

        const button = card.querySelector(
            ".favorite-button"
        );

        const propertyId = button.dataset.propertyId;

        if (!isFavorite(propertyId)) {

            card.remove();

        }

    });

    // Remove mensagens anteriores.
    favoritesGrid.querySelectorAll(".favorites-empty")
        .forEach(element => element.remove());

    unavailableIds = unavailableIds.filter(id =>
        isFavorite(id)
    );

    if (getFavoriteIds().length === 0) {

        showEmptyFavorites();

        return;

    }

    if (unavailableIds.length > 0) {

        showUnavailableFavorites();

    }

}


/* =========================================
   CONSULTA AO FIREBASE
========================================= */

async function loadFavorites() {

    favoritesGrid.replaceChildren();

    unavailableIds = [];

    const favoriteIds = getFavoriteIds();

    // Não consulta o Firestore quando não
    // existem imóveis favoritos.
    if (favoriteIds.length === 0) {

        showEmptyFavorites();

        return;

    }

    showMessage(
        "Carregando favoritos...",
        "Aguarde enquanto buscamos seus imóveis."
    );

    try {

        // Consulta todos os imóveis favoritos em paralelo.
        const properties = await Promise.all(
            favoriteIds.map(id => getPublicPropertyById(id))
        );

        favoritesGrid.replaceChildren();

        properties.forEach((property, index) => {

            const propertyId = favoriteIds[index];

            if (!property) {

                unavailableIds.push(propertyId);

                return;

            }

            if (!isFavorite(propertyId)) {

                return;

            }

            const card = createPublicPropertyCard(
                property,
                "favoritos"
            );

            favoritesGrid.append(card);

        });

        refreshFavorites();

    } catch (error) {

        console.error(
            "Erro ao carregar favoritos:",
            error
        );

        favoritesGrid.replaceChildren();

        const container = showMessage(
            "Não foi possível carregar os favoritos",
            "Verifique sua conexão e tente novamente."
        );

        const button = document.createElement("button");

        button.type = "button";
        button.className = "favorites-explore";
        button.textContent = "Tentar novamente";

        button.addEventListener("click", loadFavorites);

        container.append(button);

    }

}


/* =========================================
   INICIALIZAÇÃO
========================================= */

initTheme();
initMenu();
initFooter();

initFavoriteButtons(
    favoritesGrid,
    refreshFavorites
);

updateFavoritesCount();

void loadFavorites();