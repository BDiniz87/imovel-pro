import { formatCurrency } from "../modules/formatters.js";
import { getPropertyImageBlob } from "../services/propertyImages.js";

// Armazena as fotografias de capa carregadas durante a sessão da página.
const coverImageCache = new Map();

// Recupera a fotografia de capa, evitando downloads repetidos.
function getCoverImageUrl(path) {

    if (!coverImageCache.has(path)) {

        const request = getPropertyImageBlob(path)
            .then(blob => URL.createObjectURL(blob))
            .catch(error => {
                coverImageCache.delete(path);
                throw error;
            });

        coverImageCache.set(path, request);

    }

    return coverImageCache.get(path);
}

// Rótulos dos tipos de imóveis.
const propertyTypeLabels = {
    casa: "Casa",
    apartamento: "Apartamento",
    terreno: "Terreno",
    comercial: "Comercial"
};

// Rótulos das situações de publicação.
const propertyStatusLabels = {
    draft: "Rascunho",
    published: "Publicado",
    hidden: "Oculto",
    archived: "Arquivado",
    deleting: "Exclusão pendente"
};

// Cria o card de um imóvel para a listagem administrativa.
export function createAdminPropertyCard(property) {
    const card = document.createElement("article");
    card.classList.add("admin-property-card");
    card.dataset.propertyId = property.id;

    card.innerHTML = `
        <div class="property-card-header">

            <div class="property-thumbnail">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <path d="m3 10 9-7 9 7"/>
                    <path d="M5 9v12h14V9"/>
                    <path d="M9 21v-8h6v8"/>
                </svg>
            </div>

            <div class="property-card-info">
                <div class="property-card-heading">
                    <h2 class="property-card-title"></h2>
                    <span class="property-status"></span>
                </div>
                <p class="property-card-location"></p>
                <div class="property-card-prices"></div>
            </div>

        </div>

        <div class="property-card-actions">

            <button type="button" data-action="edit" disabled>
                Editar
            </button>

            <button type="button" data-action="photos" disabled>
                Fotos
            </button>

            <button type="button" data-action="delete" disabled>
                Excluir
            </button>

            <button type="button" data-action="archive" disabled>
                Arquivar
            </button>

            <button type="button" data-action="publish" disabled>
                Publicar
            </button>

        </div>
    `;

    card.querySelector(".property-card-title").textContent =
        property.title || "Imóvel sem título";

    const location = property.location ?? {};
    const typeLabel = propertyTypeLabels[property.type];

    card.querySelector(".property-card-location").textContent =
        [typeLabel, location.neighborhood, location.city, location.state]
            .filter(Boolean)
            .join(" · ") || "Informações não preenchidas";

    // Exibe os preços conforme as finalidades do imóvel.
    const pricesContainer = card.querySelector(".property-card-prices");
    const purposes = property.purposes ?? [];

    if (purposes.includes("venda")) {

        const salePrice = document.createElement("p");

        salePrice.textContent = property.salePriceOnRequest
            ? "Venda: Sob consulta"
            : `Venda: ${formatCurrency(property.salePrice)}`;

        pricesContainer.appendChild(salePrice);
    }

    if (purposes.includes("aluguel")) {

        const rentPrice = document.createElement("p");

        rentPrice.textContent = property.rentPriceOnRequest
            ? "Aluguel: Sob consulta"
            : `Aluguel: ${formatCurrency(property.rentPrice)}`;

        pricesContainer.appendChild(rentPrice);
    }

    // Identifica a situação de publicação do imóvel.
    const statusBadge = card.querySelector(".property-status");

    statusBadge.textContent =
        propertyStatusLabels[property.status] ?? "Não informado";

    statusBadge.dataset.status = property.status ?? "";

    // Configura as ações conforme a situação do imóvel.
    const deleteButton = card.querySelector('[data-action="delete"]');
    deleteButton.disabled = ![
        "draft",
        "hidden",
        "archived",
        "deleting"
    ].includes(property.status);

    const archiveButton = card.querySelector('[data-action="archive"]');
    archiveButton.disabled = ![
        "draft",
        "hidden",
        "published",
        "archived"
    ].includes(property.status);
    const publishButton = card.querySelector('[data-action="publish"]');
    publishButton.disabled = ![
        "draft",
        "hidden",
        "published"
    ].includes(property.status);

    const editButton = card.querySelector('[data-action="edit"]');

    editButton.disabled = !["draft", "hidden"].includes(
        property.status
    );

    editButton.addEventListener("click", () => {

        window.location.href =
            `./cadastrar-imovel.html?id=${encodeURIComponent(property.id)}`;

    });

    // Habilita o gerenciamento das fotografias.
    const photosButton = card.querySelector('[data-action="photos"]');

    photosButton.disabled = !["draft", "hidden"].includes(
        property.status
    );

    photosButton.addEventListener("click", () => {

        window.location.href =
            `./fotografias-imovel.html?id=${encodeURIComponent(property.id)}`;

    });

    if (property.status === "published") {

        publishButton.textContent = "Retirar do site";
        publishButton.dataset.action = "hide";

    }

    if (property.status === "archived") {

        archiveButton.textContent = "Restaurar";
        archiveButton.dataset.action = "restore";

    }

    // Identifica a fotografia de capa do imóvel.
    const coverPath = property.photos?.coverImage;

    if (
        property.status !== "deleting" &&
        typeof coverPath === "string" &&
        coverPath
    ) {
        card.dataset.coverPath = coverPath;
    }

    return card;
}

// Carrega a fotografia de capa do card.
export async function loadAdminPropertyCover(card) {

    const path = card.dataset.coverPath;

    if (!path || !card.isConnected) return;

    try {

        const url = await getCoverImageUrl(path);

        if (!card.isConnected) return;

        const image = document.createElement("img");

        image.alt = "Fotografia de capa do imóvel";
        image.src = url;

        await image.decode();

        if (!card.isConnected) return;

        card.querySelector(".property-thumbnail")
            .replaceChildren(image);

    } catch (error) {

        console.warn("Não foi possível carregar a capa:", error);

    }
}