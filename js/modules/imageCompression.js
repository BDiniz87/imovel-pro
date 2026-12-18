const MAX_WIDTH = 1600;
const MAX_HEIGHT = 1200;
const IMAGE_QUALITY = 0.82;

// Converte o conteúdo do canvas em um arquivo Blob.
function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) {
                resolve(blob);
            } else {
                reject(new Error("Não foi possível comprimir a imagem."));
            }
        }, type, quality);
    });
}

// Carrega a imagem selecionada pelo usuário.
async function loadImage(file) {
    const url = URL.createObjectURL(file);
    const image = new Image();

    try {
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = () => reject(
                new Error("Não foi possível abrir a imagem.")
            );

            image.src = url;
        });

        return image;
    } finally {
        URL.revokeObjectURL(url);
    }
}

// Redimensiona e comprime a fotografia.
export async function compressImage(file) {
    if (!(file instanceof File)) {
        throw new Error("Arquivo inválido.");
    }

    if (!file.type.startsWith("image/")) {
        throw new Error("Selecione um arquivo de imagem.");
    }

    const image = await loadImage(file);

    // Calcula as dimensões sem distorcer a imagem.
    const scale = Math.min(
        MAX_WIDTH / image.width,
        MAX_HEIGHT / image.height,
        1
    );

    const width = Math.round(image.width * scale);
    const height = Math.round(image.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("Não foi possível processar a imagem.");
    }

    context.drawImage(image, 0, 0, width, height);

    // Utiliza WebP para reduzir o tamanho das fotografias.
    const blob = await canvasToBlob(
        canvas,
        "image/webp",
        IMAGE_QUALITY
    );

    return new File(
        [blob],
        `${crypto.randomUUID()}.webp`,
        { type: "image/webp" }
    );
}
