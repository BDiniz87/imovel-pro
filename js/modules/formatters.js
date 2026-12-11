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
