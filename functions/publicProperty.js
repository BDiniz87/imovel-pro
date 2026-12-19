// Seleciona somente os campos expressamente autorizados.
function selectFields(source, fields) {

    return Object.fromEntries(
        fields.map(field => [field, source[field]])
    );

}

// Seleciona as informações de localização autorizadas.
function buildPublicLocation(location) {

    const fieldsByVisibility = {

        full: [
            "visibility", "city", "state", "neighborhood",
            "street", "number", "complement", "zipCode"
        ],

        neighborhood: [
            "visibility", "city", "state", "neighborhood"
        ],

        hidden: [
            "visibility"
        ]

    };

    return selectFields(
        location,
        fieldsByVisibility[location.visibility]
    );

}

// Gera o documento destinado ao catálogo público.
export function buildPublicProperty(property, publishedAt) {

    const publicProperty = {

        ...selectFields(property, [
            "title",
            "description",
            "type",
            "subtype",
            "featured"
        ]),

        purposes: [],

        characteristics: selectFields(
            property.characteristics,
            [
                "bedrooms", "suites", "bathrooms",
                "halfBathrooms", "parkingSpaces",
                "rooms", "floor"
            ]
        ),

        areas: selectFields(property.areas, [
            "landArea", "builtArea", "privateArea"
        ]),

        location: buildPublicLocation(property.location),

        costs: {

            condominiumFee: property.costs.condominiumFee,

            iptu: selectFields(property.costs.iptu, [
                "amount", "frequency"
            ])

        },

        features: selectFields(property.features, [
            "property", "condominium", "custom"
        ]),

        photos: {

            images: property.photos.images.map(image => ({
                name: image.name,
                path: image.path
            })),

            coverImage: property.photos.coverImage

        },

        photoPaths: property.photos.images.map(
            image => image.path
        ),

        publishedAt

    };

    const availableStatuses = ["available", "reserved"];

    // Inclui a venda somente quando comercialmente elegível.
    if (
        property.purposes.includes("venda") &&
        availableStatuses.includes(property.saleStatus)
    ) {

        publicProperty.purposes.push("venda");

        publicProperty.salePrice = property.salePrice;

        publicProperty.salePriceOnRequest =
            property.salePriceOnRequest;

        publicProperty.saleStatus = property.saleStatus;

    }

    // Inclui o aluguel somente quando comercialmente elegível.
    if (
        property.purposes.includes("aluguel") &&
        availableStatuses.includes(property.rentStatus)
    ) {

        publicProperty.purposes.push("aluguel");

        publicProperty.rentPrice = property.rentPrice;

        publicProperty.rentPriceOnRequest =
            property.rentPriceOnRequest;

        publicProperty.rentStatus = property.rentStatus;

    }

    return publicProperty;

}