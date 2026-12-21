import {
    getPublicPropertyById,
    getPublicPropertyImageUrl
} from "../services/publicProperties.js";

import { initTheme } from "../modules/theme.js";
import { initMenu } from "../modules/menu.js";

import {
    isFavorite,
    initFavoriteButtons,
    updateFavoritesCount
} from "../modules/favorites.js";

import { formatCurrency } from "../modules/formatters.js";
import { createWhatsAppLink } from "../modules/whatsapp.js";
import { initDemoDialog, showDemoDialog } from "../modules/demoDialog.js";
import { initFooter } from "../modules/footer.js";

const urlParams = new URLSearchParams(window.location.search);

const propertyId = urlParams.get("id");
const origin = urlParams.get("origem");

const propertyDetails = document.querySelector("#property-details");

const returnPaths = {
    inicio: "index.html",
    favoritos: "favoritos.html",
    venda: "imoveis.html?finalidade=venda",
    aluguel: "imoveis.html?finalidade=aluguel"
};

const returnTexts = {
    inicio: "Voltar para o início",
    favoritos: "Voltar aos favoritos",
    venda: "Voltar para os imóveis à venda",
    aluguel: "Voltar para os imóveis para alugar"
};


/* =========================================
   NAVEGAÇÃO
========================================= */

function configureBackLink(property) {

    const backLink = propertyDetails.querySelector(
        ".property-details-back"
    );

    const purpose = property?.purposes?.[0];

    const defaultUrl = purpose
        ? `imoveis.html?finalidade=${purpose}`
        : "imoveis.html";

    backLink.href = Object.hasOwn(returnPaths, origin)
        ? returnPaths[origin]
        : defaultUrl;

    backLink.textContent = Object.hasOwn(returnTexts, origin)
        ? returnTexts[origin]
        : "Voltar para os imóveis";

    const previousPage = document.referrer
        ? new URL(document.referrer)
        : null;

    const cameFromOurSite =
        previousPage &&
        previousPage.origin === window.location.origin &&
        (
            previousPage.pathname.endsWith("/index.html") ||
            previousPage.pathname.endsWith("/imoveis.html") ||
            previousPage.pathname.endsWith("/favoritos.html") ||
            previousPage.pathname.endsWith("/")
        );

    backLink.addEventListener("click", event => {

        if (
            !cameFromOurSite ||
            window.history.length <= 1 ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        event.preventDefault();

        window.history.back();

    });

}


/* =========================================
   LOCALIZAÇÃO
========================================= */

function formatLocation(location) {

    if (!location) {
        return "Localização sob consulta";
    }

    const generalLocation = [
        location.neighborhood,
        location.city,
        location.state
    ].filter(Boolean).join(", ");

    if (location.visibility === "neighborhood") {

        return generalLocation || "Localização sob consulta";

    }

    if (location.visibility === "full") {

        const streetAddress = [
            location.street,
            location.number,
            location.complement
        ].filter(Boolean).join(", ");

        return [
            streetAddress,
            generalLocation,
            location.zipCode
        ].filter(Boolean).join(" — ")
            || "Localização sob consulta";

    }

    return "Localização sob consulta";

}


/* =========================================
   PREÇOS
========================================= */

function renderPrices(property) {

    const container = propertyDetails.querySelector(
        ".property-details-price"
    );

    const purposes = property.purposes ?? [];

    function appendPrice(label, price, onRequest, status, suffix) {

        const line = document.createElement("div");

        let formattedPrice = onRequest
            ? "Sob consulta"
            : formatCurrency(price, 2);

        if (!onRequest && Number.isFinite(price)) {
            formattedPrice += suffix;
        }

        line.textContent = `${label}: ${formattedPrice}`;

        if (status === "reserved") {

            const badge = document.createElement("span");

            badge.className = "property-reserved";
            badge.textContent = "Reservado";

            line.append(badge);

        }

        container.append(line);

    }

    if (purposes.includes("venda")) {

        appendPrice(
            "Venda",
            property.salePrice,
            property.salePriceOnRequest,
            property.saleStatus,
            ""
        );

    }

    if (purposes.includes("aluguel")) {

        appendPrice(
            "Aluguel",
            property.rentPrice,
            property.rentPriceOnRequest,
            property.rentStatus,
            " / mês"
        );

    }

}


/* =========================================
   GALERIA DE FOTOGRAFIAS
========================================= */

function renderGallery(property) {

    const gallery = propertyDetails.querySelector(
        ".property-gallery"
    );

    const mainImage = gallery.querySelector(
        ".property-details-image"
    );

    const placeholder = gallery.querySelector(
        ".property-gallery-placeholder"
    );

    const thumbnails = gallery.querySelector(
        ".property-gallery-thumbnails"
    );

    const photos = property.photos?.images ?? [];

    const paths = photos.map(photo => photo.path);

    const coverImage = property.photos?.coverImage;

    // Coloca a capa em primeiro lugar sem alterar
    // a ordem das demais fotografias.
    const orderedPaths = [
        ...new Set([
            ...(paths.includes(coverImage) ? [coverImage] : []),
            ...paths
        ])
    ];

    const imageUrls = orderedPaths
        .map(path => getPublicPropertyImageUrl(property.id, path))
        .filter(Boolean);

    gallery.classList.toggle(
        "single-image",
        imageUrls.length <= 1
    );

    thumbnails.hidden = imageUrls.length <= 1;

    mainImage.addEventListener("error", () => {

        mainImage.hidden = true;
        placeholder.hidden = false;

    });

    function selectImage(index) {

        mainImage.hidden = false;
        placeholder.hidden = true;

        mainImage.src = imageUrls[index];

        mainImage.alt =
            `${property.title} — Foto ${index + 1}`;

        thumbnails.querySelectorAll("button")
            .forEach((button, buttonIndex) => {

                const active = buttonIndex === index;

                button.classList.toggle("is-active", active);

                button.setAttribute(
                    "aria-pressed",
                    String(active)
                );

            });

    }

    if (imageUrls.length === 0) {

        mainImage.hidden = true;
        placeholder.hidden = false;

        return;

    }

    if (imageUrls.length > 1) {

        imageUrls.forEach((url, index) => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "property-gallery-thumbnail";

            button.setAttribute(
                "aria-label",
                `Visualizar foto ${index + 1} do imóvel`
            );

            const image = document.createElement("img");

            image.alt = "";
            image.loading = "lazy";
            image.decoding = "async";
            image.src = url;

            button.append(image);

            button.addEventListener("click", () => {
                selectImage(index);
            });

            thumbnails.append(button);

        });

    }

    selectImage(0);

}


/* =========================================
   CARACTERÍSTICAS E ÁREAS
========================================= */

function renderCharacteristics(property) {

    const container = propertyDetails.querySelector(
        ".property-details-features"
    );

    const characteristics = property.characteristics ?? {};
    const areas = property.areas ?? {};

    const formatArea = value =>
        Number.isFinite(value) && value > 0
            ? `${value.toLocaleString("pt-BR")} m²`
            : null;

    const information = [

        ["Quartos", characteristics.bedrooms],
        ["Suítes", characteristics.suites],
        ["Banheiros", characteristics.bathrooms],
        ["Lavabos", characteristics.halfBathrooms],
        ["Vagas", characteristics.parkingSpaces],
        ["Salas", characteristics.rooms],

        [
            "Andar",
            characteristics.floor === 0
                ? "Térreo"
                : Number.isFinite(characteristics.floor)
                    ? `${characteristics.floor}º`
                    : null
        ],

        ["Área do terreno", formatArea(areas.landArea)],
        ["Área construída", formatArea(areas.builtArea)],
        ["Área privativa", formatArea(areas.privateArea)]

    ];

    information.forEach(([label, value]) => {

        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return;
        }

        if (typeof value === "number" && !Number.isFinite(value)) {
            return;
        }

        const card = document.createElement("div");
        card.className = "property-feature";

        const number = document.createElement("strong");
        number.textContent = value;

        const caption = document.createElement("span");
        caption.textContent = label;

        card.append(number, caption);

        container.append(card);

    });

    container.hidden = container.childElementCount === 0;

}


/* =========================================
   CUSTOS ADICIONAIS
========================================= */

function renderCosts(property) {

    const section = propertyDetails.querySelector(
        ".property-costs"
    );

    const list = section.querySelector("ul");

    const costs = property.costs ?? {};

    function appendCost(label, value) {

        const item = document.createElement("li");

        item.textContent = `${label}: ${value}`;

        list.append(item);

    }

    if (Number.isFinite(costs.condominiumFee)) {

        appendCost(
            "Condomínio",
            `${formatCurrency(costs.condominiumFee)} / mês`
        );

    }

    if (Number.isFinite(costs.iptu?.amount)) {

        const frequency = costs.iptu.frequency;

        const suffix = frequency === "monthly"
            ? " / mês"
            : frequency === "annual"
                ? " / ano"
                : "";

        appendCost(
            "IPTU",
            `${formatCurrency(costs.iptu.amount)}${suffix}`
        );

    }

    section.hidden = list.childElementCount === 0;

}


/* =========================================
   COMODIDADES E DIFERENCIAIS
========================================= */

function renderAmenities(property) {

    const container = propertyDetails.querySelector(
        ".property-amenities"
    );

    const features = property.features ?? {};

    const groups = [

        ["Comodidades do imóvel", features.property],
        ["Infraestrutura do condomínio", features.condominium],
        ["Diferenciais", features.custom]

    ];

    groups.forEach(([title, items]) => {

        if (!Array.isArray(items) || items.length === 0) {
            return;
        }

        const section = document.createElement("section");
        section.className = "property-description";

        const heading = document.createElement("h2");
        heading.textContent = title;

        const list = document.createElement("ul");
        list.className = "property-information-list";

        items.forEach(item => {

            const listItem = document.createElement("li");

            listItem.textContent = item;

            list.append(listItem);

        });

        section.append(heading, list);

        container.append(section);

    });

}


/* =========================================
   COMPARTILHAMENTO E CONTATO
========================================= */

function configureActions(property) {

    const propertyUrl = new URL(
        "imovel.html",
        window.location.href
    );

    propertyUrl.searchParams.set("id", property.id);

    const favoriteButton = propertyDetails.querySelector(
        ".favorite-button"
    );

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

    const shareButton = propertyDetails.querySelector(
        ".property-share-button"
    );

    const shareFeedback = propertyDetails.querySelector(
        "#share-feedback"
    );

    let feedbackTimeout;

    function showShareFeedback(message) {

        clearTimeout(feedbackTimeout);

        shareFeedback.textContent = message;

        feedbackTimeout = setTimeout(() => {
            shareFeedback.textContent = "";
        }, 4000);

    }

    shareButton.addEventListener("click", async () => {

        try {

            if (navigator.share) {

                await navigator.share({
                    title: property.title,
                    text: `Confira este imóvel: ${property.title}`,
                    url: propertyUrl.href
                });

            } else if (navigator.clipboard?.writeText) {

                await navigator.clipboard.writeText(
                    propertyUrl.href
                );

                showShareFeedback("Link copiado!");

            } else {

                showShareFeedback(
                    "Compartilhamento indisponível neste navegador."
                );

            }

        } catch (error) {

            if (error.name !== "AbortError") {

                console.error("Erro ao compartilhar imóvel:", error);

                showShareFeedback(
                    "Não foi possível compartilhar o imóvel."
                );

            }

        }

    });

    const whatsappMessage =
        `Olá! Tenho interesse no imóvel "${property.title}".` +
        `\n\nLink: ${propertyUrl.href}`;

    const whatsappUrl = createWhatsAppLink(whatsappMessage);

    const contact = propertyDetails.querySelector(
        ".property-contact"
    );

    const contactButton = document.createElement(
        whatsappUrl ? "a" : "button"
    );

    contactButton.className =
        "whatsapp-button property-whatsapp-button";

    contactButton.innerHTML = `
        <img src="assets/icons/whatsapp.svg" alt="">
        Tenho interesse
    `;

    if (whatsappUrl) {

        contactButton.href = whatsappUrl;
        contactButton.target = "_blank";
        contactButton.rel = "noopener noreferrer";

    } else {

        contactButton.type = "button";

        contactButton.addEventListener("click", () => {
            showDemoDialog("WhatsApp");
        });

    }

    contact.append(contactButton);

}


/* =========================================
   RENDERIZAÇÃO DA PÁGINA
========================================= */

function renderProperty(property) {

    document.title = `${property.title} | ImóvelPro`;

    propertyDetails.innerHTML = `

        <a class="property-details-back"></a>

        <div class="property-details-heading">

            <h1 class="property-details-title"></h1>

            <div class="property-details-actions">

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

                <button
                    type="button"
                    class="property-share-button"
                    aria-label="Compartilhar imóvel"
                    title="Compartilhar imóvel"
                >
                    <img src="assets/icons/share.svg" alt="">
                </button>

            </div>

        </div>

        <p
            id="share-feedback"
            class="share-feedback"
            role="status"
            aria-live="polite"
        ></p>

        <p class="property-details-location"></p>

        <div class="property-gallery">

            <img
                class="property-details-image"
                decoding="async"
                alt=""
            >

            <div class="property-gallery-placeholder" hidden>
                Fotografia indisponível
            </div>

            <div
                class="property-gallery-thumbnails"
                role="group"
                aria-label="Fotografias do imóvel"
            ></div>

        </div>

        <div class="property-details-price"></div>

        <div class="property-details-features"></div>

        <section class="property-description">
            <h2>Sobre este imóvel</h2>
            <p id="property-description-text"></p>
        </section>

        <section class="property-description property-costs">
            <h2>Custos adicionais</h2>
            <ul class="property-information-list"></ul>
        </section>

        <div class="property-amenities"></div>

        <div class="property-contact"></div>

    `;

    propertyDetails.querySelector(
        ".property-details-title"
    ).textContent = property.title;

    propertyDetails.querySelector(
        ".property-details-location"
    ).textContent = formatLocation(property.location);

    propertyDetails.querySelector(
        "#property-description-text"
    ).textContent = property.description
        || "Descrição não disponível.";

    configureBackLink(property);
    renderGallery(property);
    renderPrices(property);
    renderCharacteristics(property);
    renderCosts(property);
    renderAmenities(property);
    configureActions(property);

}


/* =========================================
   ESTADOS DA PÁGINA
========================================= */

function renderMessage(title, message, retry = false) {

    propertyDetails.innerHTML = `

        <div class="property-not-found">

            <a class="property-details-back"></a>

            <h1></h1>

            <p role="status"></p>

        </div>

    `;

    propertyDetails.querySelector("h1").textContent = title;

    propertyDetails.querySelector("p").textContent = message;

    configureBackLink();

    if (retry) {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "btn btn-primary";
        button.textContent = "Tentar novamente";

        button.addEventListener("click", loadProperty);

        propertyDetails.querySelector(
            ".property-not-found"
        ).append(button);

    }

}


/* =========================================
   CONSULTA AO FIREBASE
========================================= */

async function loadProperty() {

    if (!propertyId) {

        renderMessage(
            "Imóvel não encontrado",
            "O endereço deste anúncio é inválido."
        );

        return;

    }

    renderMessage(
        "Carregando imóvel...",
        "Aguarde enquanto buscamos as informações."
    );

    try {

        const property = await getPublicPropertyById(propertyId);

        if (!property) {

            renderMessage(
                "Imóvel indisponível",
                "Este imóvel não está mais disponível para divulgação."
            );

            return;

        }

        renderProperty(property);

    } catch (error) {

        console.error("Erro ao carregar imóvel:", error);

        renderMessage(
            "Não foi possível carregar o imóvel",
            "Verifique sua conexão e tente novamente.",
            true
        );

    }

}


/* =========================================
   INICIALIZAÇÃO
========================================= */

initTheme();
initMenu();
initFavoriteButtons(propertyDetails);
updateFavoritesCount();
initFooter();
initDemoDialog();

loadProperty();