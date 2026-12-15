import { getPropertyFeatures } from "../data/featureCatalog.js";

// Normaliza um campo de texto opcional.
export function normalizeText(value) {

    const text = value.trim();

    return text === "" ? null : text;

}

// Converte um campo numérico opcional.
export function parseNumber(value) {

    const text = normalizeText(value);

    return text === null ? null : Number(text);

}

// Converte um valor monetário brasileiro em número.
export function parseCurrency(value) {

    const text = value
        .replaceAll(".", "")
        .replace(",", ".");

    return parseNumber(text);

}

// Normaliza os dados de identificação do imóvel.
export function normalizeIdentification(data) {

    return {

        title: data.title.trim(),

        description: data.description.trim(),

        type: normalizeText(data.type),

        subtype: data.type === "comercial"
            ? normalizeText(data.subtype)
            : null,

        featured: data.featured

    };

}

// Normaliza as finalidades e os valores do imóvel.
export function normalizePurposes(data) {

    const purposes = [];

    if (data.sale) {
        purposes.push("venda");
    }

    if (data.rent) {
        purposes.push("aluguel");
    }

    return {

        purposes: purposes,

        salePrice: data.sale && !data.salePriceOnRequest
            ? parseCurrency(data.salePrice)
            : null,

        rentPrice: data.rent && !data.rentPriceOnRequest
            ? parseCurrency(data.rentPrice)
            : null,

        salePriceOnRequest: data.sale && data.salePriceOnRequest,

        rentPriceOnRequest: data.rent && data.rentPriceOnRequest,

        saleStatus: data.sale
            ? normalizeText(data.saleStatus)
            : null,

        rentStatus: data.rent
            ? normalizeText(data.rentStatus)
            : null

    };

}

// Normaliza as características do imóvel.
export function normalizeCharacteristics(data) {

    return {

        bedrooms: parseNumber(data.bedrooms),

        suites: parseNumber(data.suites),

        bathrooms: parseNumber(data.bathrooms),

        halfBathrooms: parseNumber(data.halfBathrooms),

        parkingSpaces: parseNumber(data.parkingSpaces),

        rooms: parseNumber(data.rooms),

        floor: parseNumber(data.floor)

    };

}

// Normaliza as áreas do imóvel.
export function normalizeAreas(data) {

    return {

        landArea: parseNumber(data.landArea),

        builtArea: parseNumber(data.builtArea),

        privateArea: parseNumber(data.privateArea)

    };

}

// Normaliza a localização do imóvel.
export function normalizeLocation(data) {

    return {

        city: normalizeText(data.city),

        state: normalizeText(data.state),

        neighborhood: normalizeText(data.neighborhood),

        street: normalizeText(data.street),

        number: normalizeText(data.number),

        complement: normalizeText(data.complement),

        zipCode: normalizeText(data.zipCode),

        visibility: data.visibility

    };

}

// Normaliza os custos adicionais do imóvel.
export function normalizeCosts(data) {

    const iptuAmount = parseCurrency(data.iptuAmount);

    return {

        condominiumFee: parseCurrency(data.condominiumFee),

        iptu: {

            amount: iptuAmount,

            frequency: iptuAmount === null
                ? null
                : normalizeText(data.iptuFrequency)

        }

    };

}

// Normaliza as comodidades e diferenciais do imóvel.
export function normalizeFeatures(data) {

    const allowedFeatures = getPropertyFeatures(data.type);

    return {

        property: [...data.property].filter(
            feature => allowedFeatures.includes(feature)
        ),

        condominium: data.type
            ? [...data.condominium]
            : [],

        custom: [...data.custom]

    };

}