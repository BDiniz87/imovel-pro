// Aplica a máscara monetária brasileira.
export function applyCurrencyMask(input) {

    const digits = input.value.replace(/\D/g, "");

    if (!digits) {
        input.value = "";
        return;
    }

    const value = Number(digits) / 100;

    input.value = value.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Aplica a máscara brasileira de CEP.
export function applyCepMask(input) {

    const digits = input.value.replace(/\D/g, "").slice(0, 8);

    if (digits.length > 5) {

        input.value = `${digits.slice(0, 5)}-${digits.slice(5)}`;

    } else {

        input.value = digits;

    }
}