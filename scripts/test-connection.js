import { db, PROJECT_ID } from "./firebase-admin.js";

console.log(`Projeto Firebase: ${PROJECT_ID}`);

try {

    // Consulta até um documento da coleção de imóveis.
    const snapshot = await db
        .collection("properties")
        .limit(1)
        .get();

    console.log("Conexão com o Firestore realizada com sucesso!");
    console.log(`Documentos encontrados: ${snapshot.size}`);

} catch (error) {

    console.error("Erro ao conectar com o Firestore:");
    console.error(error.message);

    process.exitCode = 1;
}