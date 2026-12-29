import { siteConfig } from "../config.js";

/* =========================================
   LOCALIZAÇÃO PÚBLICA DO IMÓVEL
========================================= */

export function getPropertyMapLocation(location) {

    if (
        !location ||
        !["full", "neighborhood"].includes(location.visibility)
    ) {
        return null;
    }

    const clean = value =>
        typeof value === "string" ? value.trim() : "";

    const city = clean(location.city);
    const state = clean(location.state);
    const neighborhood = clean(location.neighborhood);

    if (!city || !state) {
        return null;
    }

    const street = clean(location.street);

    const number =
        typeof location.number === "number"
            ? String(location.number)
            : clean(location.number);

    const fullAddress =
        location.visibility === "full" &&
        Boolean(street && number);

    if (!fullAddress && !neighborhood) {
        return null;
    }

    const parts = fullAddress
        ? [street, number, neighborhood, city, state]
        : [neighborhood, city, state];

    const label = parts.filter(Boolean).join(", ");

    return {
        label,
        query: `${label}, Brasil`,
        approximate: !fullAddress
    };

}

/* =========================================
   RENDERIZAÇÃO DO MAPA
========================================= */

export function renderPropertyLocation(container, location) {

    container.replaceChildren();
    container.hidden = true;

    const mapLocation = getPropertyMapLocation(location);

    if (!mapLocation) {
        return;
    }

    const apiKey = siteConfig.maps?.embedApiKey?.trim();

    container.innerHTML = `

        <h2>Localização</h2>

        <p class="property-map-address"></p>

        <p class="property-map-notice"></p>

        <div class="property-map-panel">

            <button type="button" class="property-map-button">

                <img src="assets/icons/map-pin.svg" alt="">

                Visualizar mapa

            </button>

        </div>

        <a
            class="property-map-link"
            target="_blank"
            rel="noopener noreferrer"
        >
            Abrir no Google Maps
        </a>

    `;

    container.querySelector(
        ".property-map-address"
    ).textContent = mapLocation.label;

    container.querySelector(
        ".property-map-notice"
    ).textContent = mapLocation.approximate
        ? "Localização aproximada do bairro."
        : "A posição indicada no mapa pode variar.";


    // Link externo para o Google Maps.

    const externalUrl = new URL(
        "https://www.google.com/maps/search/"
    );

    externalUrl.searchParams.set("api", "1");
    externalUrl.searchParams.set("query", mapLocation.query);

    container.querySelector(
        ".property-map-link"
    ).href = externalUrl.href;


    // Área destinada ao mapa incorporado.

    const panel = container.querySelector(
        ".property-map-panel"
    );


    // Sem chave configurada, mantém somente o link externo.

    if (!apiKey) {

        panel.remove();
        container.hidden = false;

        return;

    }

    const button = panel.querySelector(
        ".property-map-button"
    );


    // Carrega o mapa somente mediante solicitação.

    button.addEventListener("click", () => {

        const embedUrl = new URL(
            "https://www.google.com/maps/embed/v1/place"
        );

        embedUrl.searchParams.set("key", apiKey);
        embedUrl.searchParams.set("q", mapLocation.query);

        embedUrl.searchParams.set(
            "zoom",
            mapLocation.approximate ? "14" : "17"
        );

        embedUrl.searchParams.set("language", "pt-BR");

        const iframe = document.createElement("iframe");

        iframe.className = "property-map-frame";

        iframe.title = mapLocation.approximate
            ? "Mapa da região do imóvel"
            : "Mapa do endereço público do imóvel";

        iframe.referrerPolicy =
            "strict-origin-when-cross-origin";

        iframe.allowFullscreen = true;

        iframe.src = embedUrl.href;

        panel.replaceChildren(iframe);

        iframe.focus({ preventScroll: true });

    }, { once: true });

    container.hidden = false;

}