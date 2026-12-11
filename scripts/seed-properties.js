import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { FieldValue } from "firebase-admin/firestore";
import { db, PROJECT_ID } from "./firebase-admin.js";

const COLLECTION = "properties";
const SEED_SOURCE = "imovelpro-test-seed";
const dryRun = process.argv.includes("--dry-run");

async function seedProperties() {

    // Impede a execução em outros projetos.
    if (PROJECT_ID !== "imovelpro-bdiniz") {
        throw new Error("Projeto Firebase não autorizado.");
    }

    // Carrega os imóveis fictícios do arquivo JSON.
    const file = new URL(
        "./data/test-properties.json",
        import.meta.url
    );

    const properties = JSON.parse(await readFile(file, "utf8"));

    // Valida os identificadores dos registros.
    const ids = new Set();

    for (const property of properties) {

        if (
            typeof property.id !== "string" ||
            !/^test-[a-z0-9-]+$/.test(property.id)
        ) {
            throw new Error(`ID de teste inválido: ${property.id}`);
        }

        if (ids.has(property.id)) {
            throw new Error(`ID duplicado: ${property.id}`);
        }

        ids.add(property.id);
    }

    console.log(`\nProjeto: ${PROJECT_ID}`);
    console.log(`Coleção: ${COLLECTION}`);
    console.log(`Imóveis de teste: ${properties.length}\n`);

    // Exibe os registros que serão processados.
    console.table(properties.map(property => ({
        id: property.id,
        titulo: property.title,
        situacao: property.status
    })));

    // Encerra sem gravar quando estiver em modo de simulação.
    if (dryRun) {
        console.log("\nSimulação concluída. Nenhum documento alterado.");
        return;
    }

    // Solicita confirmação antes de gravar.
    const terminal = createInterface({
        input: process.stdin,
        output: process.stdout
    });

    let answer;

    try {
        answer = await terminal.question(
            "\nDigite SIM para inserir os imóveis de teste: "
        );
    } finally {
        terminal.close();
    }

    if (answer.trim() !== "SIM") {
        console.log("Operação cancelada.");
        return;
    }

    // Insere os documentos em uma transação.
    const result = await db.runTransaction(async transaction => {

        const references = properties.map(property =>
            db.collection(COLLECTION).doc(property.id)
        );

        const snapshots = await transaction.getAll(...references);

        let created = 0;
        let skipped = 0;

        for (let i = 0; i < properties.length; i++) {

            const { id, ...data } = properties[i];
            const snapshot = snapshots[i];

            if (snapshot.exists) {

                // Protege documentos que não pertencem ao seeding.
                if (snapshot.data().seedSource !== SEED_SOURCE) {
                    throw new Error(`Conflito com documento existente: ${id}`);
                }

                skipped++;
                continue;
            }

            transaction.create(references[i], {
                ...data,
                isTestData: true,
                seedSource: SEED_SOURCE,
                createdAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp()
            });

            created++;
        }

        return { created, skipped };
    });

    console.log("\nSeeding concluído com sucesso!");
    console.log(`Imóveis inseridos: ${result.created}`);
    console.log(`Imóveis já existentes: ${result.skipped}`);
}

try {
    await seedProperties();
} catch (error) {
    console.error("\nErro no seeding:", error.message);
    process.exitCode = 1;
}