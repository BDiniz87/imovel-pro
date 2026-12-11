import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { db, PROJECT_ID } from "./firebase-admin.js";

const COLLECTION = "properties";
const SEED_SOURCE = "imovelpro-test-seed";
const dryRun = process.argv.includes("--dry-run");

// Identifica exclusivamente documentos criados pelo seeding.
function isSeedDocument(snapshot) {
    return snapshot.exists
        && snapshot.id.startsWith("test-")
        && snapshot.data().isTestData === true
        && snapshot.data().seedSource === SEED_SOURCE;
}

async function clearTestProperties() {

    if (PROJECT_ID !== "imovelpro-bdiniz") {
        throw new Error("Projeto Firebase não autorizado.");
    }

    const file = new URL(
        "./data/test-properties.json",
        import.meta.url
    );

    const properties = JSON.parse(await readFile(file, "utf8"));

    const ids = [...new Set(properties.map(property => property.id))];

    if (
        ids.length === 0 ||
        ids.some(id =>
            typeof id !== "string" ||
            !/^test-[a-z0-9-]+$/.test(id)
        )
    ) {
        throw new Error("Identificadores de teste inválidos.");
    }

    const references = ids.map(id =>
        db.collection(COLLECTION).doc(id)
    );

    const snapshots = await db.getAll(...references);
    const testDocuments = snapshots.filter(isSeedDocument);

    console.log(`\nProjeto: ${PROJECT_ID}`);
    console.log(`Coleção: ${COLLECTION}`);
    console.log(`Imóveis de teste encontrados: ${testDocuments.length}`);

    console.table(testDocuments.map(snapshot => ({
        id: snapshot.id,
        titulo: snapshot.data().title
    })));

    if (dryRun) {
        console.log("\nSimulação concluída. Nenhum documento excluído.");
        return;
    }

    if (testDocuments.length === 0) {
        console.log("Nenhum imóvel de teste para excluir.");
        return;
    }

    const terminal = createInterface({
        input: process.stdin,
        output: process.stdout
    });

    let answer;

    try {
        answer = await terminal.question(
            "\nDigite EXCLUIR para remover os imóveis de teste: "
        );
    } finally {
        terminal.close();
    }

    if (answer.trim() !== "EXCLUIR") {
        console.log("Operação cancelada.");
        return;
    }

    const deleted = await db.runTransaction(async transaction => {

        const currentSnapshots = await transaction.getAll(
            ...testDocuments.map(snapshot => snapshot.ref)
        );

        let count = 0;

        for (const snapshot of currentSnapshots) {

            if (!isSeedDocument(snapshot)) {
                throw new Error(
                    `Documento alterado ou não autorizado: ${snapshot.id}`
                );
            }

            transaction.delete(snapshot.ref);
            count++;
        }

        return count;
    });

    console.log(`\nImóveis de teste excluídos: ${deleted}`);
}

try {
    await clearTestProperties();
} catch (error) {
    console.error("\nErro na limpeza:", error.message);
    process.exitCode = 1;
}