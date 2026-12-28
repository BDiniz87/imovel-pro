import {
    getPublicPropertyImageUrl
} from "../services/publicProperties.js";

// Configura a galeria manual de um card público.
export function initPropertyCardGallery(card, property) {

    const container = card.querySelector(".property-image");
    const link = container.querySelector(".property-image-link");
    const cover = link.querySelector("img");

    const placeholder = link.querySelector(
        ".property-photo-placeholder"
    );

    // Capa primeiro, sem repetir fotografias.
    const photos = Array.isArray(property.photos?.images)
        ? property.photos.images
        : [];

    const paths = [
        property.photos?.coverImage,
        ...photos.map(photo => photo?.path)
    ];

    const urls = [...new Set(paths)]
        .map(path => getPublicPropertyImageUrl(property.id, path))
        .filter(Boolean);

    if (urls.length === 0) {

        cover.hidden = true;
        placeholder.hidden = false;

        return;

    }

    // Mantém apenas as imagens já solicitadas neste card.
    const visited = new Map();

    let currentIndex = 0;
    let counter = null;


    // Seleciona uma fotografia da galeria.
    function selectPhoto(index) {

        const previous = visited.get(currentIndex);

        if (previous) {

            previous.image.hidden = true;

        }

        currentIndex = index;

        let entry = visited.get(index);

        if (!entry) {

            const image = index === 0
                ? cover
                : document.createElement("img");

            entry = {
                image,
                failed: false
            };

            visited.set(index, entry);

            image.alt = "";
            image.draggable = false;

            image.loading = index === 0
                ? "lazy"
                : "eager";

            image.addEventListener("error", () => {

                entry.failed = true;

                if (currentIndex === index) {

                    image.hidden = true;
                    placeholder.hidden = false;

                }

            });

            if (index !== 0) {

                link.insertBefore(image, placeholder);

            }

            image.src = urls[index];

        }

        entry.image.hidden = entry.failed;
        placeholder.hidden = !entry.failed;

        if (counter) {

            counter.textContent =
                `Foto ${index + 1} de ${urls.length}`;

        }

    }


    // Realiza a navegação circular.
    function move(direction) {

        const next = (
            currentIndex + direction + urls.length
        ) % urls.length;

        selectPhoto(next);

    }


    // Só cria controles se houver mais de uma fotografia.
    if (urls.length > 1) {

        container.classList.add("has-photo-gallery");

        const controls = document.createElement("div");

        controls.className =
            "property-card-gallery-controls";

        controls.innerHTML = `
            <button
                type="button"
                class="property-card-gallery-button gallery-previous"
                aria-label="Foto anterior"
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <path d="m15 18-6-6 6-6"/>
                </svg>
            </button>

            <button
                type="button"
                class="property-card-gallery-button gallery-next"
                aria-label="Próxima foto"
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <path d="m9 18 6-6-6-6"/>
                </svg>
            </button>

            <span
                class="property-card-gallery-counter"
                role="status"
            ></span>
        `;

        controls.querySelector(".gallery-previous")
            .addEventListener("click", () => move(-1));

        controls.querySelector(".gallery-next")
            .addEventListener("click", () => move(1));

        counter = controls.querySelector(
            ".property-card-gallery-counter"
        );

        container.append(controls);


        // Distingue um deslize horizontal de um toque normal.
        let start = null;
        let suppressClick = false;

        link.addEventListener("pointerdown", event => {

            if (!event.isPrimary) return;

            suppressClick = false;

            if (event.pointerType !== "touch") return;

            start = {
                x: event.clientX,
                y: event.clientY,
                id: event.pointerId
            };

        });

        link.addEventListener("pointerup", event => {

            if (!start || event.pointerId !== start.id) {
                return;
            }

            const dx = event.clientX - start.x;
            const dy = event.clientY - start.y;

            start = null;

            if (
                Math.abs(dx) >= 40 &&
                Math.abs(dx) > Math.abs(dy) * 1.5
            ) {

                suppressClick = true;

                move(dx < 0 ? 1 : -1);

            }

        });

        link.addEventListener("pointercancel", () => {

            start = null;

        });

        // O deslize não deve abrir a página de detalhes.
        link.addEventListener("click", event => {

            if (suppressClick && event.detail !== 0) {

                event.preventDefault();

                suppressClick = false;

            }

        });

    }

    selectPhoto(0);

}