import { formatArea } from "./formatters.js";
import { createPropertyIcon } from "./propertyIcons.js";


// Definições das áreas do imóvel.
const areaDefinitions = [
    ["landArea", "land", "Área do terreno"],
    ["builtArea", "built", "Área construída"],
    ["privateArea", "private", "Área privativa"]
];


// Definições das características.
const characteristicDefinitions = [
    ["bedrooms", "bedrooms", "Quartos"],
    ["suites", "suites", "Suítes"],
    ["bathrooms", "bathrooms", "Banheiros"],
    ["halfBathrooms", "halfBathrooms", "Lavabos"],
    ["parkingSpaces", "parking", "Vagas"],
    ["rooms", "rooms", "Salas"]
];


// Seleciona e formata as informações do imóvel.
export function getPropertyDetailsFeatures(property) {

    const areas = property.areas ?? {};
    const characteristics = property.characteristics ?? {};

    const areaItems = areaDefinitions
        .map(([field, icon, label]) => ({

            icon,
            label,
            value: formatArea(areas[field])

        }))
        .filter(item => item.value !== null);


    const featureItems = characteristicDefinitions
        .map(([field, icon, label]) => ({

            icon,
            label,
            value: characteristics[field]

        }))
        .filter(item =>
            Number.isSafeInteger(item.value) &&
            item.value >= 0
        );


    // O andar possui uma apresentação específica.
    const floor = characteristics.floor;

    if (Number.isSafeInteger(floor)) {

        featureItems.push({

            icon: "floor",
            label: "Andar",

            value: floor === 0
                ? "Térreo"
                : `${floor}º`

        });

    }


    return {

        areas: areaItems,
        characteristics: featureItems

    };

}


// Cria um card de informação.
function createFeatureItem(item, isArea) {

    const card = document.createElement("div");

    card.className = "property-feature";

    if (isArea) {
        card.classList.add("property-feature--area");
    }

    const content = document.createElement("div");

    content.className = "property-feature-content";

    const value = document.createElement("strong");

    value.className = "property-feature-value";
    value.textContent = item.value;

    const label = document.createElement("span");

    label.className = "property-feature-label";
    label.textContent = item.label;

    content.append(value, label);

    card.append(
        createPropertyIcon(item.icon),
        content
    );

    return card;

}


// Cria um grupo de informações.
function createFeatureGroup(title, items, isArea) {

    const section = document.createElement("section");

    section.className = "property-details-metric-group";

    const heading = document.createElement("h2");

    heading.textContent = title;

    const grid = document.createElement("div");

    grid.className = "property-details-metrics";

    if (isArea) {
        grid.classList.add("property-details-metrics--areas");
    }

    items.forEach(item => {

        grid.append(
            createFeatureItem(item, isArea)
        );

    });

    section.append(heading, grid);

    return section;

}


// Renderiza os grupos de áreas e características.
export function renderPropertyDetailsFeatures(
    container,
    property
) {

    const information = getPropertyDetailsFeatures(property);

    container.replaceChildren();

    if (information.areas.length > 0) {

        container.append(
            createFeatureGroup(
                "Áreas do imóvel",
                information.areas,
                true
            )
        );

    }

    if (information.characteristics.length > 0) {

        container.append(
            createFeatureGroup(
                "Características",
                information.characteristics,
                false
            )
        );

    }

    container.hidden = container.childElementCount === 0;

}