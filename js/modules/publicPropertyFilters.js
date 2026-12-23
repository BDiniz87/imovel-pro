// Retorna o preço correspondente à finalidade selecionada.
export function getPublicPropertyPrice(property, purpose) {

    if (!property.purposes?.includes(purpose)) {
        return null;
    }

    const isSale = purpose === "venda";

    const priceOnRequest = isSale
        ? property.salePriceOnRequest
        : property.rentPriceOnRequest;

    const price = isSale
        ? property.salePrice
        : property.rentPrice;

    if (priceOnRequest || !Number.isFinite(price)) {
        return null;
    }

    return price;
}

// Filtra os imóveis conforme os critérios selecionados.
export function filterPublicProperties(properties, filters) {

    return properties.filter(property => {

        const matchesPurpose =
            !filters.purpose ||
            property.purposes.includes(filters.purpose);

        const matchesType =
            !filters.type ||
            property.type === filters.type;

        const matchesCity =
            !filters.city ||
            property.location?.city === filters.city;

        const matchesNeighborhood =
            !filters.neighborhood ||
            property.location?.neighborhood === filters.neighborhood;

        const price = getPublicPropertyPrice(
            property,
            filters.purpose
        );

        const matchesPrice =
            !Number.isFinite(filters.price) ||
            (price !== null && price <= filters.price);

        return matchesPurpose &&
            matchesType &&
            matchesCity &&
            matchesNeighborhood &&
            matchesPrice;

    });

}

// Retorna as cidades disponíveis em ordem alfabética.
export function getPublicCities(properties) {

    return [...new Set(
        properties
            .map(property => property.location?.city)
            .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "pt-BR"));

}

// Retorna os bairros disponíveis conforme a cidade.
export function getPublicNeighborhoods(properties, selectedCity) {

    return [...new Set(
        properties
            .filter(property =>
                !selectedCity ||
                property.location?.city === selectedCity
            )
            .map(property => property.location?.neighborhood)
            .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "pt-BR"));

}

// Ordena os imóveis pelo preço da finalidade selecionada.
export function sortPublicProperties(properties, sortType, purpose) {

    const sortedProperties = [...properties];

    if (!["price-asc", "price-desc"].includes(sortType)) {
        return sortedProperties;
    }

    return sortedProperties.sort((a, b) => {

        const priceA = getPublicPropertyPrice(a, purpose);
        const priceB = getPublicPropertyPrice(b, purpose);

        // Mantém os imóveis sob consulta no final.
        if (priceA === null && priceB === null) return 0;
        if (priceA === null) return 1;
        if (priceB === null) return -1;

        return sortType === "price-asc"
            ? priceA - priceB
            : priceB - priceA;

    });

}

// Configura dinamicamente o controle de preço.
export function getPublicPriceConfig(properties, purpose) {

    const isSale = purpose === "venda";

    const step = isSale ? 50000 : 250;

    // Identifica o maior preço disponível para a finalidade.
    const highestPrice = properties.reduce(
        (highest, property) => Math.max(
            highest,
            getPublicPropertyPrice(property, purpose) ?? 0
        ),
        0
    );

    // Arredonda o maior preço para o próximo intervalo.
    const roundedPrice = Math.ceil(highestPrice / step) * step;

    // Reserva a última posição para a opção "Sem limite".
    const max = roundedPrice + step;

    return {
        min: 0,
        max,
        step,
        value: max
    };

}