import test from "node:test";
import assert from "node:assert/strict";
import {
    generateInstagramCaption,
    generateInstagramStoryLink,
    getPublicationPropertyLabel,
    countCaptionCharacters,
    isCaptionWithinLimit
} from "../js/modules/propertyPublication.js";

const property = {
    id: "abc123",
    title: "Apartamento Jardim Bom Pastor",
    type: "apartamento",
    purposes: ["venda", "aluguel"],
    salePrice: 500000,
    saleStatus: "available",
    rentPrice: 2000.50,
    rentStatus: "reserved",
    location: {
        visibility: "full",
        neighborhood: "Jardim Bom Pastor",
        city: "Botucatu",
        state: "SP",
        street: "Rua Privada",
        number: "472",
        complement: "Apt 23",
        zipCode: "00000-000"
    },
    areas: { privateArea: 72 },
    characteristics: { bedrooms: 2, suites: 1, floor: 0, parkingSpaces: 0 },
    description: "Apartamento moderno.\nÓtima iluminação.",
    features: {
        property: ["Varanda", "Academia"],
        condominium: ["Piscina", "Academia"],
        custom: ["Vista livre", ""]
    }
};

test("legenda apresenta venda e aluguel reservados com a periodicidade", () => {
    const caption = generateInstagramCaption(property, "Imóvel Pro");
    assert.match(caption, /Venda: R\$\s500\.000/);
    assert.match(caption, /Aluguel: R\$\s2\.000,50 \/ mês \(Reservado\)/);
});

test("inclui áreas, zeros cadastrados, descrição e diferenciais únicos", () => {
    const caption = generateInstagramCaption(property);
    assert.match(caption, /Área privativa: 72 m²/);
    assert.match(caption, /Vagas: 0/);
    assert.match(caption, /Andar: Térreo/);
    assert.match(caption, /Apartamento moderno\.\nÓtima iluminação\./);
    assert.equal(caption.match(/✔️ Academia/g).length, 1);
    assert.match(caption, /Vista livre/);
});

test("não insere rua, número, complemento ou CEP automaticamente", () => {
    const caption = generateInstagramCaption(property, "Imóvel Pro");
    assert.match(caption, /Jardim Bom Pastor, Botucatu, SP/);
    assert.doesNotMatch(caption, /Rua Privada|472|Apt 23|00000-000/);
});

test("localização oculta não vaza na legenda, identificação ou hashtag", () => {
    const hidden = { ...property, title: "Apartamento", location: { ...property.location, visibility: "hidden" } };
    assert.doesNotMatch(generateInstagramCaption(hidden), /Botucatu|Jardim Bom Pastor|Rua Privada/);
    assert.equal(getPublicationPropertyLabel(hidden), "Apartamento");
});

test("preço sob consulta não vira zero e só inclui a finalidade pública", () => {
    const caption = generateInstagramCaption({ ...property, purposes: ["venda"], salePrice: null, salePriceOnRequest: true });
    assert.match(caption, /Venda: Sob consulta/);
    assert.doesNotMatch(caption, /Aluguel:|R\$ 0/);
});

test("imóvel sem informações opcionais não inventa características", () => {
    const caption = generateInstagramCaption({ title: "Terreno", type: "terreno", purposes: ["venda"], salePriceOnRequest: true });
    assert.doesNotMatch(caption, /Dormitórios|undefined|null|Área privativa/);
});

test("hashtags sem acentos e com marca configurável", () => {
    const caption = generateInstagramCaption(property, "Imóvel Pro");
    assert.match(caption, /#ApartamentoAVenda/);
    assert.match(caption, /#ImoveisBotucatu/);
    assert.match(caption, /#ImovelPro/);
    assert.ok(caption.split("\n").at(-1).split(" ").length <= 5);
});

test("contador conserva descrição extensa e bloqueia acima do limite", () => {
    assert.equal(countCaptionCharacters("🏠"), 2);
    assert.ok(isCaptionWithinLimit("a".repeat(2200)));
    assert.ok(!isCaptionWithinLimit("a".repeat(2201)));
    const caption = generateInstagramCaption({ ...property, description: "x".repeat(2300) });
    assert.ok(caption.includes("x".repeat(2300)));
    assert.ok(!isCaptionWithinLimit(caption));
});

test("link mantém o caminho do GitHub Pages e UTM", () => {
    const url = new URL(generateInstagramStoryLink("abc123", "https://bdiniz87.github.io/imovel-pro/"));
    assert.equal(url.pathname, "/imovel-pro/imovel.html");
    assert.equal(url.searchParams.get("id"), "abc123");
    assert.equal(url.searchParams.get("utm_source"), "instagram");
    assert.equal(url.searchParams.get("utm_medium"), "story");
});

test("link funciona no futuro subdomínio e rejeita localhost e ID inválido", () => {
    assert.match(generateInstagramStoryLink("abc123", "https://imovelpro.bdiniz.com.br"), /^https:\/\/imovelpro\.bdiniz\.com\.br\/imovel\.html\?/);
    assert.throws(() => generateInstagramStoryLink("abc123", "http://127.0.0.1:5500"));
    assert.throws(() => generateInstagramStoryLink("../admin", "https://example.com/"));
});

test("custos adicionais informados preservam a periodicidade", () => {
    const caption = generateInstagramCaption({
        ...property,
        costs: { condominiumFee: 450, iptu: { amount: 300, frequency: "annual" } }
    });
    assert.match(caption, /Condomínio: R\$\s450 \/ mês/);
    assert.match(caption, /IPTU: R\$\s300 \/ ano/);
});
