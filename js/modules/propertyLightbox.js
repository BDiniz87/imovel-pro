import {
    createPropertyLightboxGestures
} from "./propertyLightboxGestures.js";
// Visualizador das fotografias do imóvel.
export function createPropertyLightbox({
    title,
    total,
    loadImage,
    onSelect
}) {

    const dialog = document.createElement("dialog");

    dialog.className = "property-lightbox";

    dialog.setAttribute(
        "aria-label",
        `Galeria de fotografias: ${title}`
    );

    dialog.innerHTML = `
        <div class="property-lightbox-header">

            <span
                class="property-lightbox-counter"
                role="status"
            ></span>

            <button
                type="button"
                class="property-lightbox-button property-lightbox-close"
                aria-label="Fechar visualizador"
                autofocus
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18"/>
                </svg>
            </button>

            <button
                type="button"
                class="property-lightbox-zoom"
                aria-label="Alternar ampliação da fotografia"
                aria-pressed="false"
                disabled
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
                    <circle cx="10.5" cy="10.5" r="6.5"/>
                    <path d="M16 16L21 21"/>
                    <path d="M7.5 10.5H13.5"/>
                    <path
                        class="property-lightbox-zoom-plus"
                        d="M10.5 7.5V13.5"
                    />
                </svg>
            </button>

        </div>

        <div class="property-lightbox-stage">

            <img
                class="property-lightbox-image"
                alt=""
                draggable="false"
                hidden
            >

            <p
                class="property-lightbox-message"
                role="status"
                hidden
            ></p>

        </div>

        <button
            type="button"
            class="property-lightbox-button property-lightbox-prev"
            aria-label="Foto anterior"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 18-6-6 6-6"/>
            </svg>
        </button>

        <button
            type="button"
            class="property-lightbox-button property-lightbox-next"
            aria-label="Próxima foto"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 18 6-6-6-6"/>
            </svg>
        </button>
    `;

    document.body.append(dialog);

    const image = dialog.querySelector(
        ".property-lightbox-image"
    );

    const message = dialog.querySelector(
        ".property-lightbox-message"
    );

    const counter = dialog.querySelector(
        ".property-lightbox-counter"
    );

    const closeButton = dialog.querySelector(
        ".property-lightbox-close"
    );

    const previousButton = dialog.querySelector(
        ".property-lightbox-prev"
    );

    const nextButton = dialog.querySelector(
        ".property-lightbox-next"
    );

    const stage = dialog.querySelector(
        ".property-lightbox-stage"
    );

    const zoomButton = dialog.querySelector(
        ".property-lightbox-zoom"
    );

    previousButton.hidden = total <= 1;
    nextButton.hidden = total <= 1;

    let currentIndex = 0;
    let selectionVersion = 0;
    let previousOverflow = "";
    let opener = null;

    const gestures = createPropertyLightboxGestures({
        stage,
        image,
        zoomButton,
        onNavigate: direction => {

            if (total > 1) {
                move(direction);
            }

        }
    });


    function showMessage(text) {

        image.hidden = true;
        gestures.reset();
        message.textContent = text;
        message.hidden = false;

    }


    // Seleciona a fotografia exibida no visualizador.
    async function selectPhoto(index) {

        if (total === 0) return;

        currentIndex = (index + total) % total;

        const version = ++selectionVersion;
        const selectedIndex = currentIndex;

        counter.textContent =
            `Foto ${selectedIndex + 1} de ${total}`;

        showMessage("Carregando fotografia...");

        try {

            const url = await loadImage(selectedIndex);

            if (
                version !== selectionVersion ||
                !dialog.open
            ) {
                return;
            }

            image.alt =
                `${title} — Foto ${selectedIndex + 1}`;

            image.src = url;

            message.hidden = true;
            image.hidden = false;
            gestures.refresh();

        } catch {

            if (
                version === selectionVersion &&
                dialog.open
            ) {

                showMessage("Fotografia indisponível.");

            }

        }

    }


    image.addEventListener("error", () => {

        if (dialog.open && !image.hidden) {

            showMessage("Fotografia indisponível.");

        }

    });


    // Navegação circular.
    function move(direction) {

        if (total <= 1 || !dialog.open) return;

        const next = (
            currentIndex + direction + total
        ) % total;

        selectPhoto(next);

        // Mantém a fotografia principal sincronizada.
        onSelect(next);

    }


    // Abre o visualizador.
    function open(index, button) {

        if (total === 0 || dialog.open) return;

        opener = button;

        previousOverflow =
            document.body.style.overflow;

        dialog.showModal();

        document.body.style.overflow = "hidden";

        selectPhoto(index);

        closeButton.focus();

    }


    closeButton.addEventListener("click", () => {

        dialog.close();

    });

    previousButton.addEventListener("click", () => {

        move(-1);

    });

    nextButton.addEventListener("click", () => {

        move(1);

    });


    // Navegação pelo teclado.
    dialog.addEventListener("keydown", event => {

        if (event.key === "ArrowLeft") {

            event.preventDefault();
            move(-1);

        } else if (event.key === "ArrowRight") {

            event.preventDefault();
            move(1);

        }

    });


    // O dialog possui suporte nativo à tecla Esc.
    dialog.addEventListener("close", () => {

        selectionVersion++;

        gestures.reset();

        document.body.style.overflow =
            previousOverflow;

        opener?.focus();

        opener = null;

    });


    return { open };

}