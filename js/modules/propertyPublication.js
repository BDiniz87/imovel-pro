import {
    formatArea,
    formatCurrencyCompact
} from "./formatters.js";

// Limite utilizado também no gerador do Chiquinho.
export const MAX_CAPTION_LENGTH = 2200;

const typeLabels = {
    casa: "Casa",
    apartamento: "Apartamento",
    terreno: "Terreno",
    comercial: "Imóvel comercial"
};

const subtypeLabels = {
    sala: "Sala comercial",
    loja: "Loja",
    galpao: "Galpão",
    predio: "Prédio comercial",
    outros: "Imóvel comercial"
};

function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
}

// Mesmo para endereço completo, a legenda automática usa somente
// bairro, cidade e UF. A localização oculta não gera texto nem hashtags.
function getPublicLocation(location) {
    if (!["full", "neighborhood"].includes(location?.visibility)) {
        return [];
    }

    return [
        location.neighborhood,
        location.city,
        location.state
    ].map(cleanText).filter(Boolean);
}

function getPropertyTypeLabel(property) {
    return property.type === "comercial"
        ? subtypeLabels[property.subtype] || typeLabels.comercial
        : typeLabels[property.type] || "Imóvel";
}

// Identificação do imóvel na seleção administrativa.
export function getPublicationPropertyLabel(property) {
    const title = cleanText(property.title) || "Imóvel sem título";
    const location = getPublicLocation(property.location).join(", ");

    return location ? title + " — " + location : title;
}

function normalizeHashtag(value) {
    return cleanText(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]/g, "");
}

function generateHashtags(property, siteName) {
    const purposes = property.purposes ?? [];
    const type = normalizeHashtag(getPropertyTypeLabel(property));
    const location = property.location;
    const city = getPublicLocation(location).length
        ? normalizeHashtag(location.city)
        : "";
    const brand = normalizeHashtag(siteName);

    const tags = [
        purposes.includes("venda") ? "#" + type + "AVenda" : "",
        purposes.includes("aluguel") ? "#" + type + "ParaAlugar" : "",
        city ? "#Imoveis" + city : "",
        brand ? "#" + brand : "",
        "#Imoveis"
    ];

    return [...new Set(tags.filter(Boolean))].slice(0, 5).join(" ");
}

// Adiciona uma linha apenas quando a área foi cadastrada.
function appendArea(lines, label, value) {
    const formatted = formatArea(value);

    if (formatted) {
        lines.push("📐 " + label + ": " + formatted);
    }
}

// Mantém zeros cadastrados; informações ausentes não são inventadas.
function appendCharacteristic(lines, label, value) {
    if (Number.isInteger(value) && value >= 0) {
        lines.push("• " + label + ": " + value);
    }
}

function getPriceText(price, onRequest) {
    if (onRequest === true) return "Sob consulta";

    return Number.isFinite(price) && price >= 0
        ? formatCurrencyCompact(price)
        : "";
}

function appendPrice(lines, label, price, onRequest, status, isRent = false) {
    const formatted = getPriceText(price, onRequest);
    if (!formatted) return;

    const monthly = isRent && onRequest !== true ? " / mês" : "";
    const reserved = status === "reserved" ? " (Reservado)" : "";

    lines.push("💰 " + label + ": " + formatted + monthly + reserved);
}

function appendFeatures(lines, title, items, seen) {
    if (!Array.isArray(items)) return;

    const uniqueItems = items.map(cleanText).filter(item => {
        const key = item.toLocaleLowerCase("pt-BR");
        if (!item || seen.has(key)) return false;

        seen.add(key);
        return true;
    });

    if (uniqueItems.length) {
        lines.push("", title);
        uniqueItems.forEach(item => lines.push("✔️ " + item));
    }
}

// Recebe exclusivamente um documento da coleção publicProperties.
// O texto é editável: nenhuma descrição longa é cortada silenciosamente.
export function generateInstagramCaption(property, siteName = "") {
    if (!property) throw new Error("Selecione um imóvel.");

    const title = cleanText(property.title) || getPropertyTypeLabel(property);
    const purposes = property.purposes ?? [];
    const purposeLabels = purposes
        .filter(purpose => ["venda", "aluguel"].includes(purpose))
        .map(purpose => purpose === "venda" ? "Venda" : "Aluguel");

    const lines = ["🏠 " + title];

    const type = getPropertyTypeLabel(property);
    if (purposeLabels.length) {
        lines.push(type + " • " + purposeLabels.join(" e "));
    }

    const location = getPublicLocation(property.location);
    if (location.length) lines.push("📍 " + location.join(", "));

    lines.push("");

    if (purposes.includes("venda")) {
        appendPrice(lines, "Venda", property.salePrice,
            property.salePriceOnRequest, property.saleStatus);
    }

    if (purposes.includes("aluguel")) {
        appendPrice(lines, "Aluguel", property.rentPrice,
            property.rentPriceOnRequest, property.rentStatus, true);
    }

    const costs = property.costs ?? {};
    if (Number.isFinite(costs.condominiumFee) && costs.condominiumFee >= 0) {
        lines.push("Condomínio: " + formatCurrencyCompact(costs.condominiumFee) + " / mês");
    }

    if (Number.isFinite(costs.iptu?.amount) && costs.iptu.amount >= 0) {
        const frequency = costs.iptu.frequency;
        const suffix = frequency === "monthly" ? " / mês"
            : frequency === "annual" ? " / ano" : "";

        lines.push("IPTU: " + formatCurrencyCompact(costs.iptu.amount) + suffix);
    }

    const areas = property.areas ?? {};
    const characteristics = property.characteristics ?? {};
    const details = [];

    appendArea(details, "Terreno", areas.landArea);
    appendArea(details, "Área construída", areas.builtArea);
    appendArea(details, "Área privativa", areas.privateArea);

    appendCharacteristic(details, "Dormitórios", characteristics.bedrooms);
    appendCharacteristic(details, "Suítes", characteristics.suites);
    appendCharacteristic(details, "Banheiros", characteristics.bathrooms);
    appendCharacteristic(details, "Lavabos", characteristics.halfBathrooms);
    appendCharacteristic(details, "Vagas", characteristics.parkingSpaces);
    appendCharacteristic(details, "Salas", characteristics.rooms);

    if (Number.isInteger(characteristics.floor)) {
        details.push("• Andar: " + (
            characteristics.floor === 0 ? "Térreo" : characteristics.floor
        ));
    }

    if (details.length) lines.push("", ...details);

    const description = cleanText(property.description);
    if (description) lines.push("", "📝 SOBRE O IMÓVEL", description);

    const features = property.features ?? {};
    const seen = new Set();
    appendFeatures(lines, "✨ COMODIDADES", features.property, seen);
    appendFeatures(lines, "🏢 CONDOMÍNIO", features.condominium, seen);
    appendFeatures(lines, "⭐ DIFERENCIAIS", features.custom, seen);

    lines.push(
        "",
        "📲 Gostou? Confira mais fotos e informações no site (link na bio) ou fale pelo WhatsApp!",
        "",
        generateHashtags(property, siteName)
    );

    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function countCaptionCharacters(text) {
    // Unidades UTF-16: mantém o contador conservador do projeto anterior.
    return String(text ?? "").length;
}

export function isCaptionWithinLimit(text) {
    return countCaptionCharacters(text) <= MAX_CAPTION_LENGTH;
}

// Gera sempre o link do site público configurado, nunca o localhost.
export function generateInstagramStoryLink(propertyId, publicBaseUrl) {
    if (typeof propertyId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,150}$/.test(propertyId)) {
        throw new Error("Selecione um imóvel válido.");
    }

    const base = new URL(publicBaseUrl);

    if (base.protocol !== "https:" ||
        ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) {
        throw new Error("Configure a URL pública HTTPS do site.");
    }

    base.search = "";
    base.hash = "";
    if (!base.pathname.endsWith("/")) base.pathname += "/";

    const url = new URL("imovel.html", base);
    url.searchParams.set("id", propertyId);
    url.searchParams.set("utm_source", "instagram");
    url.searchParams.set("utm_medium", "story");

    return url.href;
}
