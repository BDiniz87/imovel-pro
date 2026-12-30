# ImóvelPro — Registro de decisões

**Data de consolidação:** 30/11/2026  
**Última atualização:** 03/12/2026  
**Situação:** planejamento aprovado; infraestrutura Firebase inicial configurada; implementação administrativa pendente.

Este documento registra decisões de produto e arquitetura. Não representa uma lista de funcionalidades já implementadas. Atualizar quando uma decisão mudar, registrando o motivo no Git.

## 1. Objetivo e arquitetura

- Plataforma imobiliária reutilizável para corretores independentes e pequenas imobiliárias.
- Priorizar aprendizado, modularidade, responsividade, acessibilidade, segurança e manutenção simples.
- Preservar o front-end existente em HTML, CSS e JavaScript ES Modules, incluindo temas claro e escuro.
- Utilizar Firebase Authentication, Firestore e Storage; Firebase Hosting na versão comercial.
- Cada cliente terá instalação e projeto Firebase independentes. Não desenvolver SaaS multiempresa.
- Reaproveitar conceitos e componentes do Automóveis do Chiquinho após revisar sua adequação.
- Nome, identidade visual, hero, CRECI, contatos, redes sociais e região de atuação serão mantidos pelo desenvolvedor. Imóveis, fotos e destaques serão gerenciados pelo corretor.

## 2. Tipos e características

| Tipo        | Identificador |
|:------------|:--------------|
| Casa        | `casa`        |
| Apartamento | `apartamento` |
| Terreno     | `terreno`     |
| Comercial   | `comercial`   |

Subtipos comerciais: sala (`sala`), loja (`loja`), galpão (`galpao`), prédio (`predio`) e outros (`outros`). O campo `subtype` aplica-se inicialmente somente ao tipo comercial.

| Campo                         | Casa | Apartamento | Terreno | Comercial        |
|:------------------------------|:-----|:------------|:--------|:-----------------|
| Área do terreno               | Sim  | —           | Sim     | Conforme subtipo |
| Área construída               | Sim  | —           | —       | Conforme subtipo |
| Área privativa                | —    | Sim         | —       | Conforme subtipo |
| Dormitórios e suítes          | Sim  | Sim         | —       | —                |
| Banheiros e vagas             | Sim  | Sim         | —       | Sim              |
| Quantidade de salas (`rooms`) | —    | —           | —       | Sim              |
| Andar                         | —    | Sim         | —       | Conforme subtipo |
| Condomínio e IPTU             | Sim  | Sim         | Sim     | Sim              |

| Campo comercial                            | Sala | Loja | Galpão | Prédio | Outros |
|:-------------------------------------------|:-----|:-----|:-------|:-------|:-------|
| Área do terreno e construída               | —    | Sim  | Sim    | Sim    | Sim    |
| Área privativa                             | Sim  | Sim  | —      | —      | Sim    |
| Andar                                      | Sim  | Sim  | —      | —      | Sim    |
| Salas, banheiros, vagas, condomínio e IPTU | Sim  | Sim  | Sim    | Sim    | Sim    |

Campos disponíveis não são necessariamente obrigatórios. Distinguir ausência de informação de valor zero. Metragens em m²; condomínio mensal; periodicidade do IPTU deve ser identificada. Campos especializados podem ser informados na descrição.

Diferenciais: catálogo modular (`js/data/featureCatalog.js`, nome proposto), opções por tipo e categoria, itens personalizados e separação entre características privativas e do condomínio. Categorias incluem lazer, conforto, segurança, infraestrutura, área externa, condomínio, comercial e terreno.

## 3. Finalidade e valores

- Um cadastro pode atender venda e aluguel simultaneamente.
- Modelo proposto: `purposes` (array), `salePrice` e `rentPrice` independentes.
- Permitir preço sob consulta separadamente por finalidade. Não tratar preço desconhecido como zero; excluir esses imóveis de filtros específicos de preço, mantendo-os no catálogo geral.
- Adaptar cartões, filtros, ordenação e detalhes ao novo modelo.

## 4. Situação comercial e publicação

Separar situação comercial por finalidade (disponível, reservado, vendido ou alugado, conforme aplicável) do status editorial (rascunho, publicado, oculto, arquivado).

- Catálogo público: somente anúncios publicados com finalidade disponível ou reservada; indicar reserva.
- Imóvel alugado pode continuar disponível para venda.
- Venda concluída retira o anúncio inteiro do catálogo.
- Ocultar e arquivar preservam dados e fotografias; excluir definitivamente exige confirmação e limpeza dos arquivos.
- Publicação é uma ação explícita, com indicação dos requisitos faltantes.

## 5. Cadastro e validação

| Campo                                                        | Rascunho        | Publicação                 |
|:-------------------------------------------------------------|:----------------|:---------------------------|
| Título                                                       | Obrigatório     | Obrigatório                |
| Tipo e subtipo comercial aplicável                           | Opcional        | Obrigatório                |
| Finalidade                                                   | Opcional        | Pelo menos uma             |
| Preço ou sob consulta                                        | Opcional        | Por finalidade selecionada |
| Descrição                                                    | Opcional        | Obrigatório                |
| Cidade e estado                                              | Opcional        | Obrigatório                |
| Fotografias                                                  | Nenhuma exigida | Pelo menos uma             |
| Bairro, CEP, endereço, áreas, características e diferenciais | Opcional        | Opcional                   |

Salvar rascunhos no Firestore com identificadores automáticos, permitindo continuar em outro dispositivo. Separar cadastro de dados e gerenciamento de fotografias. Validação na interface e proteção efetiva nas regras de segurança; não confiar apenas no cliente.

## 6. Fotografias

- Sem limite de quantidade definido pela aplicação; permanecem cotas e limites da infraestrutura.
- Upload múltiplo, compressão e conversão WebP, tamanho inferior a 5 MB por arquivo após compressão.
- Seleção de capa independente da ordem, reordenação e exclusão individual.
- Página administrativa independente; armazenar no Firebase Storage.
- Excluir fotografias ao excluir definitivamente o imóvel.

## 7. Localização e privacidade

Três níveis: endereço completo; somente bairro e cidade (padrão); localização sob consulta. No último caso, não exibir mapa nem divulgar localização. Dados privados não devem ser enviados ao navegador público, inclusive por filtros ou consultas diretas. Separar os dados completos na coleção privada `properties` e os dados autorizados para divulgação na coleção `publicProperties`, utilizando o mesmo identificador do imóvel. O site público consultará somente `publicProperties`. A publicação, atualização e retirada do catálogo deverão manter as coleções consistentes; definir e testar as regras e o mecanismo de sincronização antes de liberar acesso público.

CEP, logradouro, número, complemento e bairro opcionais. Cidade e estado exigidos para publicação, mesmo quando ocultos do público.

ViaCEP incluído no MVP: consulta opcional por botão, apenas no cadastro administrativo, preenchimento editável, serviço modular (`js/services/cep.js`, nome proposto). Tempo de espera inicial sugerido de 5 segundos, ajustável. Tratar CEP inválido, inexistente, indisponibilidade e timeout sem apagar dados existentes. Cadastro manual, salvamento e publicação não dependem da API.

## 8. Painel e site público

Estrutura administrativa proposta: `admin/index.html`, `admin/painel.html`, `admin/cadastrar-imovel.html`, `admin/fotografias-imovel.html`.

Login e autorização administrativa segura; cadastro, edição, listagem, fotos, publicação, ocultação, arquivamento e exclusão. Priorizar uso no celular. A autenticação utilizará Firebase Authentication; a autorização exigirá documento `admins/{uid}` com `active: true` e `role: "admin"`. O usuário poderá consultar sua própria autorização; alterações de permissões não serão permitidas pelo painel inicialmente. As regras do Firestore e Storage deverão aplicar a autorização independentemente da interface.

Preservar identidade visual, favoritos, WhatsApp e navegação existentes. Integrar dados dinâmicos, adaptar filtros e ordenação, modernizar detalhes e galeria e oferecer Google Maps conforme privacidade. Revisar IDs de documentos, favoritos e renderização segura de conteúdo dinâmico.

## 9. Ambiente demonstrativo

O ImóvelPro será também vitrine comercial. Criar contas administrativas temporárias manualmente no Firebase, sem entregar acesso ao Console ou credenciais de infraestrutura. Não implementar perfil demo separado nem cadastro público inicialmente.

- Uma demonstração por vez; alterações de teste podem aparecer no catálogo público.
- Utilizar dados fictícios e orientar o corretor a não inserir dados confidenciais.
- Antes da demonstração, preservar documentos do Firestore e arquivos do Storage.
- Ao terminar, bloquear efetivamente o acesso administrativo, desativar a conta e revogar sessões antes de restaurar.
- Restaurar o estado original, removendo registros e arquivos de teste. Testar o procedimento antes da primeira demonstração.
- Scripts locais com Node.js e Firebase Admin SDK (`backup-demo.js` e `restore-demo.js`, nomes propostos), sem versionar credenciais ou backups privados.

## 10. Fora do MVP

- Operações administrativas offline e notificações push: fora do MVP. A instalação do painel como PWA integra a primeira versão comercial (seção 14).
- Estatísticas, preparação de publicações para Instagram, integração com portais, cadastro rural especializado e configurações institucionais pelo painel: evoluções possíveis.
- Geração de PDF: fora do planejamento.

## 11. Ordem de implementação

1.  Front-end público inicial — concluído.
2.  Planejamento e regras de negócio — concluído.
3.  Configuração Firebase — infraestrutura inicial e CLI configurados; SDK pendente.
4.  Estrutura Firestore, regras de segurança e testes iniciais.
5.  Integração do SDK, autenticação e autorização.
6.  Cadastro e edição.
7.  ViaCEP.
8.  Fotografias.
9.  Listagem administrativa.
10. Publicação e disponibilidade.
11. Integração pública.
12. Modernização dos detalhes.
13. Implementação da PWA administrativa.
14. Testes funcionais e de segurança.
15. Hospedagem, configuração do subdomínio e publicação.
16. Backup e restauração.
17. Preparação das demonstrações.

## 12. Método de trabalho e pendências técnicas

Implementar em etapas pequenas, explicar conceitos, propor exercícios, testar no computador e celular e realizar commits por funcionalidade. Atualizar a porcentagem de progresso somente após commits concluídos.

Ainda serão definidos o esquema definitivo de documentos, representação dos estados e preços, mecanismo de sincronização pública/privada, regras de segurança, consistência entre Firestore e Storage e detalhes dos scripts administrativos. Nomes de arquivos e campos propostos podem ser ajustados durante a implementação. Nenhuma alteração de código foi realizada na etapa de planejamento. A configuração local inicial do Firebase foi gerada em 03/12/2026; as regras funcionais e seus testes ainda estão pendentes.

## 13. Hospedagem e domínios

- A demonstração comercial do ImóvelPro utilizará o subdomínio `imovelpro.bdiniz.com.br`, vinculado à marca profissional do desenvolvedor.
- Hospedar no Firebase Hosting do projeto ImóvelPro, independente do projeto Firebase do portfólio `bdiniz.com.br`.
- Configurar os registros DNS no Registro.br conforme as instruções do Firebase Hosting e validar o certificado HTTPS antes da migração.
- Não é necessário registrar outro domínio para criar o subdomínio. Os custos de hospedagem e demais serviços Firebase dependem do plano e do consumo.
- Manter o endereço atual `https://bdiniz87.github.io/imovel-pro/` durante o desenvolvimento. Após validar a nova hospedagem, redirecionar o endereço antigo para `https://imovelpro.bdiniz.com.br/` e atualizar os links do portfólio.
- Cada cliente comercial terá sua própria instalação e projeto Firebase, preferencialmente com domínio próprio. O subdomínio do ImóvelPro permanecerá como vitrine e ambiente demonstrativo.
- A configuração do subdomínio será realizada na etapa de hospedagem e publicação; ainda não foi executada.

## 14. PWA administrativa

- Requisito da primeira versão comercial: painel instalável em dispositivos compatíveis, incluindo Android, iOS e Windows, com ícone próprio e janela independente quando suportado.
- Manifesto e Service Worker com escopo restrito ao diretório `admin/`; o site público não será instalável inicialmente.
- Operações administrativas exigirão conexão com a internet. Não implementar fila de alterações offline nem cache persistente de documentos privados, fotografias privadas ou respostas autenticadas. Recursos estáticos da interface poderão ser armazenados em cache.
- Preservar autenticação e autorização, inclusive após instalação, atualização e logout. Definir estratégia de atualização sem interromper cadastros em andamento.
- Testar instalação, atualização, perda de conexão, logout e revogação de acesso em dispositivos e navegadores compatíveis.

## 15. Infraestrutura Firebase

Configuração inicial realizada em 03/12/2026:

- Projeto `imovelpro-bdiniz`, independente dos demais projetos, associado à conta pessoal do desenvolvedor.
- Firebase Authentication configurado e autorização administrativa inicial cadastrada na coleção `admins`.
- Firestore `(default)` e bucket `imovelpro-bdiniz.firebasestorage.app` na região `southamerica-east1` (São Paulo).
- Plano Blaze ativo. Confirmar alertas de orçamento e acompanhar consumo; orçamento não é limite rígido de gastos.
- Storage com Soft Delete de 28 dias; versionamento de objetos desativado. Soft Delete não substitui uma estratégia de backup.
- Firebase CLI 15.38.1; configuração local inicial em `.firebaserc`, `firebase.json`, `firestore.rules`, `firestore.indexes.json` e `storage.rules`. Regras iniciais baixadas do console bloqueiam leituras e escritas dos SDKs clientes. Nenhum deploy de novas regras realizado nesta etapa.
- Versionar configurações e regras, sem credenciais privadas, arquivos de ambiente ou backups privados. Confirmar projeto e conta antes de cada deploy.
- Ambiente local utiliza Node.js 26.4.0; foi observado aviso de incompatibilidade da dependência `superstatic`. Avaliar migração para Node.js 24 LTS antes de etapas que dependam dessa compatibilidade.
- SDK, regras funcionais, testes, estratégia de backup do Firestore e hospedagem definitiva permanecem pendentes.

## Reaproveitamento de componentes e arquitetura administrativa — 09/12/2026

O painel administrativo do Automóveis do Chiquinho será a principal referência visual, estrutural e funcional para o desenvolvimento do painel do ImóvelPro.

Priorizar o reaproveitamento de soluções já utilizadas e validadas, adaptando-as às necessidades do mercado imobiliário.

### Automóveis do Chiquinho

- Estrutura visual e navegação administrativa.
- Autenticação e autorização.
- Listagem, cadastro e edição de anúncios.
- Gerenciamento, compressão e ordenação de fotografias.
- Catálogo modular de diferenciais.
- Validação de formulários e tratamento de operações administrativas.

### Listas & Tarefas

Reaproveitar os componentes reutilizáveis de interface:

- `js/components/modal.js`
- `js/components/toast.js`
- Funções utilitárias aplicáveis de `js/utils.js`.
- Estilos CSS correspondentes, adaptados à identidade visual e aos temas do ImóvelPro.

Preservar acessibilidade, responsividade, modularização e segurança na renderização de conteúdo.

### Arquitetura e modelagem

Adotar arquitetura híbrida, utilizando Firebase SDK para operações simples e Cloud Functions para operações críticas de publicação, sincronização e privacidade.

A modelagem técnica do Firestore será mantida em `docs/firestore.md`.

Manter os diferenciais predefinidos em português, seguindo a abordagem utilizada no Automóveis do Chiquinho.

Utilizar indicadores explícitos para preços sob consulta, campos de controle administrativo e preservação da data da primeira publicação.

Separar lavabos dos banheiros. Dormitórios incluem suítes, e banheiros incluem os banheiros das suítes, mas não os lavabos.

Permitir andares negativos para representar subsolos e utilizar `null` para informações opcionais desconhecidas ou não aplicáveis.

O reaproveitamento de código não impede melhorias técnicas quando necessárias. Evitar refatorações e abstrações sem benefícios concretos.
## Ambiente de desenvolvimento e identidade administrativa — 09/12/2026

### Ambiente de desenvolvimento

- Manter o Node.js 26.4.0 no ambiente local enquanto não houver problemas de compatibilidade.
- Utilizar uma versão oficialmente suportada pelo Firebase para o runtime das Cloud Functions.
- Utilizar o Firebase JavaScript SDK 13.4.0 via CDN, mantendo a mesma versão em todos os imports.
- Utilizar a região `southamerica-east1` para as futuras Cloud Functions.
- Realizar o desenvolvimento e os testes funcionais diretamente no projeto Firebase `imovelpro-bdiniz`, utilizando dados fictícios.
- Adiar a configuração do Firebase Emulator Suite para a etapa de revisão de segurança do painel administrativo, antes da disponibilização comercial.
- Implementar regras de segurança progressivamente, sem utilizar permissões excessivas para facilitar o desenvolvimento.

### Identidade visual administrativa

- Utilizar exclusivamente o tema claro no painel administrativo, incluindo login e futura PWA.
- Preservar os temas claro e escuro no site público.
- Permitir a personalização independente da identidade visual do painel administrativo.
- Centralizar os estilos e variáveis administrativas em `css/admin/admin.css`.
- Priorizar produtividade, simplicidade, responsividade e acessibilidade.

### Autenticação administrativa

- Centralizar a inicialização dos serviços Firebase em `js/services/firebase.js`.
- Centralizar a autorização e a proteção das páginas em `js/admin/authGuard.js`.
- Consultar a autorização administrativa diretamente no servidor com `getDocFromServer()`.
- Exibir o conteúdo administrativo somente após a validação da sessão e da autorização.
- Manter a proteção efetiva dos dados nas regras de segurança e nas validações do backend.

Os testes funcionais iniciais de autenticação foram concluídos com sucesso. Os testes de acesso indevido e a revisão completa das regras de segurança permanecem pendentes.
## Estrutura visual e componentes administrativos — 09/12/2026

- Painel administrativo com identidade visual própria, personalizável
  conforme o cliente.
- Utilizar tema claro no ambiente administrativo, sem necessidade
  de implementar tema escuro nesta versão.
- Centralizar os estilos administrativos compartilhados em
  `css/admin/admin.css`.
- Reaproveitar os componentes de modais e toasts do Listas & Tarefas,
  adaptados à identidade visual do ImóvelPro.
- Padronizar os modais com ícone SVG alinhado ao título,
  botão de fechamento e ações no rodapé.
- Utilizar modais de confirmação, exclusão e preenchimento.
- Utilizar toasts de sucesso, erro, atenção e informação.
- Priorizar esses componentes em vez de alert(), confirm() e prompt()
  nativos do navegador.
- Manter a opção de visualizar o site público no painel administrativo.

Testes funcionais e visuais dos componentes realizados com sucesso
no ambiente local.
## 11/12/2026 — Listagem administrativa e ferramentas de desenvolvimento

### Gerenciamento de imóveis

- Implementada a página administrativa `admin/imoveis.html`.
- Integração com a coleção privada `properties` do Firestore.
- Componente reutilizável para os cards administrativos.
- Pesquisa por título, bairro e cidade, desconsiderando acentos e diferenças entre maiúsculas e minúsculas.
- Filtros combinados por tipo, finalidade e situação.
- Filtro padrão "Em carteira", que exclui imóveis arquivados.
- Filtro "Todas", que inclui todas as situações.
- Limpeza dos filtros com retorno à configuração padrão.
- Tratamento de carregamento, erros e ausência de resultados.
- Suporte à venda e ao aluguel simultâneos, preços sob consulta e rascunhos incompletos.
- Layout responsivo validado em desktop e dispositivo móvel simulado.

Os botões de gerenciamento permanecem desabilitados até a implementação das respectivas funcionalidades.

### Ferramentas de desenvolvimento

- Instalação do Google Cloud CLI.
- Autenticação administrativa utilizando Application Default Credentials (ADC).
- Firebase Admin SDK instalado em ambiente Node.js isolado na pasta `scripts`.
- Criação de scripts de conexão, inserção e exclusão de imóveis fictícios.
- Identificação dos registros de teste por IDs específicos e campos de controle.
- Confirmação obrigatória para operações de gravação e exclusão.
- Suporte ao modo de simulação.
- Inserção idempotente e operações realizadas em transações.
- Testes de conexão, inserção, exclusão e reinserção concluídos com sucesso.
- Instruções de utilização documentadas em `scripts/README.md`.

Os scripts administrativos não deverão integrar os arquivos publicados na hospedagem.

### Pendências

- Cadastro e edição de imóveis.
- Gerenciamento de fotografias e miniaturas.
- Implementação das ações dos cards administrativos.
- Exigir a restauração de imóveis arquivados antes de permitir sua publicação.
- Validação das regras de publicação e sincronização com a coleção pública.
- Remoção dos registros fictícios antes da disponibilização comercial.

## 17/12/2026 — Cadastro de imóveis e simplificação das regras de segurança

- Cadastro de rascunhos integrado ao Firestore, com IDs automáticos e metadados de auditoria.
- Priorizar regras de segurança simples, seguindo a abordagem do Automóveis do Chiquinho.
- Concentrar nas regras do Firestore a autorização, a integridade estrutural básica, a proteção dos metadados e o controle das operações permitidas.
- Manter as validações de negócio no formulário e, nas operações críticas, no backend, evitando duplicação desnecessária.
- A exatidão das informações imobiliárias cadastradas é responsabilidade do corretor.
- Configurado o Firebase Emulator Suite para Firestore e Storage.
- Testes automatizados: 147 de validação e 10 de segurança aprovados.
- Priorizar implementações em blocos maiores e reaproveitar soluções já validadas em outros projetos.
- Após o cadastro, redirecionar para a página de fotografias. A publicação será realizada pela listagem administrativa.
- Temporariamente, o cadastro redireciona para a listagem.
- Implementar toast de sucesso na página de destino, utilizando sessionStorage.
- Revisar a segurança das novas operações conforme forem implementadas.

## 18/12/2026 — Edição de imóveis

- Reutilização do formulário de cadastro para edição.
- Identificação do imóvel pelo ID na URL.
- Preservação das fotografias e dos metadados de criação.
- Edição de rascunhos e imóveis ocultos habilitada.
- Edição de imóveis publicados será integrada à sincronização da coleção pública.
- Componente reutilizável de mensagens entre páginas utilizando sessionStorage.
- Regras de segurança simplificadas com proteção dos campos administrativos.
- 147 testes de validação e 15 testes de segurança aprovados.
- Testes funcionais de cadastro e edição concluídos.

## Gerenciamento de fotografias — 18/12/2026

### Decisões e funcionalidades implementadas

- Página administrativa exclusiva para gerenciamento de fotografias.
- Redirecionamento automático para fotografias após o cadastro de um novo imóvel.
- Retorno à listagem após a edição de um imóvel existente.
- Fotografias opcionais durante o cadastro do rascunho.
- Upload de múltiplas imagens sem limite fixo de quantidade.
- Redimensionamento para até 1600 × 1200 pixels, preservando a proporção.
- Compressão em WebP com qualidade de 82%.
- Limite inferior a 5 MB por arquivo após a compressão.
- Definição automática da primeira fotografia como capa.
- Alteração manual da capa e reordenação das fotografias.
- Exclusão individual e coletiva com modal de confirmação.
- Atualização transacional dos registros de fotografias no Firestore.
- Exclusão dos arquivos correspondentes no Firebase Storage.
- Tratamento de falhas parciais na exclusão dos arquivos.
- Carregamento de imagens privadas por Blob e URLs temporárias.
- Liberação das URLs temporárias para reduzir o consumo de memória.
- Gerenciamento de fotografias restrito a administradores e imóveis em rascunho ou ocultos.
- Configuração do CORS versionada no arquivo cors.json.

### Validação

- Regras do Firestore e Storage testadas nos emuladores e publicadas.
- Testes funcionais concluídos com sucesso.
- Exclusão dos arquivos confirmada no Firebase Storage.
- Responsividade validada.

### Pendências

- Exibir a fotografia de capa nos cards da listagem administrativa.
- Implementar arquivamento, restauração e exclusão definitiva.
- Implementar publicação e retirada do site.
- Adicionar o domínio definitivo à configuração do CORS.

## Miniaturas na listagem administrativa — 19/12/2026

- Exibição da fotografia de capa nos cards administrativos.
- Carregamento sob demanda utilizando IntersectionObserver.
- Cache em memória para evitar downloads repetidos durante a aplicação dos filtros.
- Reutilização das fotografias comprimidas em WebP, sem gerar arquivos adicionais.
- Manutenção do ícone SVG para imóveis sem fotografias ou com falha de carregamento.
- Dimensões de 100 × 80 px no desktop e 80 × 72 px no mobile.
- Nenhuma alteração nas regras de segurança do Firebase.
- Testes funcionais e responsividade validados com sucesso.

## Arquivamento e restauração — 19/12/2026

- Implementação das Cloud Functions de segunda geração.
- Runtime Node.js 24, ES Modules e região southamerica-east1.
- Arquivamento permitido para rascunhos, ocultos e publicados.
- Restauração com retorno à situação oculto.
- Preservação dos dados cadastrais e fotografias.
- Remoção transacional do documento da coleção publicProperties.
- Validação de autenticação e autorização no backend.
- Reutilização dos modais e toasts existentes.
- Delegação de eventos na listagem administrativa.
- Retenção de artefatos de implantação por um dia.
- Auditoria de dependências sem vulnerabilidades identificadas.
- Cinco testes automatizados aprovados.
- Deploy e testes funcionais concluídos com sucesso.
- Nenhuma alteração nas regras do Firestore ou Storage.

### Exclusão definitiva de imóveis

- Implementada através da Cloud Function `deleteProperty`.
- Permitida para imóveis em rascunho, ocultos e arquivados.
- Imóveis publicados devem ser retirados do site antes da exclusão.
- Exige confirmação do administrador através de modal.
- Remove os documentos das coleções privada e pública.
- Remove todas as fotografias do imóvel, incluindo arquivos órfãos.
- Utiliza o status `deleting` para bloquear alterações durante a exclusão.
- Permite retomar exclusões interrompidas.
- Mantém o arquivamento como alternativa não destrutiva.
- Testes automatizados e manuais aprovados.

Ponto de monitoramento:
- Identificado um caso isolado de arquivo órfão durante os
  testes de exclusão individual de fotografias.
- Investigar caso o problema volte a ocorrer.

## Proteção contra alterações não salvas — 19/12/2026

- Proteção aplicada aos formulários de cadastro e edição.
- Comparação entre o estado inicial e o estado atual do formulário.
- Monitoramento dos campos, comodidades e diferenciais personalizados.
- Modal personalizado ao clicar em Voltar aos imóveis ou Cancelar.
- Aviso nativo do navegador através do evento beforeunload.
- Bloqueio da navegação interna durante o salvamento.
- Liberação da navegação após o salvamento bem-sucedido.
- Reaproveitamento da abordagem utilizada no Automóveis do Chiquinho.
- Testes funcionais concluídos com sucesso.

## Melhoria futura — Paginação administrativa

- Avaliar a implementação durante a revisão final do painel.
- Considerar inicialmente 20 imóveis por página.
- Preservar a integração com os filtros e a pesquisa.
- Avaliar paginação diretamente no Firestore caso o volume de imóveis justifique essa necessidade.
- Manter o carregamento de fotografias de capa sob demanda.

### Publicação e ocultação de imóveis

- Publicação e ocultação realizadas por Cloud Function.
- Validação das informações obrigatórias antes da publicação.
- Verificação da existência das fotografias no Storage.
- Separação entre os dados administrativos (properties)
  e os dados públicos (publicProperties).
- Respeito aos níveis de privacidade do endereço.
- Preservação da data da primeira publicação.
- Preservação dos dados e fotografias ao retirar um imóvel do site.
- Exibição das pendências de publicação em modal.
- Edição de dados e fotografias restrita a imóveis em
  rascunho ou ocultos.
- Testes automatizados e manuais realizados com sucesso.

Melhoria futura:

- Avaliar a edição de imóveis publicados sem a necessidade
  de retirá-los temporariamente do catálogo, garantindo
  a consistência dos dados e a privacidade das informações.

  ## Acesso público às fotografias — 21/12/2026

- Leitura pública da coleção publicProperties.
- Escrita na coleção pública restrita ao backend.
- Fotografias disponibilizadas pela Cloud Function getPublicPropertyImage.
- Verificação da publicação do imóvel e da associação da fotografia à galeria pública.
- Bloqueio de novas consultas às fotografias de imóveis ocultos ou arquivados.
- Preservação das regras de acesso privado ao Storage.
- Respostas HTTP sem armazenamento em cache.
- Manutenção da compressão das fotografias em WebP.
- 24 testes automatizados de Cloud Functions aprovados.
- Deploy e testes de acesso anônimo concluídos com sucesso.
- Tempo médio de 429 ms nas quatro requisições posteriores à primeira.
- Monitorar custos, latência e cold starts após a integração do catálogo público.

## Melhorias de usabilidade administrativa — 21/12/2026

- Atualização individual dos cards após publicação, ocultação,
  arquivamento, restauração e exclusão.
- Redução das consultas ao Firestore.
- Preservação dos filtros durante as operações administrativas.
- Preservação da posição de rolagem durante atualizações individuais.
- Armazenamento temporário dos filtros, pesquisa e posição
  de rolagem utilizando sessionStorage.
- Restauração do estado da listagem ao retornar da edição
  ou do gerenciamento de fotografias.
- Manutenção dos modais e toasts existentes.
- Testes funcionais concluídos com sucesso.
## Integração do catálogo público com o Firebase — 21/12/2026

- Criação do serviço publicProperties.js para consulta dos imóveis publicados.
- Utilização exclusiva da coleção publicProperties pelo catálogo público.
- Integração das fotografias através da Cloud Function getPublicPropertyImage.
- Criação de um componente reutilizável para os cards de imóveis.
- Centralização dos filtros e critérios de ordenação.
- Integração da página inicial e do catálogo de compra e aluguel.
- Filtragem e ordenação local dos imóveis, evitando consultas adicionais ao Firestore.
- Integração da página de detalhes do imóvel.
- Suporte à venda e ao aluguel simultâneos e ao preço sob consulta.
- Respeito aos níveis de privacidade do endereço.
- Exibição dinâmica de características, áreas, custos, comodidades e diferenciais.
- Galeria com fotografia de capa prioritária e carregamento preguiçoso das miniaturas.
- Adequação dos identificadores dos favoritos ao Firestore.
- Preservação das funcionalidades de compartilhamento e contato por WhatsApp.
- Tratamento dos estados de carregamento, erro e imóvel indisponível.
- Utilização de textContent para renderização dos dados cadastrados.
- Validação funcional e visual realizada no ambiente local.

### Pendências da integração

- Integrar a página de favoritos ao Firebase.
- Remover os dados estáticos e módulos que se tornarem obsoletos.
- Realizar testes integrados do catálogo público.

### Melhorias previstas na revisão do frontend

- Redirecionar a busca da página inicial para Comprar ou Alugar,
  preservando os filtros selecionados.
- Atualizar automaticamente os resultados ao modificar os filtros.
- Padronizar a apresentação dos preços e o alinhamento dos cards.
- Revisar a hierarquia visual da página de detalhes.
- Aprimorar a galeria com navegação por setas, gestos e tela cheia.
- Padronizar os ícones utilizando SVG.
- Melhorar a apresentação das características e comodidades.
- Avaliar a acessibilidade do botão de contato no celular.
- Avaliar miniaturas otimizadas, latência e custos das fotografias.
- Revisar responsividade, acessibilidade e consistência dos temas.

As melhorias visuais serão realizadas após a conclusão da
integração das páginas públicas, evitando retrabalho.

## Integração dos favoritos e limpeza do catálogo — 22/12/2026

- Integração da página de favoritos com a coleção publicProperties.
- Persistência dos identificadores de imóveis favoritos no localStorage.
- Consulta individual dos imóveis favoritos, sem carregar todo o catálogo.
- Consultas paralelas utilizando Promise.all.
- Reutilização do componente publicPropertyCard.js.
- Remoção individual dos cards sem novas consultas ao Firestore.
- Preservação dos favoritos de imóveis temporariamente indisponíveis.
- Possibilidade de remover os favoritos indisponíveis.
- Tratamento dos estados de carregamento, erro e lista vazia.
- Testes funcionais dos favoritos concluídos com sucesso.

### Limpeza técnica

- Remoção dos dados fictícios do catálogo.
- Remoção dos módulos antigos de cards e filtragem.
- Remoção das fotografias fictícias não utilizadas.
- Preservação das imagens institucionais.
- Verificação das referências aos arquivos removidos.
- Conclusão da integração das páginas públicas ao Firebase.

### Próxima etapa

- Revisão visual e funcional do frontend público.
- Preservação da arquitetura modular e das regras de negócio.
- Aprimoramento da experiência de navegação em computadores e celulares.

## Revisão da página inicial — 22/12/2026

### Pesquisa de imóveis

- Redirecionamento da busca inicial para o catálogo de compra ou aluguel.
- Preservação dos filtros através de parâmetros na URL.
- Restauração dos filtros ao carregar o catálogo.
- Atualização da URL ao aplicar ou limpar filtros.
- Separação entre os imóveis em destaque e os resultados de pesquisa.
- Remoção da ordenação e dos filtros da seção de destaques.

### Carrossel de imóveis em destaque

- Substituição da paginação inicial por carrossel responsivo.
- Desenvolvimento de módulo reutilizável em JavaScript puro.
- Utilização de CSS Scroll Snap, sem bibliotecas externas.
- Exibição simultânea de quatro, três, dois ou um imóvel,
  conforme a largura da tela.
- Reprodução automática com intervalo de seis segundos.
- Navegação manual por setas, teclado e gestos.
- Controle de pausa e retomada da reprodução.
- Respeito à preferência de movimento reduzido.
- Ocultação dos controles quando não houver necessidade de rolagem.
- Reutilização dos cards existentes, sem novas consultas ao
  Firestore durante a movimentação.

### Responsividade

- Compactação do hero em dispositivos móveis.
- Adaptação do formulário para duas colunas em celulares.
- Utilização de uma coluna em telas inferiores a 360 px.
- Melhoria do contraste do link do catálogo no tema escuro.
- Testes funcionais e visuais em diferentes resoluções,
  incluindo telas de 320 px.

### Pendências da revisão pública

- Padronização visual dos cards e preços.
- Substituição dos emojis por ícones SVG.
- Aprimoramento da página de detalhes e da galeria.
- Revisão das demais páginas públicas.

## Revisão funcional dos filtros do catálogo

### Filtros automáticos

- Aplicação automática dos filtros de tipo, cidade, bairro e preço.
- Atualização dos bairros conforme a cidade selecionada.
- Remoção do botão Buscar imóveis no catálogo.
- Preservação do botão Buscar na página inicial.
- Utilização de debounce de 200 ms no slider de preço.
- Aplicação imediata ao concluir a movimentação do slider.
- Atualização dos parâmetros da URL sem recarregar a página.
- Retorno à primeira página da paginação ao alterar os filtros.
- Filtragem em memória, sem novas consultas ao Firestore.

### Slider de preço dinâmico

- Cálculo do limite conforme o maior preço dos imóveis publicados.
- Configuração independente para venda e aluguel.
- Intervalos de R$ 50.000 para venda e R$ 250 para aluguel.
- Reserva da última posição para a opção Sem limite.
- Inclusão dos imóveis com preço sob consulta quando não há
  restrição de preço.
- Reutilização da função getPublicPriceConfig na página inicial
  e no catálogo.

### Validação

- Testes funcionais concluídos com sucesso.
- Preservação dos filtros existentes na URL.
- Nenhuma alteração necessária na infraestrutura do Firebase.

## Centralização do layout público

- Criação do módulo reutilizável header.js.
- Criação do inicializador publicLayout.js.
- Centralização da inicialização do header e do footer.
- Remoção das estruturas duplicadas nas seis páginas públicas.
- Utilização do config.js para o nome da marca no cabeçalho.
- Identificação da página ativa através de atributos data-page
  e data-nav.
- Identificação da finalidade do catálogo pela URL.
- Preservação dos módulos independentes de menu, tema e favoritos.
- Melhoria da acessibilidade do menu mobile.
- Inicialização do layout independente dos módulos de consulta
  ao Firebase.
- Preservação da identidade visual e da responsividade.
- Testes de sintaxe e testes funcionais concluídos com sucesso.
- Nenhuma dependência externa adicionada.

### Revisão visual dos cards públicos

- Substituição dos emojis por ícones SVG reutilizáveis.
- Centralização dos ícones no módulo propertyIcons.js.
- Seleção das áreas e características conforme o tipo
  e subtipo do imóvel.
- Destaque para as áreas do terreno, construída e privativa.
- Organização das características em duas colunas com CSS Grid.
- Utilização de uma porta entreaberta como ícone de suíte.
- Padronização das fotografias na proporção 4:3.
- Reorganização da apresentação dos preços.
- Reutilização dos cards na página inicial, catálogo e favoritos.
- Compatibilidade com os temas claro e escuro.
- Nenhuma alteração na estrutura de dados do Firestore.

### Galeria de fotografias nos cards públicos

- Criação do módulo reutilizável propertyCardGallery.js.
- Navegação manual por setas e gestos no celular.
- Navegação circular entre as fotografias.
- Exibição da fotografia de capa em primeiro lugar.
- Carregamento das demais fotografias sob demanda.
- Reutilização dos elementos das fotografias já visitadas.
- Contador de fotografias.
- Ocultação dos controles em imóveis com fotografia única.
- Preservação da segurança das fotografias públicas.
- Ausência de reprodução automática e dependências externas.
- Integração com a página inicial, catálogo e favoritos.

### Revisão do seletor de tema

- Substituição dos emojis de sol e lua por SVGs coloridos.
- Preservação da aparência dos ícones originais.
- Padronização dos ícones entre dispositivos.
- Centralização da lógica de atualização do tema.
- Preservação da preferência do usuário no localStorage.
- Área clicável de 44 x 44 pixels.
- Melhoria da acessibilidade do botão.
- Nenhuma dependência externa adicionada.

## Galeria de fotografias na página de detalhes

Decisões implementadas em 28/12/2026:

- Galeria responsiva com miniaturas verticais no desktop
  e horizontais em dispositivos móveis.
- Preservação da proporção original das fotografias.
- Carregamento sob demanda das miniaturas com
  IntersectionObserver.
- Reaproveitamento das imagens carregadas em memória
  durante a permanência na página.
- Compartilhamento das requisições entre fotografia
  principal, miniaturas e visualizador ampliado.
- Liberação dos recursos temporários ao sair da página,
  respeitando o cache de navegação do navegador.
- Visualizador ampliado utilizando o elemento HTML dialog.
- Fundo escuro no visualizador, independentemente
  do tema selecionado no site.
- Navegação circular por setas, teclado e gestos.
- Zoom de até 4x, com ampliação inicial de 2,5x.
- Zoom por gesto de pinça em dispositivos móveis.
- Deslocamento da fotografia ampliada.
- Restauração do zoom ao trocar de fotografia ou
  fechar o visualizador.
- Zoom realizado localmente, sem novas requisições
  de fotografias ao servidor.

Separação de responsabilidades:

- propertyGallery.js: carregamento, cache e miniaturas.
- propertyLightbox.js: visualizador e navegação.
- propertyLightboxGestures.js: zoom e gestos.
- propertyLightbox.css: apresentação do visualizador.

A implementação utiliza como referência a experiência
obtida no projeto Automóveis do Chiquinho, adaptada à
arquitetura modular do ImóvelPro.

## Modernização das características na página de detalhes

Decisões implementadas em 29/12/2026:

- Reutilização dos ícones SVG dos cards públicos.
- Inclusão de ícones específicos para lavabos e andar.
- Separação visual entre áreas e características do imóvel.
- Maior destaque para as áreas do terreno, construída e privativa.
- Reutilização da função formatArea do módulo formatters.js.
- Extração da seleção e renderização das informações para
  propertyDetailsFeatures.js.
- Ocultação automática de grupos sem informações disponíveis.
- Preservação de características com valor zero.
- Apresentação do andar zero como Térreo.
- Layout responsivo compatível com os temas claro e escuro.
- Remoção das regras CSS antigas e redundantes.

### Melhorias planejadas

- Refinamento da apresentação dos preços.
- Aproximação dos custos adicionais aos preços.
- Botão de WhatsApp próximo aos preços, mantendo também
  o botão ao final da página.
- Mapa de localização respeitando a visibilidade do endereço.
- Carregamento do mapa sob demanda.
- Open Graph individual por imóvel antes da publicação comercial.

## Refinamento do bloco comercial do imóvel

Decisões implementadas em 29/12/2026:

- Redução do tamanho dos preços na página de detalhes.
- Separação visual entre finalidade, valor e periodicidade.
- Criação da função reutilizável formatCurrencyCompact.
- Exibição de centavos somente quando necessários.
- Preservação dos preços sob consulta e selos de reserva.
- Reposicionamento dos custos adicionais próximo aos preços.
- Preservação da periodicidade mensal ou anual do IPTU.
- Inclusão de um botão de WhatsApp próximo aos preços.
- Manutenção do botão de WhatsApp ao final da página.
- Reutilização da lógica de contato nos dois botões.
- Preservação do comportamento demonstrativo.
- Layout responsivo para o bloco comercial.
- Remoção dos estilos antigos de preços.
- Nenhuma alteração na infraestrutura do Firebase.

## Refinamento das comodidades e descrição do imóvel

Decisões implementadas em 29/12/2026:

- Substituição dos bullets tradicionais por SVGs de confirmação.
- Reutilização do módulo propertyIcons.js.
- Utilização da cor de destaque do tema nos SVGs.
- Padronização dos títulos e espaçamentos das seções.
- Remoção de itens vazios, inválidos e duplicados.
- Ocultação automática de grupos sem informações.
- Melhoria da legibilidade de descrições extensas.
- Preservação das quebras de linha cadastradas pelo corretor.
- Compatibilidade com os temas claro e escuro.
- Nenhuma dependência externa ou leitura adicional do Firestore.

## 29/12/2026 — Localização dos imóveis no Google Maps

Implementada a visualização da localização dos imóveis
utilizando a Google Maps Embed API.

Decisões:

- Utilizar a Maps Embed API, atualmente gratuita e sem
  limite de requisições.
- Utilizar chave de API exclusiva, restrita ao serviço
  Maps Embed API e aos sites autorizados.
- Centralizar a configuração em js/config.js.
- Carregar o mapa somente mediante solicitação do visitante.
- Disponibilizar link externo para o Google Maps.
- Respeitar as configurações de visibilidade existentes:
  - full: endereço público, sem complemento.
  - neighborhood: localização aproximada do bairro.
  - hidden: não exibir a seção de localização.
- Utilizar somente os dados públicos do imóvel.
- Não realizar leituras adicionais no Firestore.
- Não adicionar dependências, coordenadas geográficas
  ou novos campos ao painel administrativo.
- Manter o link externo disponível mesmo sem chave de API.

Testes responsivos confirmaram que o iframe ocupa
corretamente as dimensões do painel. Foi identificada
uma provável falha de escala no emulador do Chrome.

Pendências para publicação:

- Autorizar o domínio oficial na chave da API.
- Validar a visualização em dispositivos móveis reais.

## 30/12/2026 — Preparação de publicações para redes sociais

- Inclusão do gerador de legendas e links no escopo da primeira versão comercial, antes da paginação administrativa e da PWA.
- Reaproveitar a experiência do Automóveis do Chiquinho, sem novas APIs.
- Consultar exclusivamente a coleção publicProperties após a autorização administrativa.
- Gerar legenda editável com finalidades públicas, preços, custos, características, áreas, descrição, comodidades, diferenciais e hashtags.
- Utilizar somente bairro, cidade e estado autorizados para divulgação; não inserir rua, número, complemento ou CEP automaticamente na legenda.
- Orientar o corretor a revisar o texto livre antes de compartilhar.
- Gerar links HTTPS para o domínio público configurado em siteConfig.site.publicBaseUrl, com parâmetros UTM de Instagram Stories.
- Manter contador de caracteres, confirmação antes de substituir texto e cópia com feedback.
- Páginas Sobre e Contato aprovadas para a base demonstrativa; personalizar para cada cliente.
- Paginação administrativa passa a anteceder imediatamente a implementação da PWA.

## Aprimoramento dos cards administrativos — 30/12/2026

- Indicação visual dos imóveis marcados como destaque.
- Exibição independente das situações comerciais de venda e aluguel.
- Indicadores para disponível, reservado, vendido e alugado.
- Padronização dos preços com formatCurrencyCompact.
- Exibição da periodicidade mensal dos aluguéis.
- Acesso direto ao anúncio publicado em uma nova aba.
- Aprimoramento da organização dos indicadores no celular.
- Remoção de regras CSS redundantes.
- Nenhuma consulta adicional ao Firestore.
- Nenhuma alteração nas regras de negócio ou na infraestrutura.