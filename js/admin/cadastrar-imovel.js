import { protectAdminPage } from "./authGuard.js";
import {
    applyCurrencyMask,
    applyCepMask
} from "../modules/masks.js";
import { getAddressByCep } from "../services/cep.js";
import { showToast } from "../components/toast.js";
import { showFormErrors, clearFormErrors } from "../components/formErrors.js";
import {
    getPropertyFeatures,
    condominiumFeatures
} from "../data/featureCatalog.js";

import {
    normalizeIdentification,
    normalizePurposes,
    normalizeCharacteristics,
    normalizeAreas,
    normalizeLocation,
    normalizeCosts,
    normalizeFeatures
} from "../modules/propertyForm.js";
import { validateDraft } from "../modules/propertyValidator.js";
import { createProperty } from "../services/properties.js";

// Formulário
const propertyForm = document.getElementById("property-form");
const saveButton = document.getElementById("save-button");
const formErrors = document.getElementById("form-errors");
const formErrorsList = document.getElementById("form-errors-list");

// Identificação do imóvel
const propertyType = document.getElementById("type");
const subtypeField = document.getElementById("subtype-field");
const propertyTitle = document.getElementById("title");

// Finalidades
const purposeSale = document.getElementById("purpose-sale");
const purposeRent = document.getElementById("purpose-rent");
const saleStatus = document.getElementById("sale-status");
const rentStatus = document.getElementById("rent-status");

// Seções de valores
const saleFields = document.getElementById("sale-fields");
const rentFields = document.getElementById("rent-fields");

// Campos monetários
const salePrice = document.getElementById("sale-price");
const rentPrice = document.getElementById("rent-price");

// Preços sob consulta
const salePriceOnRequest = document.getElementById("sale-price-on-request");
const rentPriceOnRequest = document.getElementById("rent-price-on-request");

const propertySubtype = document.getElementById("subtype");

const characteristicsSection = document.getElementById("characteristics-section");
const areasSection = document.getElementById("areas-section");

// Campos que aceitam somente números inteiros.
const integerFields = characteristicsSection.querySelectorAll(
    'input[type="number"]'
);

// Comodidades e diferenciais
const propertyFeaturesGroup = document.getElementById(
    "property-features-group"
);

const propertyFeaturesContainer = document.getElementById(
    "property-features"
);

const condominiumFeaturesContainer = document.getElementById(
    "condominium-features"
);

const customFeatureInput = document.getElementById(
    "custom-feature"
);

const addCustomFeatureButton = document.getElementById(
    "add-custom-feature"
);

const customFeatureList = document.getElementById(
    "custom-feature-list"
);

const condominiumFeaturesGroup = document.getElementById(
    "condominium-features-group"
);

// Armazena as comodidades selecionadas no formulário.
const selectedPropertyFeatures = new Set();
const selectedCondominiumFeatures = new Set();
const customFeatures = new Set();

// Descrição e destaque
const description = document.getElementById("description");

const descriptionCounter = document.getElementById(
    "description-counter"
);

const featured = document.getElementById("featured");

// Localização do imóvel
const zipCode = document.getElementById("zip-code");
const searchCepButton = document.getElementById("search-cep");

const state = document.getElementById("state");
const city = document.getElementById("city");
const neighborhood = document.getElementById("neighborhood");
const street = document.getElementById("street");

const number = document.getElementById("number");
const complement = document.getElementById("complement");
const locationVisibility = document.getElementById("location-visibility");

// Custos adicionais
const condominiumFee = document.getElementById("condominium-fee");
const iptuAmount = document.getElementById("iptu-amount");
const iptuFrequency = document.getElementById("iptu-frequency");

// Características aplicáveis a cada tipo de imóvel.
const characteristicsByType = {

    casa: [
        "bedrooms",
        "suites",
        "bathrooms",
        "half-bathrooms",
        "parking-spaces"
    ],

    apartamento: [
        "bedrooms",
        "suites",
        "bathrooms",
        "half-bathrooms",
        "parking-spaces",
        "floor"
    ],

    terreno: [],

    comercial: [
        "bathrooms",
        "half-bathrooms",
        "parking-spaces",
        "rooms"
    ]
};

const areasByType = {

    casa: ["land-area", "built-area"],

    apartamento: ["private-area"],

    terreno: ["land-area"],

    comercial: []

};

// Áreas aplicáveis aos subtipos comerciais.
const areasBySubtype = {

    sala: ["private-area"],

    loja: ["land-area", "built-area", "private-area"],

    galpao: ["land-area", "built-area"],

    predio: ["land-area", "built-area"],

    outros: ["land-area", "built-area", "private-area"]

};

// Subtipos comerciais que possuem o campo andar.
const subtypesWithFloor = ["sala", "loja", "outros"];

// Controla a visibilidade dos campos de uma seção.
function updateSectionFields(section, visibleFields) {

    const fields = section.querySelectorAll(".form-field");

    fields.forEach(field => {

        const input = field.querySelector("input");

        const isVisible = visibleFields.includes(input.id);

        field.hidden = !isVisible;
        input.disabled = !isVisible;

    });

    section.hidden = visibleFields.length === 0;
}

// Atualiza a visibilidade do subtipo comercial.
function updateTypeFields() {

    const isCommercial = propertyType.value === "comercial";

    subtypeField.hidden = !isCommercial;
}

// Atualiza as características e áreas conforme o imóvel.
function updatePropertyFields() {

    const type = propertyType.value;
    const subtype = propertySubtype.value;

    let characteristics = [
        ...(characteristicsByType[type] ?? [])
    ];

    let areas = areasByType[type] ?? [];

    if (type === "comercial") {

        if (!subtype) {

            characteristics = [];
            areas = [];

        } else {

            areas = areasBySubtype[subtype] ?? [];

            if (subtypesWithFloor.includes(subtype)) {

                characteristics.push("floor");

            }
        }
    }

    updateSectionFields(characteristicsSection, characteristics);
    updateSectionFields(areasSection, areas);
}

// Atualiza a visibilidade das seções de venda e aluguel.
function updatePurposeFields() {

    saleFields.hidden = !purposeSale.checked;
    rentFields.hidden = !purposeRent.checked;
}

// Controla a disponibilidade dos campos monetários.
function updatePriceFields() {

    salePrice.disabled = salePriceOnRequest.checked;
    rentPrice.disabled = rentPriceOnRequest.checked;
}

// Consulta o CEP e preenche os campos de endereço.
async function searchAddress() {

    searchCepButton.disabled = true;
    searchCepButton.textContent = "Consultando...";

    const requestedCep = zipCode.value;

    try {

        const address = await getAddressByCep(requestedCep);

        // Ignora a resposta se o CEP foi alterado durante a consulta.
        if (zipCode.value !== requestedCep) {
            return;
        }

        zipCode.value = address.zipCode;
        state.value = address.state;
        city.value = address.city;

        neighborhood.value = address.neighborhood ?? "";
        street.value = address.street ?? "";

        showToast("CEP encontrado.", "success");

    } catch (error) {

        if (error.name === "TimeoutError" ||
            error instanceof TypeError) {

            showToast(
                "Serviço de CEP indisponível. Preencha o endereço manualmente.",
                "warning"
            );

        } else {

            showToast(error.message, "warning");

        }

    } finally {

        searchCepButton.disabled = false;
        searchCepButton.textContent = "Consultar CEP";

    }
}

// Renderiza as opções de comodidades de um grupo.
function renderFeatureOptions(container, features, selectedFeatures) {

    container.replaceChildren();

    const sortedFeatures = [...features].sort(
        (a, b) => a.localeCompare(b, "pt-BR")
    );

    sortedFeatures.forEach(feature => {

        const label = document.createElement("label");
        label.className = "form-checkbox";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = feature;
        checkbox.checked = selectedFeatures.has(feature);

        const text = document.createElement("span");
        text.textContent = feature;

        checkbox.addEventListener("change", () => {

            if (checkbox.checked) {

                selectedFeatures.add(feature);

            } else {

                selectedFeatures.delete(feature);

            }

        });

        label.append(checkbox, text);

        container.appendChild(label);

    });
}

// Atualiza as comodidades conforme o tipo de imóvel.
function updatePropertyFeatures() {

    const features = getPropertyFeatures(propertyType.value);

    propertyFeaturesGroup.hidden = features.length === 0;

    condominiumFeaturesGroup.hidden = features.length === 0;

    renderFeatureOptions(
        propertyFeaturesContainer,
        features,
        selectedPropertyFeatures
    );
}

// Renderiza os diferenciais personalizados.
function renderCustomFeatures() {

    customFeatureList.replaceChildren();

    customFeatures.forEach(feature => {

        const item = document.createElement("div");
        item.className = "custom-feature-item";

        const text = document.createElement("span");
        text.textContent = feature;

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "custom-feature-remove";
        removeButton.textContent = "×";

        removeButton.setAttribute(
            "aria-label",
            `Remover diferencial: ${feature}`
        );

        removeButton.addEventListener("click", () => {

            customFeatures.delete(feature);

            renderCustomFeatures();

            customFeatureInput.focus();

        });

        item.append(text, removeButton);

        customFeatureList.appendChild(item);

    });
}

// Adiciona um diferencial personalizado.
function addCustomFeature() {

    const feature = customFeatureInput.value
        .trim()
        .replace(/\s+/g, " ");

    if (!feature) {

        showToast("Informe um diferencial.", "warning");

        customFeatureInput.focus();

        return;
    }

    if (feature.length > 100) {

        showToast(
            "O diferencial deve ter até 100 caracteres.",
            "warning"
        );

        return;
    }

    const alreadyExists = [...customFeatures].some(
        item =>
            item.toLocaleLowerCase("pt-BR") ===
            feature.toLocaleLowerCase("pt-BR")
    );

    if (alreadyExists) {

        showToast(
            "Esse diferencial já foi adicionado.",
            "warning"
        );

        customFeatureInput.focus();

        return;
    }

    customFeatures.add(feature);

    renderCustomFeatures();

    customFeatureInput.value = "";
    customFeatureInput.focus();
}

// Atualiza o contador de caracteres da descrição.
function updateDescriptionCounter() {

    const currentLength = description.value.length;

    const maxLength = description.maxLength;

    descriptionCounter.textContent =
        `${currentLength.toLocaleString("pt-BR")} / ` +
        `${maxLength.toLocaleString("pt-BR")} caracteres`;

}

// Coleta o valor de um campo aplicável ao imóvel.
function getApplicableValue(id) {

    const input = document.getElementById(id);

    return input.disabled ? "" : input.value;

}

// Coleta os dados preenchidos no formulário.
function collectPropertyData() {

    const identification = normalizeIdentification({

        title: propertyTitle.value,
        description: description.value,
        type: propertyType.value,
        subtype: propertySubtype.value,
        featured: featured.checked

    });

    const commercialData = normalizePurposes({

        sale: purposeSale.checked,
        rent: purposeRent.checked,

        salePrice: salePrice.value,
        rentPrice: rentPrice.value,

        salePriceOnRequest: salePriceOnRequest.checked,
        rentPriceOnRequest: rentPriceOnRequest.checked,

        saleStatus: saleStatus.value,
        rentStatus: rentStatus.value

    });

    const characteristics = normalizeCharacteristics({

        bedrooms: getApplicableValue("bedrooms"),

        suites: getApplicableValue("suites"),

        bathrooms: getApplicableValue("bathrooms"),

        halfBathrooms: getApplicableValue("half-bathrooms"),

        parkingSpaces: getApplicableValue("parking-spaces"),

        rooms: getApplicableValue("rooms"),

        floor: getApplicableValue("floor")

    });

    const areas = normalizeAreas({

        landArea: getApplicableValue("land-area"),

        builtArea: getApplicableValue("built-area"),

        privateArea: getApplicableValue("private-area")

    });

    const location = normalizeLocation({

        city: city.value,
        state: state.value,
        neighborhood: neighborhood.value,
        street: street.value,
        number: number.value,
        complement: complement.value,
        zipCode: zipCode.value,
        visibility: locationVisibility.value

    });

    const costs = normalizeCosts({

        condominiumFee: condominiumFee.value,
        iptuAmount: iptuAmount.value,
        iptuFrequency: iptuFrequency.value

    });

    const features = normalizeFeatures({

        type: identification.type,

        property: selectedPropertyFeatures,

        condominium: selectedCondominiumFeatures,

        custom: customFeatures

    });

    return {

        ...identification,
        ...commercialData,
        characteristics,
        areas,
        location,
        costs,
        features

    };

}

// Eventos
propertyType.addEventListener("change", updateTypeFields);

propertyType.addEventListener("change", updatePropertyFields);

propertySubtype.addEventListener("change", updatePropertyFields);

propertyType.addEventListener("change", updatePropertyFeatures);

purposeSale.addEventListener("change", updatePurposeFields);
purposeRent.addEventListener("change", updatePurposeFields);

salePriceOnRequest.addEventListener("change", updatePriceFields);
rentPriceOnRequest.addEventListener("change", updatePriceFields);

salePrice.addEventListener("input", () => {
    applyCurrencyMask(salePrice);
});

rentPrice.addEventListener("input", () => {
    applyCurrencyMask(rentPrice);
});

zipCode.addEventListener("input", () => {

    applyCepMask(zipCode);

});

searchCepButton.addEventListener("click", searchAddress);

condominiumFee.addEventListener("input", () => {
    applyCurrencyMask(condominiumFee);
});

iptuAmount.addEventListener("input", () => {
    applyCurrencyMask(iptuAmount);
});

// Impede a digitação de separadores decimais e notação científica.
integerFields.forEach(input => {

    input.addEventListener("keydown", event => {

        const invalidKeys = [".", ",", "e", "E", "+"];

        if (input.id !== "floor") {
            invalidKeys.push("-");
        }

        if (invalidKeys.includes(event.key)) {
            event.preventDefault();
        }

    });

});

addCustomFeatureButton.addEventListener(
    "click",
    addCustomFeature
);

customFeatureInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        event.preventDefault();

        addCustomFeature();

    }

});

description.addEventListener(
    "input",
    updateDescriptionCounter
);

// O navegador bloqueia o submit quando um campo viola uma restrição nativa.
propertyForm.addEventListener("invalid", () => {
    clearFormErrors(formErrors, formErrorsList);
}, true);

let isSaving = false;

propertyForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (isSaving || saveButton.disabled) return;

    const property = collectPropertyData();

    const errors = validateDraft(property);

    if (customFeatureInput.value.trim()) {
        errors.push("Adicione ou limpe o diferencial personalizado ainda não incluído.");
    }

    if (errors.length > 0) {

        showFormErrors(formErrors, formErrorsList, errors);

        console.warn("Erros de validação:", errors);

        showToast(
            "Corrija os dados informados antes de salvar.",
            "warning"
        );

        return;
    }

    clearFormErrors(formErrors, formErrorsList);

    isSaving = true;
    saveButton.disabled = true;
    saveButton.textContent = "Salvando...";
    propertyForm.inert = true;

    try {
        const propertyId = await createProperty(property);
        console.info("Rascunho criado:", propertyId);
    } catch (error) {
        console.error("Erro ao salvar imóvel:", error);
        showToast(
            error.code === "permission-denied"
                ? "Não foi possível salvar: acesso negado ou dados recusados pelo banco."
                : "Não foi possível confirmar o salvamento. Confira a listagem antes de tentar novamente.",
            "error"
        );
        isSaving = false;
        propertyForm.inert = false;
        saveButton.disabled = false;
        saveButton.textContent = "Salvar";
        return;
    }

    // Destino provisório até a implementação da página de fotografias.
    window.location.replace("./imoveis.html");

});

// Inicialização da página
protectAdminPage(() => {

    updateTypeFields();
    updatePurposeFields();
    updatePriceFields();
    updatePropertyFields();
    updatePropertyFeatures();
    renderFeatureOptions(
        condominiumFeaturesContainer,
        condominiumFeatures,
        selectedCondominiumFeatures
    );
    renderCustomFeatures();
    updateDescriptionCounter();
    saveButton.disabled = false;
});
