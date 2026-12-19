import { mkdir, copyFile } from "node:fs/promises";

// Arquivos compartilhados entre o front-end e o backend.
const sharedFiles = [
    "modules/propertyValidator.js",
    "data/featureCatalog.js"
];

for (const file of sharedFiles) {

    const source = new URL(`../js/${file}`, import.meta.url);

    const destination = new URL(
        `../functions/shared/${file}`,
        import.meta.url
    );

    await mkdir(new URL("./", destination), {
        recursive: true
    });

    await copyFile(source, destination);

    console.info(`Sincronizado: ${file}`);

}