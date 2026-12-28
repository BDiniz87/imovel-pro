import {
    getPublicPropertyImageUrl
} from "../services/publicProperties.js";
import {
    createPropertyLightbox
} from "./propertyLightbox.js";

// Mantém as imagens carregadas somente durante a vida da página.
function createPhotoLoader() {

    const requests = new Map();
    const objectUrls = new Set();
    const controller = new AbortController();

    function load(url) {

        if (!requests.has(url)) {

            const request = fetch(url, {
                cache: "no-store",
                signal: controller.signal
            })
                .then(response => {

                    if (!response.ok) {
                        throw new Error("Fotografia indisponível.");
                    }

                    return response.blob();

                })
                .then(blob => {

                    if (controller.signal.aborted) {
                        throw new Error("Carregamento cancelado.");
                    }

                    if (!blob.type.startsWith("image/")) {
                        throw new Error("Arquivo de imagem inválido.");
                    }

                    const objectUrl = URL.createObjectURL(blob);

                    objectUrls.add(objectUrl);

                    return objectUrl;

                })
                .catch(error => {

                    requests.delete(url);

                    throw error;

                });

            requests.set(url, request);

        }

        return requests.get(url);

    }


    // Libera os recursos temporários.
    function release() {

        controller.abort();

        objectUrls.forEach(url => URL.revokeObjectURL(url));

        objectUrls.clear();
        requests.clear();

    }

    return { load, release };

}


// Inicializa a galeria pública de fotografias.
export function initPropertyGallery(gallery, property) {

    const mainImage = gallery.querySelector(
        ".property-details-image"
    );

    const placeholder = gallery.querySelector(
        ".property-gallery-placeholder"
    );

    const thumbnails = gallery.querySelector(
        ".property-gallery-thumbnails"
    );

    const openButton = gallery.querySelector(
        ".property-gallery-open"
    );

    const photos = Array.isArray(property.photos?.images)
        ? property.photos.images
        : [];

    const imageUrls = [...new Set([
        property.photos?.coverImage,
        ...photos.map(photo => photo?.path)
    ])]
        .map(path => getPublicPropertyImageUrl(property.id, path))
        .filter(Boolean);

    gallery.classList.toggle(
        "single-image",
        imageUrls.length <= 1
    );

    thumbnails.hidden = imageUrls.length <= 1;


    function showPlaceholder(message) {

        mainImage.hidden = true;
        placeholder.textContent = message;
        placeholder.hidden = false;

    }


    if (imageUrls.length === 0) {

        showPlaceholder("Fotografia indisponível.");

        return;

    }


    const loader = createPhotoLoader();

    let currentIndex = 0;
    let selectionVersion = 0;
    let observer = null;

    const thumbnailButtons = [];


    mainImage.addEventListener("error", () => {

        if (!mainImage.hidden) {

            showPlaceholder("Fotografia indisponível.");

        }

    });


    // Exibe a fotografia selecionada.
    async function selectImage(index) {

        currentIndex = index;

        const version = ++selectionVersion;

        thumbnailButtons.forEach((button, buttonIndex) => {

            const active = buttonIndex === index;

            button.classList.toggle("is-active", active);

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

        showPlaceholder("Carregando fotografia...");

        try {

            const url = await loader.load(imageUrls[index]);

            // Ignora respostas de uma seleção anterior.
            if (version !== selectionVersion) return;

            mainImage.alt =
                `${property.title} — Foto ${index + 1}`;

            mainImage.src = url;

            const button = thumbnailButtons[index];

            if (button) {

                const thumbnail = button.querySelector("img");

                thumbnail.src = url;

                button.classList.remove("is-unavailable");

                observer?.unobserve(button);

            }

            placeholder.hidden = true;
            mainImage.hidden = false;

        } catch {

            if (version === selectionVersion) {

                showPlaceholder("Fotografia indisponível.");

            }

        }

    }


    // Só cria miniaturas quando há mais de uma fotografia.
    if (imageUrls.length > 1) {

        observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) return;

                const button = entry.target;

                observer.unobserve(button);

                const index = Number(
                    button.dataset.photoIndex
                );

                const image = button.querySelector("img");

                loader.load(imageUrls[index])
                    .then(url => {

                        image.src = url;

                    })
                    .catch(() => {

                        button.classList.add("is-unavailable");

                    });

            });

        }, {

            root: thumbnails

        });


        imageUrls.forEach((url, index) => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "property-gallery-thumbnail";
            button.dataset.photoIndex = index;

            button.setAttribute(
                "aria-label",
                `Visualizar foto ${index + 1} do imóvel`
            );

            const image = document.createElement("img");

            image.alt = "";
            image.decoding = "async";

            button.append(image);

            button.addEventListener("click", () => {

                selectImage(index);

            });

            thumbnails.append(button);
            thumbnailButtons.push(button);

            observer.observe(button);

        });

    }


    // Preserva o estado se o navegador mantiver a página em memória.
    window.addEventListener("pagehide", event => {

        if (event.persisted) return;

        selectionVersion++;

        observer?.disconnect();

        loader.release();

    });


    const lightbox = createPropertyLightbox({

        title: property.title,

        total: imageUrls.length,

        loadImage: index => loader.load(
            imageUrls[index]
        ),

        onSelect: selectImage

    });

    openButton.disabled = false;

    openButton.addEventListener("click", () => {

        lightbox.open(currentIndex, openButton);

    });

    selectImage(0);

}