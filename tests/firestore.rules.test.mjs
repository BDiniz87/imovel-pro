import { readFileSync } from 'node:fs';
import { test, before, after } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import {
    doc,
    setDoc,
    getDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
    collection,
    getDocs
} from 'firebase/firestore';

const projectId = 'demo-imovelpro';
let env;
let admin, inactive, visitor, anonymous;

before(async () => {
    if (!process.env.FIRESTORE_EMULATOR_HOST) {
        throw new Error('Execute os testes pelo Firebase Emulator Suite.');
    }
    env = await initializeTestEnvironment({
        projectId,
        firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') }
    });
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async context => {
        const db = context.firestore();
        await setDoc(doc(db, 'admins', 'admin'), { active: true, role: 'admin' });
        await setDoc(doc(db, 'admins', 'inactive'), { active: false, role: 'admin' });
    });
    admin = env.authenticatedContext('admin').firestore();
    inactive = env.authenticatedContext('inactive').firestore();
    visitor = env.authenticatedContext('visitor').firestore();
    anonymous = env.unauthenticatedContext().firestore();
});
after(async () => { if (env) await env.cleanup(); });

function draft(uid = 'admin') {
    return {
        title: 'Casa de teste', description: '', type: null, subtype: null,
        purposes: [], salePrice: null, rentPrice: null,
        salePriceOnRequest: false, rentPriceOnRequest: false,
        saleStatus: null, rentStatus: null, status: 'draft', featured: false,
        characteristics: { bedrooms: null, suites: null, bathrooms: null, halfBathrooms: null, parkingSpaces: null, rooms: null, floor: null },
        areas: { landArea: null, builtArea: null, privateArea: null },
        location: { city: null, state: null, neighborhood: null, street: null, number: null, complement: null, zipCode: null, visibility: 'neighborhood' },
        costs: { condominiumFee: null, iptu: { amount: null, frequency: null } },
        features: { property: [], condominium: [], custom: [] },
        photos: { images: [], coverImage: null },
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(), publishedAt: null,
        createdBy: uid, updatedBy: uid
    };
}
function completeDraft() {
    const data = draft();
    return { ...data, title: 'Casa com piscina', description: 'Casa espaçosa.', type: 'casa',
        purposes: ['venda', 'aluguel'], salePrice: 750000, rentPrice: 3500,
        saleStatus: 'available', rentStatus: 'available', featured: true,
        characteristics: { ...data.characteristics, bedrooms: 3, suites: 1, bathrooms: 2, halfBathrooms: 1, parkingSpaces: 2 },
        areas: { landArea: 300.5, builtArea: 180.75, privateArea: null },
        location: { ...data.location, city: 'Botucatu', state: 'SP', neighborhood: 'Jardim Bom Pastor' },
        costs: { condominiumFee: 450, iptu: { amount: 1800, frequency: 'annual' } },
        features: { property: ['Piscina', 'Churrasqueira'], condominium: ['Academia', 'Portaria 24 horas'], custom: ['Vista permanente para área verde'] }
    };
}
const save = (db, id, data) => setDoc(doc(db, 'properties', id), data);

test('Administrador cria rascunho simples', async () => {
    await assertSucceeds(save(admin, 'simple', draft()));
});
test('Administrador cria rascunho completo', async () => {
    await assertSucceeds(save(admin, 'complete', completeDraft()));
});
test('Preço sob consulta permitido', async () => {
    await assertSucceeds(save(admin, 'on-request', { ...completeDraft(), salePrice: null, salePriceOnRequest: true }));
});
test('Sem autorização: criação e leitura negadas', async () => {
    for (const [db, uid] of [[anonymous, 'anonymous'], [visitor, 'visitor'], [inactive, 'inactive']]) {
        await assertFails(save(db, `denied-${uid}`, draft(uid)));
        await assertFails(getDoc(doc(db, 'properties', 'simple')));
    }
});
test('Administrador pode ler imóvel privado', async () => {
    await assertSucceeds(getDoc(doc(admin, 'properties', 'simple')));
});
test('Metadados falsificados são negados', async () => {
    await assertFails(save(admin, 'fake-uid', { ...draft(), createdBy: 'other' }));
    await assertFails(save(admin, 'fake-time', { ...draft(), createdAt: new Date(0) }));
});
test('Publicação e fotos iniciais indevidas são negadas', async () => {
    await assertFails(save(admin, 'published', { ...draft(), status: 'published' }));
    await assertFails(save(admin, 'photos', { ...draft(), photos: { images: [{name: 'x', path: 'x'}], coverImage: 'x' } }));
});
test('Estrutura principal inválida é negada', async () => {
    await assertFails(save(admin, 'bad-map', { ...draft(), location: 'endereço' }));
    await assertFails(save(admin, 'extra-key', { ...draft(), extra: true }));
});
test('Administrador pode editar um rascunho', async () => {

    await assertSucceeds(
        updateDoc(doc(admin, 'properties', 'simple'), {
            title: 'Imóvel atualizado',
            updatedAt: serverTimestamp(),
            updatedBy: 'admin'
        })
    );
});

test('Edição sem autorização é negada', async () => {

    for (const db of [anonymous, visitor, inactive]) {

        await assertFails(
            updateDoc(doc(db, 'properties', 'simple'), {
                title: 'Alteração indevida',
                updatedAt: serverTimestamp(),
                updatedBy: 'admin'
            })
        );
    }
});

test('Campos protegidos não podem ser alterados', async () => {

    const changes = [
        { status: 'published' },
        { createdBy: 'other' },
        { createdAt: new Date(0) },
        { publishedAt: serverTimestamp() },
        { photos: { images: [], coverImage: 'indevida' } },
        { updatedBy: 'other' },
        { updatedAt: new Date(0) },
        { extra: true }
    ];

    for (const change of changes) {

        await assertFails(
            updateDoc(doc(admin, 'properties', 'simple'), {
                updatedAt: serverTimestamp(),
                updatedBy: 'admin',
                ...change
            })
        );
    }
});

test('Imóveis ocultos podem ser editados', async () => {

    await env.withSecurityRulesDisabled(async context => {

        await setDoc(
            doc(context.firestore(), 'properties', 'hidden'),
            { ...completeDraft(), status: 'hidden' }
        );
    });

    await assertSucceeds(
        updateDoc(doc(admin, 'properties', 'hidden'), {
            title: 'Imóvel oculto atualizado',
            updatedAt: serverTimestamp(),
            updatedBy: 'admin'
        })
    );
});

test('Imóveis publicados e arquivados não podem ser editados diretamente', async () => {

    for (const status of ['published', 'archived']) {

        const id = `protected-${status}`;

        await env.withSecurityRulesDisabled(async context => {

            await setDoc(
                doc(context.firestore(), 'properties', id),
                { ...completeDraft(), status }
            );
        });

        await assertFails(
            updateDoc(doc(admin, 'properties', id), {
                title: 'Alteração indevida',
                updatedAt: serverTimestamp(),
                updatedBy: 'admin'
            })
        );
    }
});

test('Exclusão direta continua bloqueada', async () => {

    await assertFails(
        deleteDoc(doc(admin, 'properties', 'simple'))
    );
});
test('Coleção pública e permissões não podem ser alteradas pelo cliente', async () => {
    await assertFails(setDoc(doc(admin, 'publicProperties', 'simple'), { title: 'Teste' }));
    await assertFails(setDoc(doc(admin, 'admins', 'visitor'), { active: true, role: 'admin' }));
});

test('Visitantes podem consultar anúncios públicos', async () => {

    // Simula um anúncio criado pelo backend.
    await env.withSecurityRulesDisabled(async context => {

        await setDoc(
            doc(context.firestore(), 'publicProperties', 'public-test'),
            {
                title: 'Casa publicada'
            }
        );

    });

    // Permite consultar um imóvel individual.
    await assertSucceeds(
        getDoc(doc(anonymous, 'publicProperties', 'public-test'))
    );

    // Permite consultar o catálogo completo.
    await assertSucceeds(
        getDocs(collection(anonymous, 'publicProperties'))
    );

    // Impede consultar a coleção administrativa.
    await assertFails(
        getDocs(collection(anonymous, 'properties'))
    );

});

test('Clientes não podem modificar anúncios públicos', async () => {

    for (const db of [admin, inactive, visitor, anonymous]) {

        const propertyRef = doc(
            db,
            'publicProperties',
            'public-test'
        );

        await assertFails(
            updateDoc(propertyRef, {
                title: 'Alteração indevida'
            })
        );

        await assertFails(
            deleteDoc(propertyRef)
        );

        await assertFails(
            setDoc(
                doc(db, 'publicProperties', 'unauthorized'),
                {
                    title: 'Publicação indevida'
                }
            )
        );

    }

});