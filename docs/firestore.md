# ImóvelPro — Modelagem do Firestore

**Data:** 08/12/2026  
**Situação:** proposta técnica consolidada para revisão; implementação e testes pendentes.

Complementa `docs/decisoes.md`. Não representa regras já implementadas.

## 1. Coleções

| Coleção | ID | Acesso pretendido |
|---|---|---|
| `admins` | UID do Authentication | Usuário autenticado lê sua própria autorização; nenhuma escrita pelo SDK cliente |
| `properties` | ID automático | Administradores ativos |
| `publicProperties` | Mesmo ID de `properties` | Leitura pública somente de anúncios elegíveis; escrita controlada |

Cada instalação possui projeto Firebase independente. Não armazenar credenciais em documentos ou no repositório.

### admins/{uid}

```javascript
{ active: true, role: "admin" }
```

`active` é booleano; `role` é string, inicialmente apenas `admin`. Autenticação não equivale a autorização. Verificar ambos nas regras do Firestore e Storage, não apenas na interface. Gerenciar permissões fora do painel inicialmente.

## 2. properties/{propertyId}

Exemplo ilustrativo de imóvel publicado. Datas são representadas por `Date` apenas no exemplo; na escrita real usar `serverTimestamp()` e armazenar timestamps do Firestore.

```javascript
const property = {
    title: "Casa com piscina",
    description: "Casa espaçosa com piscina e área de lazer.",
    type: "casa",
    subtype: null,
    purposes: ["venda", "aluguel"],
    salePrice: 750000,
    rentPrice: 3500,
    salePriceOnRequest: false,
    rentPriceOnRequest: false,
    saleStatus: "available",
    rentStatus: "available",
    status: "published",
    featured: true,
    characteristics: {
        bedrooms: 3, suites: 1, bathrooms: 2,
        halfBathrooms: 0, parkingSpaces: 2, rooms: null, floor: null
    },
    areas: { landArea: 300, builtArea: 180, privateArea: null },
    location: {
        city: "Botucatu", state: "SP", neighborhood: "Jardim Bom Pastor",
        street: "Rua Exemplo", number: "150", complement: null,
        zipCode: null, visibility: "neighborhood"
    },
    costs: { condominiumFee: 450, iptu: { amount: 1800, frequency: "annual" } },
    features: {
        property: ["Piscina", "Churrasqueira", "Ar-condicionado"],
        condominium: ["Portaria 24 horas", "Academia"],
        custom: ["Vista permanente para área verde"]
    },
    photos: {
        images: [
            { name: "fachada.webp", path: "properties/abc123/photos/fachada.webp" },
            { name: "piscina.webp", path: "properties/abc123/photos/piscina.webp" }
        ],
        coverImage: "properties/abc123/photos/fachada.webp"
    },
    createdAt: new Date(), updatedAt: new Date(), publishedAt: new Date(),
    createdBy: "admin123", updatedBy: "admin123"
};
```

### 2.1 Campos principais e valores iniciais

Proposta: manter estrutura previsível, mapas presentes, campos opcionais escalares com `null`, listas vazias e booleanos explícitos. Não usar `undefined`. Zero significa valor conhecido igual a zero.

| Campo | Tipo | Rascunho inicial | Publicação |
|---|---|---|---|
| title | string | obrigatório, não vazio | obrigatório |
| description | string | `""` | não vazia |
| type | string/null | null | casa, apartamento, terreno, comercial |
| subtype | string/null | null | obrigatório se comercial: sala, loja, galpao, predio, outros; null nos demais |
| purposes | array de strings | [] | venda e/ou aluguel, sem duplicatas |
| salePrice, rentPrice | number/null | null | valor positivo em reais ou sob consulta por finalidade |
| salePriceOnRequest, rentPriceOnRequest | boolean | false | true exige preço null |
| saleStatus, rentStatus | string/null | null | conforme finalidade |
| status | string | draft | published para divulgação |
| featured | boolean | false | opcional marcar destaque |

Valores monetários em reais, com até duas casas decimais; avaliar centavos inteiros se houver cálculos financeiros futuros. Finalidade ausente: preço e situação null, indicador sob consulta false. Finalidade selecionada inicia como available. Rascunho pode ter preço desconhecido sem marcar sob consulta; publicação exige decisão explícita. Não exibir preço sob consulta como zero; excluir de filtros específicos de preço, manter no catálogo geral.

### 2.2 Situações

- `status`: draft, published, hidden, archived.
- `saleStatus`: available, reserved, sold ou null.
- `rentStatus`: available, reserved, rented ou null.
- Publicamente elegível: published, venda não concluída e pelo menos uma finalidade disponível ou reservada. Venda concluída retira o anúncio inteiro. Aluguel concluído não impede venda.
- Documento público inclui apenas finalidades comercialmente elegíveis e respectivos preços/status. Ocultar e arquivar preservam cadastro e fotos. Destaque não substitui publicação.
- Definir transições e comportamento de reativação antes de implementar regras.

### 2.3 characteristics e areas

Todos os campos opcionais começam em null. Quantidades são inteiros não negativos; andar pode ser inteiro negativo (subsolo), decisão proposta. Áreas são números não negativos em m²; não confundir zero e ausência. Dormitórios incluem suítes; banheiros incluem banheiros das suítes, excluem lavabos. Validar suites <= bedrooms e suites <= bathrooms quando ambos conhecidos.

| Campo | Aplicação |
|---|---|
| bedrooms, suites | casa, apartamento |
| bathrooms, halfBathrooms, parkingSpaces | casa, apartamento, comercial (lavabos: proposta) |
| rooms | comercial |
| floor | apartamento, sala, loja, outros comerciais |
| landArea | casa, terreno, loja, galpao, predio, outros comerciais |
| builtArea | casa, loja, galpao, predio, outros comerciais |
| privateArea | apartamento, sala, loja, outros comerciais |

Campos não aplicáveis ficam null. Não apagar dados silenciosamente ao trocar tipo; definir confirmação e normalização ao salvar.

### 2.4 location

city, state, neighborhood, street, number, complement, zipCode: strings ou null. Cidade e UF obrigatórias para publicação; UF brasileira de duas letras. Número e CEP são strings para preservar formatos e zeros. `visibility` inicia em `neighborhood`; opções `full`, `neighborhood`, `hidden`. ViaCEP opcional por botão no admin, edição manual sempre possível; falhas não apagam dados existentes nem impedem salvar.

### 2.5 costs

`condominiumFee`: number/null, mensal. `iptu.amount`: number/null; `iptu.frequency`: monthly, annual ou null. Valor positivo exige frequência; desconhecido usa ambos null; zero conhecido pode usar frequência null (proposta). Valores não negativos. Aplicável a todos os tipos.

### 2.6 features

`property`, `condominium`, `custom`: arrays de strings, inicialmente vazios. Textos predefinidos em português, capitalização do catálogo, sem tradução por identificadores. Catálogo modular `js/data/featureCatalog.js`, categorias comuns e por tipo, condomínio separado. Evitar duplicatas dentro de cada lista. Personalizados são texto livre; renomear item do catálogo não altera automaticamente registros antigos. Renderizar conteúdo cadastrado como texto seguro, não HTML.

### 2.7 photos

`images`: array de objetos `{name: string, path: string}`, inicialmente vazio; `coverImage`: string/null, inicialmente null. Caminhos `properties/{propertyId}/photos/{uniqueName}.webp`. Ordem do array define galeria; capa independente e deve referenciar elemento existente. Ao excluir capa, selecionar primeira restante ou null. Publicação exige pelo menos uma foto válida. Upload múltiplo, WebP, menos de 5 MB por arquivo, sem limite comercial rígido, respeitando limite de documento Firestore de 1 MiB e cotas. Não armazenar binários no Firestore. Não usar URLs persistentes com token como mecanismo de privacidade. Validar acesso a cada arquivo; evitar liberar fotos ainda não publicadas de imóvel publicado. Remover metadados sensíveis das imagens e orientar sobre conteúdo visível.

### 2.8 Controle

| Campo | Tipo | Regra |
|---|---|---|
| createdAt | timestamp | criação, imutável |
| updatedAt | timestamp | criação e cada alteração |
| publishedAt | timestamp/null | null até primeira publicação, preservar depois |
| createdBy | string UID | criação, imutável |
| updatedBy | string UID | usuário responsável pela última alteração |

Usar `serverTimestamp()` e validar identidade e tempo nas regras (request.auth.uid e request.time). Não é histórico completo de auditoria. Não divulgar UIDs no catálogo.

## 3. publicProperties/{propertyId}

Projeção explícita por lista de campos permitidos; nunca copiar documento privado inteiro. Exemplo abreviado (demais campos públicos seguem os tipos do documento privado):

```javascript
{
    title: "Casa com piscina",
    description: "Casa espaçosa com piscina e área de lazer.",
    type: "casa", subtype: null,
    purposes: ["venda", "aluguel"],
    salePrice: 750000, rentPrice: 3500,
    salePriceOnRequest: false, rentPriceOnRequest: false,
    saleStatus: "available", rentStatus: "available",
    featured: true,
    characteristics: { bedrooms: 3, suites: 1, bathrooms: 2, halfBathrooms: 0, parkingSpaces: 2, rooms: null, floor: null },
    areas: { landArea: 300, builtArea: 180, privateArea: null },
    location: { visibility: "neighborhood", city: "Botucatu", state: "SP", neighborhood: "Jardim Bom Pastor" },
    costs: { condominiumFee: 450, iptu: { amount: 1800, frequency: "annual" } },
    features: { property: ["Piscina", "Churrasqueira", "Ar-condicionado"], condominium: ["Portaria 24 horas", "Academia"], custom: ["Vista permanente para área verde"] },
    photos: { images: [{ name: "fachada.webp", path: "properties/abc123/photos/fachada.webp" }, { name: "piscina.webp", path: "properties/abc123/photos/piscina.webp" }], coverImage: "properties/abc123/photos/fachada.webp" },
    publishedAt: new Date()
}
```

Não incluir status editorial, UIDs, datas administrativas ou campos privados. Existência da projeção representa elegibilidade, que deve ser garantida pelas regras/mecanismo de escrita. Finalidade não elegível: omitir seus campos comerciais na projeção (proposta). ID vem do snapshot, não precisa duplicar no documento.

| Visibilidade | Campos públicos de location |
|---|---|
| full | visibility, city, state, neighborhood, street, number, complement, zipCode |
| neighborhood | visibility, city, state, neighborhood |
| hidden | somente visibility |

Não enviar endereço oculto nem em filtros, mapas ou metadados. Descrição, diferenciais personalizados e fotos podem revelar endereço por conteúdo; orientar o corretor. Informações já divulgadas não podem ser recuperadas de visitantes que as copiaram.

## 4. Sincronização e segurança

### 4.1 Arquitetura híbrida

Utilizar Firebase SDK no cliente para operações simples e Cloud Functions para operações críticas que exigem validação, consistência e controle de privacidade.

- Cadastro e edição de rascunhos diretamente pelo Firestore, mediante regras de segurança.
- Upload de fotografias diretamente pelo Firebase Storage, mediante autorização.
- Publicação, atualização de imóveis publicados, ocultação e arquivamento por Cloud Functions.
- Exclusão definitiva coordenada pelo backend, com tratamento de falhas.
- Consulta ao catálogo público diretamente pelo Firestore.

### 4.2 Sincronização dos documentos

A coleção `properties` é a fonte de verdade.

A coleção `publicProperties` deve ser gerada exclusivamente pelo backend, utilizando uma lista explícita de campos autorizados.

Negar qualquer escrita direta em `publicProperties` pelo SDK cliente, inclusive para administradores.

Utilizar operações atômicas do Firestore para criar, atualizar ou remover a projeção pública juntamente com as alterações relevantes do documento privado.

As Cloud Functions devem verificar autenticação, autorização administrativa, validade dos dados e regras de negócio antes de executar operações.

Não utilizar triggers assíncronos isolados como mecanismo de revogação imediata da publicação ou da privacidade.

### 4.3 Segurança das fotografias

Storage e Firestore não compartilham transações. Implementar tratamento de falhas, limpeza de arquivos órfãos, exclusão em etapas e controle de acesso às fotografias.

Verificar autorização e vínculo de cada fotografia ao anúncio público. Alterações nas fotografias de imóveis publicados devem preservar a consistência entre os documentos.

Não utilizar URLs persistentes com token como mecanismo de privacidade.

### 4.4 Validação e testes

Validar as operações tanto na interface quanto nas regras de segurança ou no backend, conforme a responsabilidade de cada camada.

As Cloud Functions que utilizam Firebase Admin SDK devem implementar suas próprias verificações de autorização e validação, pois não estão sujeitas às regras de segurança do Firestore.

Testar concorrência, falhas parciais, alterações de visibilidade, publicação e retirada de anúncios.

Os detalhes de implementação, limites operacionais e estratégias de recuperação serão definidos e testados durante o desenvolvimento.

As regras atuais permanecem deny-all até a implementação e validação das novas regras.

## 5. Testes e integração

- Não autenticado e usuário sem autorização: negar acesso privado e escritas; administrador desativado também.
- Autorizações não podem ser alteradas pelo cliente; UID e timestamps não podem ser falsificados.
- Rascunho sem fotos permitido; publicação incompleta negada; capa inválida e tipos incorretos negados pelo mecanismo escolhido.
- Testar venda/aluguel simultâneos, reserva, venda concluída, aluguel concluído, ocultação e arquivamento.
- Testar os três níveis de privacidade, leitura direta, consultas e alterações de visibilidade; verificar fotos não publicadas e exclusão.
- Testar falhas de upload, exclusão e concorrência entre dispositivos.
- Adaptar front-end existente para IDs string, favoritos, mapas aninhados, filtros, preço sob consulta e renderização segura. Consultas compostas podem exigir índices; criar conforme consultas reais. Regras não são filtros.
- PWA administrativa online, sem cache persistente de dados privados; não habilitar persistência offline do Firestore no admin.
- Definir limites de texto/listas, validação de campos, transições, estratégia de sincronização, índices e testes no Emulator Suite antes de deploy. Confirmar compatibilidade Node/Java e projeto alvo.

## 6. Decisões para registrar em decisoes.md após aprovação

Diferenciais predefinidos em português; banheiros incluem suítes e excluem lavabos, dormitórios incluem suítes; lavabos como campo separado (confirmar); estrutura de mapas e campos de auditoria; indicadores explícitos de preço sob consulta; data de primeira publicação preservada. As demais propostas deste documento não são implementação concluída.
