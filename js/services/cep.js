// Consulta um endereço pelo CEP utilizando o ViaCEP.
export async function getAddressByCep(cep) {

    const digits = cep.replace(/\D/g, "");

    // Valida o formato do CEP.
    if (digits.length !== 8) {
        throw new Error("Informe um CEP válido.");
    }

    // Realiza a consulta com limite de cinco segundos.
    const response = await fetch(
        `https://viacep.com.br/ws/${digits}/json/`,
        {
            signal: AbortSignal.timeout(5000)
        }
    );

    // Verifica se a requisição foi bem-sucedida.
    if (!response.ok) {
        throw new Error("Não foi possível consultar o CEP.");
    }

    const data = await response.json();

    // Verifica se o CEP existe.
    if (data.erro) {
        throw new Error("CEP não encontrado.");
    }

    // Retorna os dados no padrão do ImóvelPro.
    return {
        zipCode: data.cep,
        state: data.uf,
        city: data.localidade,
        neighborhood: data.bairro,
        street: data.logradouro
    };
}