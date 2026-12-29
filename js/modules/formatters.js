// Formata valores monetários em reais.
export function formatCurrency(value, fractionDigits = 2) {

    if (!Number.isFinite(value)) {
        return "Não informado";
    }

    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits
    }).format(value);
}

export function formatPrice(price, purpose) {

    const formattedPrice = formatCurrency(price, 0);

    if (purpose === "aluguel") {

        return `${formattedPrice} / mês`;
    }

    return formattedPrice;
}

// Formata a área do imóvel em metros quadrados.
export function formatArea(value) {

    if (!Number.isFinite(value) || value <= 0) {

        return null;

    }

    return `${value.toLocaleString("pt-BR")} m²`;

}

// Exibe casas decimais apenas quando necessárias.
export function formatCurrencyCompact(value) {

    const fractionDigits = Number.isInteger(value)
        ? 0
        : 2;

    return formatCurrency(value, fractionDigits);

}