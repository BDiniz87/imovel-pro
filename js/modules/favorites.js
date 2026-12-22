const savedFavorites = localStorage.getItem("favorites");
const favorites = savedFavorites
    ? JSON.parse(savedFavorites).map(String)
    : [];

function saveFavorites() {

    localStorage.setItem("favorites",JSON.stringify(favorites));
}

export function toggleFavorite(propertyId) {

    const id = String(propertyId);

    if (isFavorite(id)) {

        const index = favorites.indexOf(id);

        favorites.splice(index, 1);

    } else {

        favorites.push(id);

    }

    saveFavorites();

    return isFavorite(id);
}

export function isFavorite(propertyId) {

    return favorites.includes(String(propertyId));
}

export function getFavoritesCount() {
    return favorites.length;
}

// Retorna uma cópia dos identificadores favoritos.
export function getFavoriteIds() {

    return [...favorites];

}

export function updateFavoritesCount() {

    const favoritesCountElement = document.querySelector('#favorites-count');

    if (!favoritesCountElement) {
        return;
    }

    const favoritesCount = getFavoritesCount();

    favoritesCountElement.textContent = favoritesCount;

    const favoritesIcon = document.querySelector(".favorites-icon");

    const hasFavorites = favoritesCount > 0;

    favoritesIcon.classList.toggle("favorited", hasFavorites);

}

export function initFavoriteButtons(container, onFavoriteChange) {

    container.addEventListener("click", (event) => {
    
        const button = event.target.closest(".favorite-button");
    
        if (!button) {
            return;
        }
    
        const propertyId = button.dataset.propertyId;
    
        const isFavorited = toggleFavorite(propertyId);
    
        button.classList.toggle("favorited", isFavorited);

        button.setAttribute("aria-pressed", String(isFavorited));
    
        button.setAttribute(
            "aria-label",
            isFavorited ? "Remover dos favoritos" : "Adicionar aos favoritos"
        );

        updateFavoritesCount();

        if (typeof onFavoriteChange === "function") {
            onFavoriteChange();
        }
    
    });

}