import { isFavorite } from "./favorites.js";
import { formatCurrency } from "./formatters.js";
import {
    getPublicPropertyImageUrl
} from "../services/publicProperties.js";

// Cria o card utilizando os dados públicos do Firestore.
export function createPublicPropertyCard(property, origin) {

    const card = document.createElement("article");

    card.classList.add("property-card");

    // Estrutura HTML sem interpolação de dados cadastrados.
    card.innerHTML = `
        <div class="property-image">

            <a class="property-image-link">
                <img alt="" loading="lazy">

                <span class="property-photo-placeholder" hidden>
                    Fotografia indisponível
                </span>
            </a>

            <span class="property-purpose"></span>

            <button type="button" class="favorite-button">
                <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/>
                </svg>
            </button>

        </div>

        <div class="property-content">

            <h3>
                <a class="property-title-link"></a>
            </h3>

            <p class="property-location"></p>

            <div class="property-features"></div>

            <div class="property-prices"></div>

        </div>
    `;

    const purposes = property.purposes ?? [];

    // Prepara os links para a página de detalhes.
    const params = new URLSearchParams({
        id: property.id,
        origem: origin
    });

    const detailsUrl = `imovel.html?${params}`;

    const imageLink = card.querySelector(".property-image-link");
    const titleLink = card.querySelector(".property-title-link");

    imageLink.href = detailsUrl;

    imageLink.setAttribute(
        "aria-label",
        `Ver detalhes de ${property.title}`
    );

    titleLink.href = detailsUrl;
    titleLink.textContent = property.title;

    // Configura a fotografia de capa.
    const image = card.querySelector("img");

    const placeholder = card.querySelector(
        ".property-photo-placeholder"
    );

    function showPlaceholder() {

        image.hidden = true;
        placeholder.hidden = false;

    }

    const imageUrl = getPublicPropertyImageUrl(
        property.id,
        property.photos?.coverImage
    );

    image.addEventListener("error", showPlaceholder);

    if (imageUrl) {

        image.src = imageUrl;

    } else {

        showPlaceholder();

    }

    // Identifica as finalidades disponíveis.
    const purposeLabels = {
        venda: "Venda",
        aluguel: "Aluguel"
    };

    card.querySelector(".property-purpose").textContent =
        purposes.map(purpose => purposeLabels[purpose])
            .filter(Boolean)
            .join(" e ");

    // Configura o botão de favoritos.
    const favoriteButton = card.querySelector(".favorite-button");
    const favorited = isFavorite(property.id);

    favoriteButton.dataset.propertyId = property.id;

    favoriteButton.classList.toggle("favorited", favorited);

    favoriteButton.setAttribute(
        "aria-pressed",
        String(favorited)
    );

    favoriteButton.setAttribute(
        "aria-label",
        favorited
            ? "Remover dos favoritos"
            : "Adicionar aos favoritos"
    );

    // Exibe somente as informações públicas de localização.
    const location = property.location ?? {};

    card.querySelector(".property-location").textContent =

        [location.neighborhood, location.city, location.state]
            .filter(Boolean)
            .join(", ") || "Localização sob consulta";

    // Exibe as principais características do imóvel.
    const characteristics = property.characteristics ?? {};

    const features = [
        ["🛏", characteristics.bedrooms, "Quartos"],
        ["🚿", characteristics.bathrooms, "Banheiros"],
        ["🚗", characteristics.parkingSpaces, "Vagas"]
    ];

    const featuresContainer = card.querySelector(
        ".property-features"
    );

    features.forEach(([icon, value, label]) => {

        if (!(value > 0)) return;

        const span = document.createElement("span");

        span.textContent = `${icon} ${value}`;

        span.setAttribute("aria-label", `${value} ${label}`);

        featuresContainer.appendChild(span);

    });

    // Exibe o preço correspondente a cada finalidade.
    const pricesContainer = card.querySelector(".property-prices");

    purposes.forEach(purpose => {

        const isSale = purpose === "venda";

        const price = isSale
            ? property.salePrice
            : property.rentPrice;

        const priceOnRequest = isSale
            ? property.salePriceOnRequest
            : property.rentPriceOnRequest;

        const priceElement = document.createElement("p");

        priceElement.classList.add("property-price");

        const formattedPrice = priceOnRequest
            ? "Sob consulta"
            : formatCurrency(
                price,
                Number.isInteger(price) ? 0 : 2
            ) + (isSale ? "" : " / mês");

        priceElement.textContent =
            `${purposeLabels[purpose]}: ${formattedPrice}`;

        pricesContainer.appendChild(priceElement);

    });

    return card;
}