import { formatArea } from "./formatters.js";
import { createPropertyIcon } from "./propertyIcons.js";


// Áreas aplicáveis a cada tipo de imóvel.
const areasByType = {

    casa: ["landArea", "builtArea"],

    apartamento: ["privateArea"],

    terreno: ["landArea"]

};


// Áreas aplicáveis aos subtipos comerciais.
const commercialAreas = {

    sala: ["privateArea"],

    loja: ["landArea", "builtArea", "privateArea"],

    galpao: ["landArea", "builtArea"],

    predio: ["landArea", "builtArea"],

    outros: ["landArea", "builtArea", "privateArea"]

};


// Define a apresentação de cada tipo de área.
const areaDefinitions = {

    landArea: {
        icon: "land",
        label: "Terreno"
    },

    builtArea: {
        icon: "built",
        label: "Construída"
    },

    privateArea: {
        icon: "private",
        label: "Área privativa"
    }

};


// Define as características residenciais.
const residentialFeatures = [

    ["bedrooms", "quarto", "quartos"],

    ["suites", "suíte", "suítes"],

    ["bathrooms", "banheiro", "banheiros"],

    ["parkingSpaces", "vaga", "vagas"]

];


// Define as características comerciais.
const commercialFeatures = [

    ["rooms", "sala", "salas"],

    ["bathrooms", "banheiro", "banheiros"],

    ["parkingSpaces", "vaga", "vagas"]

];


// Relaciona os campos do imóvel aos seus ícones.
const featureIcons = {

    bedrooms: "bedrooms",

    suites: "suites",

    bathrooms: "bathrooms",

    parkingSpaces: "parking",

    rooms: "rooms"

};


// Seleciona as informações que serão exibidas no card.
export function getPropertyCardFeatures(property) {

    const { type, subtype } = property;

    const areas = property.areas ?? {};

    const characteristics = property.characteristics ?? {};

    const areaFields = type === "comercial"
        ? commercialAreas[subtype] ?? []
        : areasByType[type] ?? [];

    const areaItems = [];

    areaFields.forEach(field => {

        const value = formatArea(areas[field]);

        if (!value) return;

        areaItems.push({

            ...areaDefinitions[field],

            value

        });

    });

    let featureDefinitions = [];

    if (type === "casa" || type === "apartamento") {

        featureDefinitions = residentialFeatures;

    } else if (type === "comercial") {

        featureDefinitions = commercialFeatures;

    }

    const featureItems = [];

    featureDefinitions.forEach(([field, singular, plural]) => {

        const value = characteristics[field];

        if (!Number.isSafeInteger(value) || value < 0) {

            return;

        }

        // Não ocupa espaço com a informação de zero suítes.
        if (field === "suites" && value === 0) {

            return;

        }

        const label = value === 1 ? singular : plural;

        featureItems.push({

            icon: featureIcons[field],

            text: `${value} ${label}`

        });

    });

    return {

        areas: areaItems,

        characteristics: featureItems

    };

}


// Renderiza as áreas e características do imóvel.
export function renderPropertyCardFeatures(card, property) {

    const information = getPropertyCardFeatures(property);

    const areasContainer = card.querySelector(
        ".property-areas"
    );

    const featuresContainer = card.querySelector(
        ".property-features"
    );

    areasContainer.replaceChildren();

    featuresContainer.replaceChildren();

    information.areas.forEach(area => {

        const item = document.createElement("div");

        item.className = "property-area";

        const content = document.createElement("div");

        content.className = "property-area-content";

        const value = document.createElement("span");

        value.className = "property-area-value";

        value.textContent = area.value;

        const label = document.createElement("span");

        label.className = "property-area-label";

        label.textContent = area.label;

        content.append(value, label);

        item.append(
            createPropertyIcon(area.icon),
            content
        );

        areasContainer.append(item);

    });

    information.characteristics.forEach(feature => {

        const item = document.createElement("span");

        item.className = "property-feature-item";

        const text = document.createElement("span");

        text.textContent = feature.text;

        item.append(
            createPropertyIcon(feature.icon),
            text
        );

        featuresContainer.append(item);

    });

    areasContainer.hidden = information.areas.length === 0;

    featuresContainer.hidden =
        information.characteristics.length === 0;

}