import {
    addPropertyImage,
    getPropertyById,
    setPropertyCoverImage,
    removePropertyImage,
    movePropertyImage,
    removeAllPropertyImages
} from "../services/properties.js";

import { protectAdminPage } from "./authGuard.js";

import {
    uploadPropertyImage,
    deletePropertyImage,
    getPropertyImageBlob
} from "../services/propertyImages.js";
import { showConfirm } from "../components/modal.js";
import { showFlashMessage } from "../components/flashMessage.js";

const params = new URLSearchParams(window.location.search);
const propertyId = params.get("id");

const identification = document.getElementById("property-identification");
const photosSection = document.getElementById("property-photos-section");
const photosInput = document.getElementById("property-photos-input");
const uploadButton = document.getElementById("upload-photos-button");
const photosMessage = document.getElementById("photos-message");
const selectionMessage = document.getElementById("photos-selection-message");

const gallery = document.getElementById("property-photos-gallery");

const deleteAllButton = document.getElementById(
    "delete-all-photos-button"
);

// Guarda URLs temporárias para liberar memória ao atualizar a galeria.
let photoUrls = [];

let propertyLoaded = false;
let uploading = false;
let savingCover = false;

let deletingPhoto = false;

let movingPhoto = false;

// Atualiza a seleção e a disponibilidade das ações.
function updatePhotoSelection() {

    const count = photosInput.files.length;

    const busy =
        uploading || savingCover ||
        deletingPhoto || movingPhoto;

    uploadButton.disabled =
        busy || !propertyLoaded || count === 0;

    const hasPhotos = Boolean(
        gallery.querySelector(".property-photo-card")
    );

    deleteAllButton.hidden = !hasPhotos;

    deleteAllButton.disabled =
        busy || !propertyLoaded || !hasPhotos;

    selectionMessage.textContent = count === 0
        ? "Nenhuma fotografia selecionada"
        : count === 1
            ? "1 fotografia selecionada"
            : `${count} fotografias selecionadas`;
}

// Libera as URLs temporárias criadas para as fotografias.
function clearPhotoGallery() {
    photoUrls.forEach(url => URL.revokeObjectURL(url));
    photoUrls = [];
    gallery.replaceChildren();
}

// Atualiza a numeração e os controles após uma reordenação.
function updateGalleryOrder() {
    const cards = Array.from(
        gallery.querySelectorAll(".property-photo-card")
    );

    cards.forEach((card, index) => {
        const caption = card.querySelector(".property-photo-caption");

        if (caption && card.dataset.loadError !== "true") {
            caption.textContent = `Fotografia ${index + 1}`;
        }

        const previousButton = card.querySelector(
            '[data-direction="-1"]'
        );

        const nextButton = card.querySelector(
            '[data-direction="1"]'
        );

        if (previousButton) {
            previousButton.disabled = index === 0;
        }

        if (nextButton) {
            nextButton.disabled = index === cards.length - 1;
        }
    });
}

// Carrega uma fotografia privada e atualiza seu cartão.
async function loadGalleryPhoto(image, photo, card, caption, coverButton, index) {
    try {
        const blob = await getPropertyImageBlob(image.path);
        const url = URL.createObjectURL(blob);

        photoUrls.push(url);
        photo.src = url;

    } catch (error) {
        console.error("Erro ao carregar fotografia:", error);

        photo.remove();
        caption.textContent =
            `Não foi possível carregar a fotografia ${index + 1}.`;

        card.dataset.loadError = "true";
        coverButton.disabled = true;
    }
}


 // Recupera as fotografias privadas e identifica a capa.
async function renderPhotoGallery(images = [], coverImage = null) {
    clearPhotoGallery();

    if (!Array.isArray(images) || images.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "Nenhuma fotografia cadastrada.";
        gallery.appendChild(emptyMessage);
        return;
    }

    // Compatibilidade com imóveis cadastrados antes do campo coverImage.
    const currentCover = images.some(image => image.path === coverImage)
        ? coverImage
        : images[0].path;

    // Prepara os downloads para execução em paralelo.
    const photoTasks = [];

    for (const [index, image] of images.entries()) {
        const card = document.createElement("div");
        card.className = "property-photo-card";

        const photo = document.createElement("img");
        photo.alt = `Fotografia ${index + 1} do imóvel`;
        photo.loading = "lazy";

        const caption = document.createElement("span");
        caption.className = "property-photo-caption";
        caption.textContent = `Fotografia ${index + 1}`;

        const isCover = image.path === currentCover;

        // Botão para definir a fotografia de capa.
        const coverButton = document.createElement("button");
        coverButton.type = "button";
        coverButton.className = "property-cover-button";
        coverButton.dataset.imagePath = image.path;

        if (isCover) {
            card.classList.add("is-cover");
            coverButton.textContent = "★ Fotografia de capa";
            coverButton.disabled = true;
        } else {
            coverButton.textContent = "Definir como capa";
            coverButton.disabled = savingCover || uploading;
        }

        coverButton.addEventListener("click", async () => {
            if (savingCover || uploading || deletingPhoto || movingPhoto) {
                return;
            }

            savingCover = true;
            coverButton.disabled = true;

            updatePhotoSelection();

            photosMessage.textContent = "Salvando fotografia de capa...";

            try {
                await setPropertyCoverImage(propertyId, image.path);

                // Atualiza os cartões sem baixar as imagens novamente.
                gallery.querySelectorAll(".property-photo-card").forEach(card => {
                    const button = card.querySelector(".property-cover-button");
                    const isCover = button.dataset.imagePath === image.path;

                    card.classList.toggle("is-cover", isCover);

                    button.textContent = isCover
                        ? "★ Fotografia de capa"
                        : "Definir como capa";

                    button.disabled = isCover;
                });

                photosMessage.textContent =
                    "Fotografia de capa atualizada com sucesso!";

            } catch (error) {
                console.error("Erro ao definir capa:", error);

                photosMessage.textContent =
                    "Não foi possível atualizar a fotografia de capa.";

            } finally {
                savingCover = false;

                gallery.querySelectorAll(".property-cover-button").forEach(button => {
                    const card = button.closest(".property-photo-card");

                    const isCover = card.classList.contains("is-cover");
                    const loadError = card.dataset.loadError === "true";

                    button.disabled = isCover || loadError;
                });

                updatePhotoSelection();
            }
        });

        // Botão para excluir uma fotografia.
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "property-delete-photo-button";
        deleteButton.textContent = "Excluir fotografia";

        
        deleteButton.addEventListener("click", async () => {
            if (deletingPhoto || uploading || savingCover || movingPhoto) return;

            const confirmed = await showConfirm({
                title: "Excluir fotografia",
                message: "Deseja realmente excluir esta fotografia? Essa ação não poderá ser desfeita.",
                variant: "danger",
                confirmText: "Excluir",
                cancelText: "Cancelar"
            });

            if (!confirmed) return;

            deletingPhoto = true;
            photosInput.disabled = true;

            updatePhotoSelection();

            // Bloqueia as ações enquanto a exclusão está acontecendo.
            gallery.querySelectorAll("button").forEach(button => {
                button.disabled = true;
            });

            photosMessage.textContent = "Excluindo fotografia...";

            let removedFromFirestore = false;

            try {
                // Remove o registro e recebe o caminho da nova capa.
                const result = await removePropertyImage(propertyId, image.path);
                removedFromFirestore = true;

                // Remove somente o cartão excluído, sem baixar as outras fotos.
                card.remove();

                // Libera a URL temporária da fotografia removida.
                const photoUrl = photo.src;

                if (photoUrl && photoUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(photoUrl);

                    photoUrls = photoUrls.filter(url => url !== photoUrl);
                }

                // Atualiza o destaque da capa, caso ela tenha sido excluída.
                gallery.querySelectorAll(".property-photo-card").forEach(item => {
                    const button = item.querySelector(".property-cover-button");

                    const isCover =
                        button.dataset.imagePath === result.coverImage;

                    item.classList.toggle("is-cover", isCover);

                    button.textContent = isCover
                        ? "★ Fotografia de capa"
                        : "Definir como capa";
                });

                // Atualiza a numeração e os botões de movimentação.
                updateGalleryOrder();

                // Exibe a mensagem de galeria vazia, se necessário.
                if (!gallery.querySelector(".property-photo-card")) {
                    const emptyMessage = document.createElement("p");
                    emptyMessage.textContent = "Nenhuma fotografia cadastrada.";
                    gallery.appendChild(emptyMessage);
                }

                // Exclui o arquivo físico do Firebase Storage.
                try {
                    await deletePropertyImage(image.path);

                    photosMessage.textContent =
                        "Fotografia excluída com sucesso!";

                } catch (storageError) {
                    console.error("Erro ao excluir arquivo do Storage:", {
                        propertyId,
                        imagePath: image.path,
                        error: storageError
                    });

                    photosMessage.textContent =
                        "Fotografia removida do cadastro, mas o arquivo não pôde ser excluído do armazenamento. Informe o responsável pela manutenção.";
                }

            } catch (error) {
                console.error("Erro ao excluir fotografia:", error);

                photosMessage.textContent =
                    "Não foi possível concluir a exclusão da fotografia.";

                // Se a gravação foi concluída, recupera a galeria do Firestore.
                if (removedFromFirestore) {
                    try {
                        const property = await getPropertyById(propertyId);

                        if (property) {
                            await renderPhotoGallery(
                                property.photos?.images,
                                property.photos?.coverImage
                            );
                        }
                    } catch (reloadError) {
                        console.error("Erro ao recuperar galeria:", reloadError);
                    }
                }

            } finally {
                deletingPhoto = false;
                photosInput.disabled = false;
                updatePhotoSelection();

                // Restaura os botões de capa e exclusão.
                gallery.querySelectorAll(".property-photo-card").forEach(item => {
                    const coverButton = item.querySelector(
                        ".property-cover-button"
                    );

                    const deleteButton = item.querySelector(
                        ".property-delete-photo-button"
                    );

                    if (coverButton) {
                        coverButton.disabled =
                            item.classList.contains("is-cover") ||
                            item.dataset.loadError === "true";
                    }

                    if (deleteButton) {
                        deleteButton.disabled = false;
                    }
                });

                updateGalleryOrder();
            }
        });


        // Controles de reordenação das fotografias.
        const moveControls = document.createElement("div");
        moveControls.className = "property-move-controls";

        const createMoveButton = (direction, label) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "property-move-button";
            button.dataset.direction = String(direction);
            button.textContent = label;

            // Impede movimentação além dos limites.
            button.disabled =
                (direction === -1 && index === 0) ||
                (direction === 1 && index === images.length - 1);

            button.addEventListener("click", async () => {
                if (movingPhoto || uploading || savingCover || deletingPhoto) {
                    return;
                }

                movingPhoto = true;
                photosInput.disabled = true;
                updatePhotoSelection();

                gallery.querySelectorAll("button").forEach(item => {
                    item.disabled = true;
                });

                photosMessage.textContent =
                    "Alterando ordem das fotografias...";

                try {
                    await movePropertyImage(propertyId, image.path, direction);

                    // Obtém os cartões na ordem atual.
                    const cards = Array.from(
                        gallery.querySelectorAll(".property-photo-card")
                    );

                    const currentIndex = cards.indexOf(card);
                    const newIndex = currentIndex + direction;

                    // Reorganiza o DOM sem baixar as fotografias novamente.
                    if (direction === -1) {
                        gallery.insertBefore(card, cards[newIndex]);
                    } else {
                        gallery.insertBefore(cards[newIndex], card);
                    }

                    updateGalleryOrder();

                    photosMessage.textContent =
                        "Ordem das fotografias atualizada com sucesso!";

                } catch (error) {
                    console.error("Erro ao reordenar fotografias:", error);

                    photosMessage.textContent =
                        "Não foi possível alterar a ordem das fotografias.";

                    // Recupera a ordem salva no Firestore.
                    try {
                        const property = await getPropertyById(propertyId);

                        if (property) {
                            await renderPhotoGallery(
                                property.photos?.images,
                                property.photos?.coverImage
                            );
                        }

                    } catch (reloadError) {
                        console.error(
                            "Erro ao atualizar galeria:",
                            reloadError
                        );
                    }

                } finally {
                    movingPhoto = false;
                    photosInput.disabled = false;
                    updatePhotoSelection();

                    gallery.querySelectorAll(".property-photo-card").forEach(card => {
                        const coverButton = card.querySelector(
                            ".property-cover-button"
                        );

                        const deleteButton = card.querySelector(
                            ".property-delete-photo-button"
                        );

                        if (coverButton) {
                            coverButton.disabled =
                                card.classList.contains("is-cover") ||
                                card.dataset.loadError === "true";
                        }

                        if (deleteButton) {
                            deleteButton.disabled = false;
                        }
                    });

                    updateGalleryOrder();
                }
            });

            return button;
        };

        const previousButton = createMoveButton(-1, "← Anterior");
        const nextButton = createMoveButton(1, "Próxima →");

        moveControls.append(previousButton, nextButton);

        // Monta o cartão antes de iniciar o download.
        card.append(
            photo,
            caption,
            moveControls,
            coverButton,
            deleteButton
        );

        gallery.appendChild(card);

        // Guarda a tarefa para executar depois, sem bloquear o for.
        photoTasks.push(() =>
            loadGalleryPhoto(
                image,
                photo,
                card,
                caption,
                coverButton,
                index
            )
        );
    }

    // Executa até quatro downloads simultaneamente.
    const MAX_CONCURRENT_DOWNLOADS = 4;

    for (let i = 0; i < photoTasks.length; i += MAX_CONCURRENT_DOWNLOADS) {
        const batch = photoTasks.slice(
            i,
            i + MAX_CONCURRENT_DOWNLOADS
        );

        await Promise.all(batch.map(task => task()));
    }
}


// Carrega o imóvel somente após a autorização administrativa.
async function initializePhotosPage() {
    if (!propertyId) {
        identification.textContent = "Imóvel não informado.";
        return;
    }

    try {
        const property = await getPropertyById(propertyId);

        if (!property) {
            identification.textContent = "Imóvel não encontrado.";
            return;
        }

        identification.textContent = property.title || "Imóvel sem título";

        if (!["draft", "hidden"].includes(property.status)) {

            identification.textContent +=
                " — Este imóvel não permite alterações nas fotografias.";

            return;
        }

        propertyLoaded = true;
        photosSection.hidden = false;

        updatePhotoSelection();

        // Carrega as fotografias registradas no Firestore.
        await renderPhotoGallery(
            property.photos?.images,
            property.photos?.coverImage
        );

        updatePhotoSelection();

        showFlashMessage();

    } catch (error) {
        console.error("Erro ao carregar imóvel:", error);

        identification.textContent =
            "Não foi possível carregar as informações do imóvel.";
    }
}

// Exclui todas as fotografias do imóvel.
async function deleteAllPhotos() {

    if (!propertyLoaded || uploading || savingCover ||
        deletingPhoto || movingPhoto) return;

    deletingPhoto = true;
    updatePhotoSelection();

    const confirmed = await showConfirm({
        title: "Excluir todas as fotografias",
        message:
            "Deseja realmente excluir todas as fotografias deste imóvel? " +
            "Essa ação não poderá ser desfeita.",
        variant: "danger",
        confirmText: "Excluir todas",
        cancelText: "Cancelar"
    });

    if (!confirmed) {
        deletingPhoto = false;
        updatePhotoSelection();
        return;
    }

    photosInput.disabled = true;

    gallery.querySelectorAll("button").forEach(button => {
        button.disabled = true;
    });

    photosMessage.textContent = "Excluindo fotografias...";

    try {

        // Remove os registros do Firestore.
        const paths = await removeAllPropertyImages(propertyId);

        await renderPhotoGallery([], null);

        let failed = 0;

        // Remove os arquivos físicos do Storage.
        for (const [index, path] of paths.entries()) {

            photosMessage.textContent =
                `Excluindo fotografia ${index + 1} de ${paths.length}...`;

            try {

                if (!path.startsWith(
                    `properties/${propertyId}/photos/`
                )) {
                    throw new Error("Caminho inválido.");
                }

                await deletePropertyImage(path);

            } catch (error) {

                if (error.code !== "storage/object-not-found") {

                    failed++;

                    console.error(
                        "Erro ao excluir fotografia:",
                        path,
                        error
                    );
                }
            }
        }

        photosMessage.textContent = failed === 0
            ? "Todas as fotografias foram excluídas com sucesso!"
            : `Galeria removida, mas ${failed} arquivo(s) não puderam ser excluídos do armazenamento. Informe o responsável pela manutenção.`;

    } catch (error) {

        console.error("Erro ao excluir fotografias:", error);

        photosMessage.textContent =
            "Não foi possível concluir a exclusão das fotografias.";

    } finally {

        deletingPhoto = false;
        photosInput.disabled = false;

        gallery.querySelectorAll(".property-photo-card").forEach(card => {

            const coverButton = card.querySelector(
                ".property-cover-button"
            );

            const deleteButton = card.querySelector(
                ".property-delete-photo-button"
            );

            coverButton.disabled =
                card.classList.contains("is-cover") ||
                card.dataset.loadError === "true";

            deleteButton.disabled = false;
        });

        updateGalleryOrder();
        updatePhotoSelection();
    }
}

// Envia as fotografias e registra os caminhos no Firestore.
async function uploadSelectedPhotos() {
    if (!propertyLoaded || uploading || savingCover || deletingPhoto || movingPhoto) return;

    const files = Array.from(photosInput.files);

    if (files.length === 0) return;

    uploading = true;
    photosInput.disabled = true;

    updatePhotoSelection();

    let uploaded = 0;

    try {
        for (const file of files) {
            photosMessage.textContent =
                `Enviando fotografia ${uploaded + 1} de ${files.length}...`;

            const image = await uploadPropertyImage(propertyId, file);

            try {
                await addPropertyImage(propertyId, image);

            } catch (error) {
                // Remove o arquivo se o registro no Firestore falhar.
                try {
                    await deletePropertyImage(image.path);

                } catch (cleanupError) {
                    console.error(
                        "Erro ao limpar fotografia:",
                        cleanupError
                    );
                }

                throw error;
            }

            uploaded++;
        }

        photosMessage.textContent =
            `${uploaded} fotografia(s) enviada(s) com sucesso!`;

        photosInput.value = "";

    } catch (error) {

        console.error("Erro ao enviar fotografias:", error);

        photosInput.value = "";

        photosMessage.textContent =
            `Falha no envio. ${uploaded} de ${files.length} fotografia(s) salva(s). Selecione novamente apenas as fotografias restantes.`;

    } finally {
        // Atualiza a galeria mesmo quando apenas parte do envio funcionou.
        try {
            const updatedProperty = await getPropertyById(propertyId);

            if (updatedProperty) {
                await renderPhotoGallery(updatedProperty.photos?.images, updatedProperty.photos?.coverImage);
            }
        } catch (error) {
            console.error("Erro ao atualizar galeria:", error);
        }

        uploading = false;
        photosInput.disabled = false;
        updatePhotoSelection();
    }
}

photosInput.addEventListener("change", updatePhotoSelection);
uploadButton.addEventListener("click", uploadSelectedPhotos);
deleteAllButton.addEventListener("click", deleteAllPhotos);
// Libera as URLs temporárias quando a página for fechada.
window.addEventListener("pagehide", clearPhotoGallery);

protectAdminPage(initializePhotosPage);

