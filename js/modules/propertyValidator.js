import { getPropertyFeatures, condominiumFeatures } from "../data/featureCatalog.js";

// Verifica se um valor é nulo ou um inteiro não negativo.
export function isOptionalNonNegativeInteger(value) {

    return value === null ||
        (Number.isSafeInteger(value) && value >= 0);

}

// Verifica se um valor é nulo ou um número inteiro.
export function isOptionalInteger(value) {

    return value === null || Number.isSafeInteger(value);

}

// Verifica se um valor é nulo ou um número finito não negativo.
export function isOptionalNonNegativeNumber(value) {

    return value === null ||
        (Number.isFinite(value) && value >= 0);

}

// Verifica se um valor monetário opcional é válido.
export function isOptionalMoney(value) {

    if (value === null) {

        return true;

    }

    return Number.isFinite(value) &&
        value >= 0 &&
        Number.isSafeInteger(Math.round(value * 100)) &&
        Number(value.toFixed(2)) === value;

}

// Valida as características do imóvel.
function validateCharacteristics(characteristics, errors) {

    const integerFields = {
        bedrooms: "quartos",
        suites: "suítes",
        bathrooms: "banheiros",
        halfBathrooms: "lavabos",
        parkingSpaces: "vagas",
        rooms: "salas"
    };

    for (const [field, label] of Object.entries(integerFields)) {

        if (!isOptionalNonNegativeInteger(characteristics[field])) {

            errors.push(
                `A quantidade de ${label} deve ser um número inteiro não negativo.`
            );

        }

    }

    if (!isOptionalInteger(characteristics.floor)) {

        errors.push("O andar deve ser um número inteiro.");

    }

    // As suítes fazem parte da quantidade total de quartos.
    if (
        Number.isSafeInteger(characteristics.suites) &&
        characteristics.suites >= 0 &&
        Number.isSafeInteger(characteristics.bedrooms) &&
        characteristics.bedrooms >= 0 &&
        characteristics.suites > characteristics.bedrooms
    ) {

        errors.push(
            "A quantidade de suítes não pode exceder a de quartos."
        );

    }

    // Os banheiros das suítes fazem parte do total de banheiros.
    if (
        Number.isSafeInteger(characteristics.suites) &&
        characteristics.suites >= 0 &&
        Number.isSafeInteger(characteristics.bathrooms) &&
        characteristics.bathrooms >= 0 &&
        characteristics.suites > characteristics.bathrooms
    ) {

        errors.push(
            "A quantidade de suítes não pode exceder a de banheiros."
        );

    }

}

// Valida as áreas do imóvel.
function validateAreas(areas, errors) {

    const areaFields = {
        landArea: "A área do terreno",
        builtArea: "A área construída",
        privateArea: "A área privativa"
    };

    for (const [field, label] of Object.entries(areaFields)) {

        if (!isOptionalNonNegativeNumber(areas[field])) {

            errors.push(
                `${label} deve ser um número não negativo.`
            );

        }

    }

}

// Valida os custos do imóvel.
function validateCosts(costs, errors) {

    if (!isOptionalMoney(costs.condominiumFee)) {

        errors.push(
            "O valor do condomínio deve ser um número não negativo, com até duas casas decimais e precisão segura."
        );

    }

    if (!isOptionalMoney(costs.iptu.amount)) {

        errors.push(
            "O valor do IPTU deve ser um número não negativo, com até duas casas decimais e precisão segura."
        );

    }

    const validFrequencies = [null, "monthly", "annual"];

    if (!validFrequencies.includes(costs.iptu.frequency)) {

        errors.push("A periodicidade do IPTU é inválida.");

    } else if (
        Number.isFinite(costs.iptu.amount) &&
        costs.iptu.amount > 0 &&
        costs.iptu.frequency === null
    ) {

        errors.push("Informe a periodicidade do IPTU.");

    } else if (
        costs.iptu.amount === null &&
        costs.iptu.frequency !== null
    ) {

        errors.push(
            "Informe o valor do IPTU ou remova sua periodicidade."
        );

    }

}

// Valida os dados de identificação do imóvel.
function validateIdentification(property, errors) {

    const validTypes = [
        null,
        "casa",
        "apartamento",
        "terreno",
        "comercial"
    ];

    const validSubtypes = [
        null,
        "sala",
        "loja",
        "galpao",
        "predio",
        "outros"
    ];

    if (!validTypes.includes(property.type)) {

        errors.push("O tipo do imóvel é inválido.");

    }

    if (!validSubtypes.includes(property.subtype)) {

        errors.push("O subtipo do imóvel é inválido.");

    } else if (
        property.type !== "comercial" &&
        property.subtype !== null
    ) {

        errors.push(
            "Somente imóveis comerciais podem possuir subtipo."
        );

    }

    if (typeof property.description !== "string") {

        errors.push("A descrição do imóvel deve ser um texto.");

    } else if (property.description.length > 5000) {

        errors.push(
            "A descrição deve ter até 5.000 caracteres."
        );

    }

    if (typeof property.featured !== "boolean") {

        errors.push("O campo de destaque é inválido.");

    }

}

// Valida as finalidades do imóvel.
function validatePurposes(property, errors) {

    const validPurposes = ["venda", "aluguel"];

    if (!Array.isArray(property.purposes)) {

        errors.push("As finalidades do imóvel são inválidas.");

        return;

    }

    for (const purpose of property.purposes) {

        if (!validPurposes.includes(purpose)) {

            errors.push("A finalidade do imóvel é inválida.");

        }

    }

    if (
        new Set(property.purposes).size !==
        property.purposes.length
    ) {

        errors.push(
            "O imóvel não pode possuir finalidades duplicadas."
        );

    }

}

// Verifica mapas de dados (não aceita arrays nem null).
function isRecord(value) {
    return value !== null && typeof value === "object" &&
        (Object.getPrototypeOf(value) === Object.prototype ||
         Object.getPrototypeOf(value) === null);
}

// Reaproveita a mesma regra comercial para venda e aluguel.
function validateOffer(property, purpose, prefix, label, statuses, errors) {
    const price = property[`${prefix}Price`];
    const onRequest = property[`${prefix}PriceOnRequest`];
    const status = property[`${prefix}Status`];
    const selected = property.purposes.includes(purpose);

    if (!isOptionalMoney(price) || price === 0) {
        errors.push(`O preço de ${label} deve ser positivo, com até duas casas decimais e precisão segura, ou nulo.`);
    }
    if (typeof onRequest !== "boolean") {
        errors.push(`O indicador de preço sob consulta de ${label} é inválido.`);
    }
    if (selected) {
        if (!statuses.includes(status)) {
            errors.push(`A situação de ${label} é inválida.`);
        }
        if (onRequest === true && price !== null) {
            errors.push(`O preço de ${label} deve ser nulo quando estiver sob consulta.`);
        }
    } else if (price !== null || onRequest !== false || status !== null) {
        errors.push(`Os dados de ${label} devem estar vazios quando essa finalidade não estiver selecionada.`);
    }
}

function validateOffers(property, errors) {
    if (!Array.isArray(property.purposes)) return;
    validateOffer(property, "venda", "sale", "venda", ["available", "reserved", "sold"], errors);
    validateOffer(property, "aluguel", "rent", "aluguel", ["available", "reserved", "rented"], errors);
}

// Campos permitidos por tipo e subtipo, conforme a modelagem do formulário.
function validateApplicability(property, errors) {
    const { type, subtype, characteristics, areas } = property;
    const residential = ["bedrooms", "suites", "bathrooms", "halfBathrooms", "parkingSpaces"];
    const commercial = ["bathrooms", "halfBathrooms", "parkingSpaces", "rooms"];
    const characteristicsByType = {
        casa: residential,
        apartamento: [...residential, "floor"],
        terreno: [],
        comercial: []
    };
    const areasByType = {
        casa: ["landArea", "builtArea"],
        apartamento: ["privateArea"],
        terreno: ["landArea"],
        comercial: []
    };
    const areasBySubtype = {
        sala: ["privateArea"],
        loja: ["landArea", "builtArea", "privateArea"],
        galpao: ["landArea", "builtArea"],
        predio: ["landArea", "builtArea"],
        outros: ["landArea", "builtArea", "privateArea"]
    };
    let allowedCharacteristics = typeof type === "string" && Object.hasOwn(characteristicsByType, type) ? characteristicsByType[type] : [];
    let allowedAreas = typeof type === "string" && Object.hasOwn(areasByType, type) ? areasByType[type] : [];
    if (type === "comercial" && typeof subtype === "string" && Object.hasOwn(areasBySubtype, subtype)) {
        allowedCharacteristics = [...commercial];
        allowedAreas = areasBySubtype[subtype];
        if (["sala", "loja", "outros"].includes(subtype)) allowedCharacteristics.push("floor");
    }
    const labels = {
        bedrooms: "quartos", suites: "suítes", bathrooms: "banheiros",
        halfBathrooms: "lavabos", parkingSpaces: "vagas", rooms: "salas", floor: "andar",
        landArea: "área do terreno", builtArea: "área construída", privateArea: "área privativa"
    };
    for (const [fields, allowed] of [[characteristics, allowedCharacteristics], [areas, allowedAreas]]) {
        if (!isRecord(fields)) continue;
        for (const field of Object.keys(labels)) {
            if (Object.hasOwn(fields, field) && fields[field] !== null && !allowed.includes(field)) {
                errors.push(`O campo ${labels[field]} não se aplica ao tipo ou subtipo do imóvel.`);
            }
        }
    }
}

// Valida endereço privado sem exigir seu preenchimento no rascunho.
function validateLocation(location, errors) {
    const fields = {
        city: ["cidade", 100], neighborhood: ["bairro", 100],
        street: ["logradouro", 150], number: ["número", 20], complement: ["complemento", 100]
    };
    for (const [field, [label, max]] of Object.entries(fields)) {
        const value = location[field];
        if (value !== null && (typeof value !== "string" || !value.trim() || value.length > max)) {
            errors.push(`O campo ${label} deve ser nulo ou um texto não vazio com até ${max} caracteres.`);
        }
    }
    const states = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
    if (location.state !== null && !states.includes(location.state)) {
        errors.push("A UF do imóvel é inválida.");
    }
    if (location.zipCode !== null && (typeof location.zipCode !== "string" || (location.zipCode.length !== 9 || !/^\d{5}-\d{3}$/.test(location.zipCode)))) {
        errors.push("O CEP deve estar no formato 00000-000.");
    }
    if (!["full", "neighborhood", "hidden"].includes(location.visibility)) {
        errors.push("A visibilidade do endereço é inválida.");
    }
}

// Valida listas de comodidades e diferenciais.
function validateFeatures(property, errors) {
    const { features, type } = property;
    const groups = {
        property: getPropertyFeatures(typeof type === "string" ? type : null),
        condominium: ["casa", "apartamento", "terreno", "comercial"].includes(type) ? condominiumFeatures : [],
        custom: null
    };
    const labels = { property: "comodidades do imóvel", condominium: "comodidades do condomínio", custom: "diferenciais personalizados" };
    for (const [group, allowed] of Object.entries(groups)) {
        const values = features[group];
        const label = labels[group];
        if (!Array.isArray(values)) {
            errors.push(`A lista de ${label} é inválida.`);
            continue;
        }
        const seen = new Set();
        for (const value of values) {
            if (typeof value !== "string" || !value.trim() || value.length > 100 || (allowed && !allowed.includes(value))) {
                errors.push(`Existe um item inválido em ${label}.`);
                continue;
            }
            const key = value.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
            if (seen.has(key)) errors.push(`Existem itens duplicados em ${label}.`);
            seen.add(key);
        }
    }
}

// Valida os dados necessários para salvar um rascunho.
export function validateDraft(property) {

    const errors = [];

    if (!isRecord(property)) return ["Os dados do imóvel são inválidos."];

    if (typeof property.title !== "string" || !property.title.trim()) {

        errors.push("Informe o título do imóvel.");

    } else if (property.title.length > 150) {

        errors.push("O título deve ter até 150 caracteres.");

    }

    validateIdentification(property, errors);

    validatePurposes(property, errors);
    validateOffers(property, errors);

    if (isRecord(property.characteristics)) {
        validateCharacteristics(property.characteristics, errors);
    } else {
        errors.push("As características do imóvel são inválidas.");
    }

    if (isRecord(property.areas)) {
        validateAreas(property.areas, errors);
    } else {
        errors.push("As áreas do imóvel são inválidas.");
    }
    validateApplicability(property, errors);

    if (isRecord(property.costs) && isRecord(property.costs.iptu)) {
        validateCosts(property.costs, errors);
    } else {
        errors.push("Os custos do imóvel são inválidos.");
    }

    if (isRecord(property.location)) {
        validateLocation(property.location, errors);
    } else {
        errors.push("A localização do imóvel é inválida.");
    }

    if (isRecord(property.features)) {
        validateFeatures(property, errors);
    } else {
        errors.push("As comodidades e diferenciais do imóvel são inválidos.");
    }
    return errors;
}

// Valida os metadados da galeria, sem acessar o Storage.
function validatePublicationPhotos(photos, errors) {
    if (!isRecord(photos) || !Array.isArray(photos.images) || !photos.images.length) {
        errors.push("Adicione pelo menos uma fotografia do imóvel.");
        return;
    }
    const paths = new Set();
    for (const image of photos.images) {
        if (!isRecord(image) || typeof image.name !== "string" ||
            !image.name.trim() || typeof image.path !== "string" ||
            !/^properties\/[^/\s]+\/photos\/[^/\s]+\.webp$/.test(image.path) ||
            image.path.endsWith("\n")) {
            errors.push("Existe uma fotografia inválida na galeria.");
            continue;
        }
        if (paths.has(image.path)) errors.push("Existem fotografias duplicadas na galeria.");
        paths.add(image.path);
    }
    if (typeof photos.coverImage !== "string" || !paths.has(photos.coverImage)) {
        errors.push("Selecione uma fotografia de capa válida.");
    }
}

// Reaproveita as regras do rascunho e exige os dados para publicação.
export function validatePublication(property) {
    const errors = validateDraft(property);
    if (errors.length) return errors;

    if (property.type === null) errors.push("Informe o tipo do imóvel.");
    if (property.type === "comercial" && property.subtype === null) {
        errors.push("Informe o subtipo comercial do imóvel.");
    }
    if (!property.description.trim()) errors.push("Informe a descrição do imóvel.");
    if (property.location.city === null) errors.push("Informe a cidade do imóvel.");
    if (property.location.state === null) errors.push("Informe a UF do imóvel.");

    if (!property.purposes.length) {
        errors.push("Selecione pelo menos uma finalidade do imóvel.");
    } else {
        for (const [purpose, prefix] of [["venda", "sale"], ["aluguel", "rent"]]) {
            if (property.purposes.includes(purpose) && property[`${prefix}Price`] === null &&
                !property[`${prefix}PriceOnRequest`]) {
                errors.push(`Informe o preço de ${purpose} ou marque sob consulta.`);
            }
        }
        if (property.saleStatus === "sold") {
            errors.push("Um imóvel vendido não pode ser publicado.");
        } else if (![property.saleStatus, property.rentStatus].some(status =>
            ["available", "reserved"].includes(status))) {
            errors.push("O imóvel deve possuir uma finalidade disponível ou reservada.");
        }
    }
    if (property.status === "archived") errors.push("Restaure o imóvel arquivado antes de publicar.");
    validatePublicationPhotos(property.photos, errors);
    return errors;
}
