import test from "node:test";
import assert from "node:assert/strict";

import {
    validateDraft,
    validatePublication,
    isOptionalNonNegativeInteger,
    isOptionalInteger,
    isOptionalNonNegativeNumber,
    isOptionalMoney
} from "../js/modules/propertyValidator.js";

// Validação do título.
test("Aceita um título válido", () => {

    const property = createProperty({
        title: "Casa com piscina"
    });

    const errors = validateDraft(property);

    assert.deepEqual(errors, []);

});

test("Rejeita um título vazio", () => {

    const property = createProperty({
        title: ""
    });

    const errors = validateDraft(property);

    assert.deepEqual(errors, [
        "Informe o título do imóvel."
    ]);

});

test("Rejeita um título contendo somente espaços", () => {

    const property = createProperty({
        title: "   "
    });

    const errors = validateDraft(property);

    assert.deepEqual(errors, [
        "Informe o título do imóvel."
    ]);

});

test("Rejeita um título nulo", () => {

    const property = createProperty({
        title: null
    });

    const errors = validateDraft(property);

    assert.deepEqual(errors, [
        "Informe o título do imóvel."
    ]);

});

test("Aceita um título com 150 caracteres", () => {

    const property = createProperty({
        title: "A".repeat(150)
    });

    const errors = validateDraft(property);

    assert.deepEqual(errors, []);

});

test("Rejeita um título com 151 caracteres", () => {

    const property = createProperty({
        title: "A".repeat(151)
    });

    const errors = validateDraft(property);

    assert.deepEqual(errors, [
        "O título deve ter até 150 caracteres."
    ]);

});

// Validação de números inteiros opcionais.

test("Aceita inteiros não negativos e null", () => {

    const validValues = [null, 0, 1, 3, 100];

    for (const value of validValues) {

        assert.equal(
            isOptionalNonNegativeInteger(value),
            true
        );

    }

});

test("Rejeita valores inteiros inválidos", () => {

    const invalidValues = [
        -1,
        -10,
        2.5,
        "3",
        "",
        NaN,
        Infinity,
        undefined,
        true
    ];

    for (const value of invalidValues) {

        assert.equal(
            isOptionalNonNegativeInteger(value),
            false
        );

    }

});

// Validação de números inteiros, incluindo negativos.

test("Aceita inteiros positivos, negativos, zero e null", () => {

    const validValues = [null, -10, -1, 0, 1, 10];

    for (const value of validValues) {

        assert.equal(isOptionalInteger(value), true);

    }

});

test("Rejeita valores que não são inteiros ou null", () => {

    const invalidValues = [
        2.5,
        -2.5,
        "3",
        "",
        NaN,
        Infinity,
        -Infinity,
        undefined,
        true
    ];

    for (const value of invalidValues) {

        assert.equal(isOptionalInteger(value), false);

    }

});

// Validação de números finitos não negativos.

test("Aceita números não negativos, decimais e null", () => {

    const validValues = [
        null,
        0,
        1,
        0.01,
        150.75,
        750000
    ];

    for (const value of validValues) {

        assert.equal(
            isOptionalNonNegativeNumber(value),
            true
        );

    }

});

test("Rejeita números não negativos inválidos", () => {

    const invalidValues = [
        -1,
        -0.01,
        "150.75",
        "",
        NaN,
        Infinity,
        -Infinity,
        undefined,
        true
    ];

    for (const value of invalidValues) {

        assert.equal(
            isOptionalNonNegativeNumber(value),
            false
        );

    }

});

// Cria um conjunto de características para os testes.
function createCharacteristics(overrides = {}) {

    return {
        bedrooms: null,
        suites: null,
        bathrooms: null,
        halfBathrooms: null,
        parkingSpaces: null,
        rooms: null,
        floor: null,
        ...overrides
    };

}

test("Aceita características não preenchidas", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        characteristics: createCharacteristics()
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita características válidas", () => {

    const property = createProperty({
        title: "Apartamento",
        type: "apartamento",
        characteristics: createCharacteristics({
            bedrooms: 3,
            suites: 1,
            bathrooms: 2,
            halfBathrooms: 0,
            parkingSpaces: 2,
            floor: -1
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita quantidade negativa de quartos", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        characteristics: createCharacteristics({
            bedrooms: -1
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A quantidade de quartos deve ser um número inteiro não negativo."
    ]);

});

test("Rejeita quantidade decimal de vagas", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        characteristics: createCharacteristics({
            parkingSpaces: 1.5
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A quantidade de vagas deve ser um número inteiro não negativo."
    ]);

});

test("Rejeita andar decimal", () => {

    const property = createProperty({
        title: "Apartamento",
        type: "apartamento",
        characteristics: createCharacteristics({
            floor: 2.5
        })
    });

    assert.deepEqual(validateDraft(property), [
        "O andar deve ser um número inteiro."
    ]);

});

test("Rejeita quantidade de suítes superior à de quartos", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        characteristics: createCharacteristics({
            bedrooms: 2,
            suites: 3
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A quantidade de suítes não pode exceder a de quartos."
    ]);

});

test("Rejeita quantidade de suítes superior à de banheiros", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        characteristics: createCharacteristics({
            suites: 3,
            bathrooms: 2
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A quantidade de suítes não pode exceder a de banheiros."
    ]);

});

test("Aceita suítes com quartos e banheiros ainda não informados", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        characteristics: createCharacteristics({
            suites: 2
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

// Cria um conjunto de áreas para os testes.
function createAreas(overrides = {}) {

    return {
        landArea: null,
        builtArea: null,
        privateArea: null,
        ...overrides
    };

}

// Cria um conjunto de custos para os testes.
function createCosts(overrides = {}) {

    return {
        condominiumFee: null,
        ...overrides,
        iptu: {
            amount: null,
            frequency: null,
            ...overrides.iptu
        }
    };

}

test("Aceita áreas não preenchidas", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        areas: createAreas()
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita área decimal", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        areas: createAreas({
            builtArea: 180.75
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita áreas com valor zero", () => {

    const property = createProperty({
        title: "Loja",
        type: "comercial",
        subtype: "loja",
        areas: createAreas({
            landArea: 0,
            builtArea: 0,
            privateArea: 0
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita área negativa", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        areas: createAreas({
            landArea: -300
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A área do terreno deve ser um número não negativo."
    ]);

});

test("Rejeita área construída inválida", () => {

    const property = createProperty({
        title: "Casa",
        type: "casa",
        areas: createAreas({
            builtArea: NaN
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A área construída deve ser um número não negativo."
    ]);

});

test("Rejeita área privativa informada como string", () => {

    const property = createProperty({
        title: "Apartamento",
        type: "apartamento",
        areas: createAreas({
            privateArea: "85.50"
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A área privativa deve ser um número não negativo."
    ]);

});

test("Aceita área construída superior à área do terreno", () => {

    const property = createProperty({
        title: "Sobrado",
        type: "casa",
        areas: createAreas({
            landArea: 200,
            builtArea: 300
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

// Validação dos custos.

test("Aceita custos não preenchidos", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts()
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita condomínio com valor decimal", () => {

    const property = createProperty({
        title: "Apartamento",
        costs: createCosts({
            condominiumFee: 450.75
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita condomínio com valor zero", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            condominiumFee: 0
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita condomínio com valor negativo", () => {

    const property = createProperty({
        title: "Apartamento",
        costs: createCosts({
            condominiumFee: -450
        })
    });

    assert.deepEqual(validateDraft(property), [
        "O valor do condomínio deve ser um número não negativo, com até duas casas decimais e precisão segura."
    ]);

});

test("Rejeita condomínio com valor infinito", () => {

    const property = createProperty({
        title: "Apartamento",
        costs: createCosts({
            condominiumFee: Infinity
        })
    });

    assert.deepEqual(validateDraft(property), [
        "O valor do condomínio deve ser um número não negativo, com até duas casas decimais e precisão segura."
    ]);

});

// Validação do IPTU.

test("Aceita IPTU mensal", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                amount: 150.50,
                frequency: "monthly"
            }
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita IPTU anual", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                amount: 1800,
                frequency: "annual"
            }
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita IPTU zero sem periodicidade", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                amount: 0
            }
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita IPTU zero com periodicidade", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                amount: 0,
                frequency: "annual"
            }
        })
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita IPTU com valor negativo", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                amount: -150,
                frequency: "monthly"
            }
        })
    });

    assert.deepEqual(validateDraft(property), [
        "O valor do IPTU deve ser um número não negativo, com até duas casas decimais e precisão segura."
    ]);

});

test("Rejeita IPTU positivo sem periodicidade", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                amount: 1800
            }
        })
    });

    assert.deepEqual(validateDraft(property), [
        "Informe a periodicidade do IPTU."
    ]);

});

test("Rejeita periodicidade do IPTU sem valor", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                frequency: "annual"
            }
        })
    });

    assert.deepEqual(validateDraft(property), [
        "Informe o valor do IPTU ou remova sua periodicidade."
    ]);

});

test("Rejeita periodicidade inválida do IPTU", () => {

    const property = createProperty({
        title: "Casa",
        costs: createCosts({
            iptu: {
                amount: 150,
                frequency: "weekly"
            }
        })
    });

    assert.deepEqual(validateDraft(property), [
        "A periodicidade do IPTU é inválida."
    ]);

});

// Validação de múltiplos erros.

test("Identifica erros em diferentes seções do imóvel", () => {

    const property = createProperty({
        title: "",
        type: "casa",
        characteristics: createCharacteristics({
            bedrooms: -1
        }),
        areas: createAreas({
            landArea: -200
        }),
        costs: createCosts({
            condominiumFee: -450,
            iptu: {
                amount: 1800
            }
        })
    });

    assert.deepEqual(validateDraft(property), [
        "Informe o título do imóvel.",
        "A quantidade de quartos deve ser um número inteiro não negativo.",
        "A área do terreno deve ser um número não negativo.",
        "O valor do condomínio deve ser um número não negativo, com até duas casas decimais e precisão segura.",
        "Informe a periodicidade do IPTU."
    ]);

});

// Cria um imóvel com os valores padrão de um rascunho.
function createProperty(overrides = {}) {

    return {
        title: "Imóvel de teste",
        description: "",
        type: null,
        subtype: null,
        featured: false,

        purposes: [],
        salePrice: null,
        rentPrice: null,
        salePriceOnRequest: false,
        rentPriceOnRequest: false,
        saleStatus: null,
        rentStatus: null,

        characteristics: createCharacteristics(),
        areas: createAreas(),
        costs: createCosts(),

        location: {
            city: null,
            state: null,
            neighborhood: null,
            street: null,
            number: null,
            complement: null,
            zipCode: null,
            visibility: "neighborhood"
        },

        features: {
            property: [],
            condominium: [],
            custom: []
        },

        ...overrides
    };

}
// Validação da identificação.

test("Aceita rascunho com apenas o título preenchido", () => {

    const property = createProperty({});

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita imóvel comercial sem subtipo", () => {

    const property = createProperty({ type: "comercial" });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita imóvel comercial com subtipo", () => {

    const property = createProperty({ type: "comercial", subtype: "sala" });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita tipo inválido", () => {

    const property = createProperty({ type: "chacara" });

    assert.deepEqual(validateDraft(property), ["O tipo do imóvel é inválido."]);

});

test("Rejeita subtipo inválido", () => {

    const property = createProperty({ type: "comercial", subtype: "invalido" });

    assert.deepEqual(validateDraft(property), ["O subtipo do imóvel é inválido."]);

});

test("Rejeita subtipo em imóvel residencial", () => {

    const property = createProperty({ type: "casa", subtype: "sala" });

    assert.deepEqual(validateDraft(property), ["Somente imóveis comerciais podem possuir subtipo."]);

});

test("Rejeita subtipo sem tipo", () => {

    const property = createProperty({ subtype: "loja" });

    assert.deepEqual(validateDraft(property), ["Somente imóveis comerciais podem possuir subtipo."]);

});

test("Aceita descrição com 5000 caracteres", () => {

    const property = createProperty({ description: "A".repeat(5000) });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita descrição com 5001 caracteres", () => {

    const property = createProperty({ description: "A".repeat(5001) });

    assert.deepEqual(validateDraft(property), ["A descrição deve ter até 5.000 caracteres."]);

});

test("Rejeita descrição nula", () => {

    const property = createProperty({ description: null });

    assert.deepEqual(validateDraft(property), ["A descrição do imóvel deve ser um texto."]);

});

test("Aceita imóvel em destaque", () => {

    const property = createProperty({ featured: true });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita destaque como string", () => {

    const property = createProperty({ featured: "true" });

    assert.deepEqual(validateDraft(property), ["O campo de destaque é inválido."]);

});

// Validação de valores monetários.

test("Aceita valores monetários válidos", () => {

    const validValues = [
        null,
        0,
        0.01,
        0.29,
        150.75,
        3500,
        750000.99
    ];

    for (const value of validValues) {

        assert.equal(isOptionalMoney(value), true);

    }

});

test("Rejeita valores monetários inválidos", () => {

    const invalidValues = [
        -1,
        -0.01,
        150.999,
        0.001,
        "3500",
        "",
        NaN,
        Infinity,
        -Infinity,
        undefined,
        true
    ];

    for (const value of invalidValues) {

        assert.equal(isOptionalMoney(value), false);

    }

});

test("Rejeita condomínio com mais de duas casas decimais", () => {

    const property = createProperty({
        costs: createCosts({
            condominiumFee: 450.999
        })
    });

    assert.deepEqual(validateDraft(property), [
        "O valor do condomínio deve ser um número não negativo, com até duas casas decimais e precisão segura."
    ]);

});

test("Rejeita IPTU com mais de duas casas decimais", () => {

    const property = createProperty({
        costs: createCosts({
            iptu: {
                amount: 150.999,
                frequency: "monthly"
            }
        })
    });

    assert.deepEqual(validateDraft(property), [
        "O valor do IPTU deve ser um número não negativo, com até duas casas decimais e precisão segura."
    ]);

});

// Validação das finalidades.

test("Aceita imóvel sem finalidade definida", () => {

    const property = createProperty({
        purposes: []
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita imóvel destinado à venda", () => {

    const property = createProperty({
        purposes: ["venda"],
        saleStatus: "available"
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita imóvel destinado ao aluguel", () => {

    const property = createProperty({
        purposes: ["aluguel"],
        rentStatus: "available"
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Aceita venda e aluguel simultaneamente", () => {

    const property = createProperty({
        purposes: ["venda", "aluguel"],
        saleStatus: "available",
        rentStatus: "available"
    });

    assert.deepEqual(validateDraft(property), []);

});

test("Rejeita finalidade inválida", () => {

    const property = createProperty({
        purposes: ["permuta"]
    });

    assert.deepEqual(validateDraft(property), [
        "A finalidade do imóvel é inválida."
    ]);

});

test("Rejeita finalidades duplicadas", () => {

    const property = createProperty({
        purposes: ["venda", "venda"],
        saleStatus: "available"
    });

    assert.deepEqual(validateDraft(property), [
        "O imóvel não pode possuir finalidades duplicadas."
    ]);

});

test("Rejeita finalidades informadas como string", () => {

    const property = createProperty({
        purposes: "venda"
    });

    assert.deepEqual(validateDraft(property), [
        "As finalidades do imóvel são inválidas."
    ]);

});

test("Rejeita finalidades nulas", () => {

    const property = createProperty({
        purposes: null
    });

    assert.deepEqual(validateDraft(property), [
        "As finalidades do imóvel são inválidas."
    ]);

});
// Validação comercial: cada regra é testada para venda e aluguel.
for (const [purpose, prefix, concluded] of [["venda", "sale", "sold"], ["aluguel", "rent", "rented"]]) {
    const offer = (overrides = {}) => createProperty({
        purposes: [purpose],
        [`${prefix}Status`]: "available",
        ...overrides
    });
    const price = `${prefix}Price`;
    const request = `${prefix}PriceOnRequest`;
    const status = `${prefix}Status`;
    test(`Aceita ${purpose} com preço positivo`, () => {
        assert.deepEqual(validateDraft(offer({ [price]: 3500.99 })), []);
    });
    test(`Aceita ${purpose} sob consulta`, () => {
        assert.deepEqual(validateDraft(offer({ [request]: true })), []);
    });
    test(`Rejeita preços inválidos de ${purpose}`, () => {
        for (const value of [0, -1, 0.001, Infinity, NaN, "3500", 1e20]) {
            assert.deepEqual(validateDraft(offer({ [price]: value })), [
                `O preço de ${purpose} deve ser positivo, com até duas casas decimais e precisão segura, ou nulo.`
            ]);
        }
    });
    test(`Rejeita preço e sob consulta simultâneos de ${purpose}`, () => {
        assert.deepEqual(validateDraft(offer({ [price]: 3500, [request]: true })), [
            `O preço de ${purpose} deve ser nulo quando estiver sob consulta.`
        ]);
    });
    test(`Rejeita indicador não booleano de ${purpose}`, () => {
        assert.deepEqual(validateDraft(offer({ [request]: "true" })), [
            `O indicador de preço sob consulta de ${purpose} é inválido.`
        ]);
    });
    test(`Aceita situações válidas de ${purpose}`, () => {
        for (const value of ["available", "reserved", concluded]) {
            assert.deepEqual(validateDraft(offer({ [status]: value })), []);
        }
    });
    test(`Rejeita situação inválida ou ausente de ${purpose}`, () => {
        for (const value of [null, "invalid", concluded === "sold" ? "rented" : "sold"]) {
            assert.deepEqual(validateDraft(offer({ [status]: value })), [`A situação de ${purpose} é inválida.`]);
        }
    });
    test(`Rejeita dados de ${purpose} sem finalidade selecionada`, () => {
        for (const overrides of [{ [price]: 3500 }, { [request]: true }, { [status]: "available" }]) {
            assert.deepEqual(validateDraft(createProperty(overrides)), [
                `Os dados de ${purpose} devem estar vazios quando essa finalidade não estiver selecionada.`
            ]);
        }
    });
}

test("Aceita venda com preço e aluguel sob consulta", () => {
    assert.deepEqual(validateDraft(createProperty({
        purposes: ["venda", "aluguel"], salePrice: 750000,
        saleStatus: "available", rentStatus: "reserved", rentPriceOnRequest: true
    })), []);
});

// Compatibilidade entre os campos e o tipo do imóvel.
for (const [type, subtype, characteristics, areas] of [
    ["casa", null, { bedrooms: 3 }, { landArea: 300, builtArea: 180 }],
    ["apartamento", null, { floor: -1, suites: 1 }, { privateArea: 90 }],
    ["terreno", null, {}, { landArea: 300 }],
    ["comercial", "sala", { rooms: 2, floor: 1 }, { privateArea: 40 }],
    ["comercial", "loja", { rooms: 1, floor: 0 }, { landArea: 200, builtArea: 100, privateArea: 100 }],
    ["comercial", "galpao", { rooms: 1 }, { landArea: 500, builtArea: 300 }],
    ["comercial", "predio", { rooms: 10 }, { landArea: 500, builtArea: 1000 }],
    ["comercial", "outros", { floor: 0 }, { privateArea: 50 }]
]) {
    test(`Aceita campos aplicáveis: ${type}/${subtype ?? "sem subtipo"}`, () => {
        assert.deepEqual(validateDraft(createProperty({ type, subtype,
            characteristics: createCharacteristics(characteristics), areas: createAreas(areas)
        })), []);
    });
}
for (const [type, subtype, field, label, group] of [
    ["terreno", null, "bedrooms", "quartos", "characteristics"],
    ["casa", null, "floor", "andar", "characteristics"],
    ["apartamento", null, "landArea", "área do terreno", "areas"],
    ["comercial", "galpao", "floor", "andar", "characteristics"],
    ["comercial", "sala", "builtArea", "área construída", "areas"],
    ["comercial", null, "rooms", "salas", "characteristics"],
    [null, null, "landArea", "área do terreno", "areas"]
]) {
    test(`Rejeita ${field} incompatível com ${type}/${subtype}`, () => {
        const factory = group === "areas" ? createAreas : createCharacteristics;
        assert.deepEqual(validateDraft(createProperty({ type, subtype, [group]: factory({ [field]: 0 }) })), [
            `O campo ${label} não se aplica ao tipo ou subtipo do imóvel.`
        ]);
    });
}

// Localização e privacidade.
function createLocation(overrides = {}) {
    return { ...createProperty().location, ...overrides };
}
for (const visibility of ["full", "neighborhood", "hidden"]) {
    test(`Aceita endereço privado com visibilidade ${visibility}`, () => {
        assert.deepEqual(validateDraft(createProperty({ location: createLocation({
            city: "Botucatu", state: "SP", street: "Rua Exemplo", number: "001-A",
            zipCode: "01234-567", visibility
        }) })), []);
    });
}
test("Rejeita UF inválida", () => {
    assert.deepEqual(validateDraft(createProperty({ location: createLocation({ state: "XX" }) })), ["A UF do imóvel é inválida."]);
});
test("Rejeita CEP incompleto ou de tipo incorreto", () => {
    for (const zipCode of ["12345-67", "12345678", 12345678, "12345-678\n"]) {
        assert.deepEqual(validateDraft(createProperty({ location: createLocation({ zipCode }) })), ["O CEP deve estar no formato 00000-000."]);
    }
});
test("Rejeita visibilidade inválida", () => {
    assert.deepEqual(validateDraft(createProperty({ location: createLocation({ visibility: "public" }) })), ["A visibilidade do endereço é inválida."]);
});
test("Rejeita endereço com número não textual", () => {
    assert.deepEqual(validateDraft(createProperty({ location: createLocation({ number: 10 }) })), ["O campo número deve ser nulo ou um texto não vazio com até 20 caracteres."]);
});
test("Rejeita cidade vazia ou longa demais", () => {
    for (const city of ["   ", "A".repeat(101)]) {
        assert.deepEqual(validateDraft(createProperty({ location: createLocation({ city }) })), ["O campo cidade deve ser nulo ou um texto não vazio com até 100 caracteres."]);
    }
});

// Comodidades e diferenciais.
function createFeatures(overrides = {}) {
    return { property: [], condominium: [], custom: [], ...overrides };
}
test("Aceita comodidades do imóvel, condomínio e diferenciais", () => {
    assert.deepEqual(validateDraft(createProperty({ type: "casa", features: createFeatures({
        property: ["Piscina"], condominium: ["Piscina"], custom: ["Vista livre"]
    }) })), []);
});
test("Aceita diferencial personalizado sem tipo definido", () => {
    assert.deepEqual(validateDraft(createProperty({ features: createFeatures({ custom: ["Vista livre"] }) })), []);
});
test("Rejeita comodidade incompatível com o tipo", () => {
    assert.deepEqual(validateDraft(createProperty({ type: "terreno", features: createFeatures({ property: ["Ar-condicionado"] }) })), ["Existe um item inválido em comodidades do imóvel."]);
});
test("Rejeita comodidade de condomínio sem tipo definido", () => {
    assert.deepEqual(validateDraft(createProperty({ features: createFeatures({ condominium: ["Piscina"] }) })), ["Existe um item inválido em comodidades do condomínio."]);
});
test("Rejeita comodidade de condomínio desconhecida", () => {
    assert.deepEqual(validateDraft(createProperty({ type: "casa", features: createFeatures({ condominium: ["Inexistente"] }) })), ["Existe um item inválido em comodidades do condomínio."]);
});
test("Rejeita diferenciais personalizados inválidos", () => {
    for (const value of [null, 123, "   ", "A".repeat(101)]) {
        assert.deepEqual(validateDraft(createProperty({ features: createFeatures({ custom: [value] }) })), ["Existe um item inválido em diferenciais personalizados."]);
    }
});
test("Rejeita diferenciais duplicados ignorando caixa e espaços", () => {
    assert.deepEqual(validateDraft(createProperty({ features: createFeatures({ custom: ["Vista livre", "vista  livre"] }) })), ["Existem itens duplicados em diferenciais personalizados."]);
});
test("Rejeita comodidades duplicadas", () => {
    assert.deepEqual(validateDraft(createProperty({ type: "casa", features: createFeatures({ property: ["Piscina", "Piscina"] }) })), ["Existem itens duplicados em comodidades do imóvel."]);
});
test("Rejeita lista de diferenciais malformada", () => {
    assert.deepEqual(validateDraft(createProperty({ features: createFeatures({ custom: "Vista livre" }) })), ["A lista de diferenciais personalizados é inválida."]);
});

// Estrutura e precisão numérica.
test("Rejeita imóvel que não seja objeto de dados", () => {
    for (const value of [null, undefined, [], "Casa", new Date()]) {
        assert.deepEqual(validateDraft(value), ["Os dados do imóvel são inválidos."]);
    }
});
for (const [field, message] of [
    ["characteristics", "As características do imóvel são inválidas."],
    ["areas", "As áreas do imóvel são inválidas."],
    ["costs", "Os custos do imóvel são inválidos."],
    ["location", "A localização do imóvel é inválida."],
    ["features", "As comodidades e diferenciais do imóvel são inválidos."]
]) {
    test(`Rejeita mapa ausente ou inválido: ${field}`, () => {
        for (const value of [undefined, null, [], "invalid"]) {
            assert.deepEqual(validateDraft(createProperty({ [field]: value })), [message]);
        }
    });
}
test("Rejeita estrutura de IPTU ausente", () => {
    assert.deepEqual(validateDraft(createProperty({ costs: { condominiumFee: null } })), ["Os custos do imóvel são inválidos."]);
});
test("Rejeita números fora da precisão segura", () => {
    assert.equal(isOptionalNonNegativeInteger(Number.MAX_SAFE_INTEGER + 1), false);
    assert.equal(isOptionalInteger(Number.MAX_SAFE_INTEGER + 1), false);
    assert.equal(isOptionalMoney(1e20), false);
});

test("Rejeita tipo malformado sem lançar exceção", () => {
    assert.deepEqual(validateDraft(createProperty({ type: Object.create(null) })), ["O tipo do imóvel é inválido."]);
});

test("Rejeita campo interno ausente", () => {
    const property = createProperty();
    delete property.characteristics.bedrooms;
    assert.deepEqual(validateDraft(property), ["A quantidade de quartos deve ser um número inteiro não negativo."]);
});

// Requisitos adicionais para publicação.
function createPublishableProperty(overrides = {}) {
    const path = "properties/abc123/photos/fachada.webp";
    return createProperty({
        type: "casa", description: "Casa com piscina.",
        purposes: ["venda"], salePrice: 750000, saleStatus: "available",
        location: createLocation({ city: "Botucatu", state: "SP" }),
        status: "draft", photos: { images: [{ name: "fachada.webp", path }], coverImage: path },
        ...overrides
    });
}

test("Aceita imóvel completo para publicação", () => {
    assert.deepEqual(validatePublication(createPublishableProperty()), []);
});
test("Reaproveita erros do rascunho", () => {
    assert.deepEqual(validatePublication(createPublishableProperty({ title: "" })), ["Informe o título do imóvel."]);
});
for (const [overrides, message] of [
    [{ type: null }, "Informe o tipo do imóvel."],
    [{ type: "comercial" }, "Informe o subtipo comercial do imóvel."],
    [{ description: "  " }, "Informe a descrição do imóvel."],
    [{ location: createLocation({ state: "SP" }) }, "Informe a cidade do imóvel."],
    [{ location: createLocation({ city: "Botucatu" }) }, "Informe a UF do imóvel."],
    [{ purposes: [], salePrice: null, saleStatus: null }, "Selecione pelo menos uma finalidade do imóvel."],
    [{ salePrice: null }, "Informe o preço de venda ou marque sob consulta."],
    [{ purposes: ["venda", "aluguel"], rentStatus: "available" }, "Informe o preço de aluguel ou marque sob consulta."],
    [{ saleStatus: "sold", purposes: ["venda", "aluguel"], rentStatus: "available", rentPrice: 3500 }, "Um imóvel vendido não pode ser publicado."],
    [{ purposes: ["aluguel"], salePrice: null, saleStatus: null, rentPrice: 3500, rentStatus: "rented" }, "O imóvel deve possuir uma finalidade disponível ou reservada."],
    [{ status: "archived" }, "Restaure o imóvel arquivado antes de publicar."],
    [{ photos: { images: [], coverImage: null } }, "Adicione pelo menos uma fotografia do imóvel."]]
) {
    test(`Publicação: ${message}`, () => {
        assert.deepEqual(validatePublication(createPublishableProperty(overrides)), [message]);
    });
}
for (const [label, overrides] of [
    ["venda sob consulta", { salePrice: null, salePriceOnRequest: true }],
    ["venda reservada", { saleStatus: "reserved" }],
    ["venda com aluguel concluído", { purposes: ["venda", "aluguel"], rentStatus: "rented", rentPrice: 3500 }],
    ["aluguel sob consulta", { purposes: ["aluguel"], salePrice: null, saleStatus: null, rentStatus: "available", rentPriceOnRequest: true }],
    ["localização oculta", { location: createLocation({ city: "Botucatu", state: "SP", visibility: "hidden" }) }]
]) {
    test(`Publicação aceita ${label}`, () => assert.deepEqual(validatePublication(createPublishableProperty(overrides)), []));
}
test("Publicação rejeita capa fora da galeria", () => {
    const property = createPublishableProperty();
    property.photos.coverImage = "properties/abc123/photos/outra.webp";
    assert.deepEqual(validatePublication(property), ["Selecione uma fotografia de capa válida."]);
});
test("Publicação rejeita fotografia malformada", () => {
    const property = createPublishableProperty();
    property.photos.images.push({ name: "foto", path: "https://example.com/foto.webp" });
    assert.deepEqual(validatePublication(property), ["Existe uma fotografia inválida na galeria."]);
});
test("Publicação rejeita fotografia duplicada", () => {
    const property = createPublishableProperty();
    property.photos.images.push({ ...property.photos.images[0] });
    assert.deepEqual(validatePublication(property), ["Existem fotografias duplicadas na galeria."]);
});
test("Publicação rejeita galeria ausente", () => {
    assert.deepEqual(validatePublication(createPublishableProperty({ photos: undefined })), ["Adicione pelo menos uma fotografia do imóvel."]);
});
