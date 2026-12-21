import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

// Entrega somente fotografias vinculadas a anúncios públicos.
export async function servePublicPropertyImage(request, response) {

    // Evita armazenar a resposta em caches HTTP.
    response.set("Cache-Control", "private, no-store");

    response.set("X-Content-Type-Options", "nosniff");

    // Permite somente consultas.
    if (request.method !== "GET") {

        response.set("Allow", "GET");

        return response.status(405).send("Método não permitido.");

    }

    const { propertyId, fileName } = request.query;

    // Valida os parâmetros recebidos.
    if (
        typeof propertyId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,150}$/.test(propertyId) ||
        typeof fileName !== "string" ||
        !/^[a-zA-Z0-9-]{1,150}\.webp$/.test(fileName)
    ) {

        return response.status(400).send("Parâmetros inválidos.");

    }

    const path = `properties/${propertyId}/photos/${fileName}`;

    try {

        // Consulta exclusivamente a coleção pública.
        const snapshot = await getFirestore()
            .collection("publicProperties")
            .doc(propertyId)
            .get();

        if (!snapshot.exists) {

            return response.status(404).send(
                "Fotografia indisponível."
            );

        }

        const property = snapshot.data();

        // Confirma que a fotografia pertence à galeria pública.
        if (
            !Array.isArray(property.photoPaths) ||
            !property.photoPaths.includes(path)
        ) {

            return response.status(404).send(
                "Fotografia indisponível."
            );

        }

        // Recupera o conteúdo do arquivo sem gerar URL com token.
        const [image] = await getStorage()
            .bucket()
            .file(path)
            .download();

        response.set("Content-Type", "image/webp");

        return response.status(200).send(image);

    } catch (error) {

        // Trata arquivos que não existem mais no Storage.
        if (String(error.code) === "404") {

            return response.status(404).send(
                "Fotografia indisponível."
            );

        }

        console.error("Erro ao consultar fotografia pública:", error);

        return response.status(500).send(
            "Não foi possível carregar a fotografia."
        );

    }

}