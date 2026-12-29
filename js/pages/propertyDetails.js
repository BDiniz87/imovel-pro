import {
    getPublicPropertyById
} from "../services/publicProperties.js";

import {
    initPropertyGallery
} from "../modules/propertyGallery.js";
import {
    isFavorite,
    initFavoriteButtons
} from "../modules/favorites.js";

import { formatCurrencyCompact } from "../modules/formatters.js";
import { createWhatsAppLink } from "../modules/whatsapp.js";
import { initDemoDialog, showDemoDialog } from "../modules/demoDialog.js";
import {
    renderPropertyDetailsFeatures
} from "../modules/propertyDetailsFeatures.js";
import {
    createPropertyIcon
} from "../modules/propertyIcons.js";
import {
    renderPropertyLocation
} from "../modules/propertyLocation.js";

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

    container.replaceChildren();


    function appendPrice(
        label,
        price,
        onRequest,
        status,
        suffix
    ) {

        const item = document.createElement("div");
        item.className = "property-price-item";


        // Rótulo e situação comercial.
        const heading = document.createElement("div");
        heading.className = "property-price-heading";

        const caption = document.createElement("span");
        caption.className = "property-price-label";
        caption.textContent = label;

        heading.append(caption);


        if (status === "reserved") {

            const badge = document.createElement("span");

            badge.className = "property-reserved";
            badge.textContent = "Reservado";

            heading.append(badge);

        }


        // Valor e periodicidade.
        const amount = document.createElement("div");
        amount.className = "property-price-amount";

        const value = document.createElement("strong");
        value.className = "property-price-value";

        value.textContent = onRequest
            ? "Sob consulta"
            : formatCurrencyCompact(price);

        amount.append(value);


        if (
            !onRequest &&
            Number.isFinite(price) &&
            suffix
        ) {

            const period = document.createElement("span");

            period.className = "property-price-period";
            period.textContent = suffix;

            amount.append(period);

        }


        item.append(heading, amount);

        container.append(item);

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
            "/ mês"
        );

    }


    container.hidden =
        container.childElementCount === 0;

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
            `${formatCurrencyCompact(costs.condominiumFee)} / mês`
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
            `${formatCurrencyCompact(costs.iptu.amount)}${suffix}`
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

    container.replaceChildren();


    groups.forEach(([title, items]) => {

        if (!Array.isArray(items)) return;


        // Remove itens inválidos, vazios e duplicados.
        const validItems = [...new Set(

            items
                .filter(item => typeof item === "string")
                .map(item => item.trim())
                .filter(Boolean)

        )];

        if (validItems.length === 0) return;


        const section = document.createElement("section");

        section.className = "property-description";

        const heading = document.createElement("h2");

        heading.textContent = title;


        const list = document.createElement("ul");

        list.className = "property-information-list";
        list.setAttribute("role", "list");


        validItems.forEach(item => {

            const listItem = document.createElement("li");

            const text = document.createElement("span");

            text.textContent = item;

            listItem.append(
                createPropertyIcon("check"),
                text
            );

            list.append(listItem);

        });


        section.append(heading, list);

        container.append(section);

    });


    container.hidden =
        container.childElementCount === 0;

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

    const contacts = propertyDetails.querySelectorAll(
        ".property-contact"
    );

    contacts.forEach(contact => {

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


        contact.replaceChildren(contactButton);

    });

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

            <button
                type="button"
                class="property-gallery-open"
                aria-label="Ampliar fotografia"
                disabled
            >

                <img
                    class="property-details-image"
                    decoding="async"
                    alt=""
                >

                <span
                    class="property-gallery-placeholder"
                    hidden
                >
                    Fotografia indisponível
                </span>

                <span
                    class="property-gallery-expand"
                    aria-hidden="true"
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    >
                        <path d="M8 3H3v5M16 3h5v5"/>
                        <path d="M21 16v5h-5M3 16v5h5"/>
                    </svg>

                    Ampliar
                </span>

            </button>

            <div
                class="property-gallery-thumbnails"
                role="group"
                aria-label="Fotografias do imóvel"
            ></div>

        </div>

        <div class="property-commercial">

            <div class="property-commercial-main">

                <div class="property-details-price"></div>

                <div class="property-contact"></div>

            </div>

            <section class="property-costs" hidden>

                <h2>Custos adicionais</h2>

                <ul class="property-cost-list" role="list"></ul>

            </section>

        </div>

        <div class="property-details-features"></div>

        <section class="property-description">
            <h2>Sobre este imóvel</h2>
            <p id="property-description-text"></p>
        </section>

        <div class="property-amenities"></div>

        <section
            class="property-description property-location"
            hidden
        ></section>

        <div class="property-contact"></div>

    `;

    propertyDetails.querySelector(
        ".property-details-title"
    ).textContent = property.title;

    propertyDetails.querySelector(
        ".property-details-location"
    ).textContent = formatLocation(property.location);

    const description =
        typeof property.description === "string"
            ? property.description.trim()
            : "";

    propertyDetails.querySelector(
        "#property-description-text"
    ).textContent =
        description || "Descrição não disponível.";

    configureBackLink(property);
    initPropertyGallery(
        propertyDetails.querySelector(".property-gallery"),
        property
    );
    renderPrices(property);
    renderPropertyDetailsFeatures(
        propertyDetails.querySelector(".property-details-features"),
        property
    );
    renderCosts(property);
    renderAmenities(property);
    renderPropertyLocation(
        propertyDetails.querySelector(".property-location"),
        property.location
    );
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

initFavoriteButtons(propertyDetails);

initDemoDialog();

loadProperty();