# ImóvelPro --- Registro de decisões

**Data de consolidação:** 30/11/2026\
**Situação:** planejamento aprovado; implementação administrativa pendente.

Este documento registra decisões de produto e arquitetura. Não representa uma lista de funcionalidades já implementadas. Atualizar quando uma decisão mudar, registrando o motivo no Git.

## 1. Objetivo e arquitetura

-   Plataforma imobiliária reutilizável para corretores independentes e pequenas imobiliárias.
-   Priorizar aprendizado, modularidade, responsividade, acessibilidade, segurança e manutenção simples.
-   Preservar o front-end existente em HTML, CSS e JavaScript ES Modules, incluindo temas claro e escuro.
-   Utilizar Firebase Authentication, Firestore e Storage; Firebase Hosting na versão comercial.
-   Cada cliente terá instalação e projeto Firebase independentes. Não desenvolver SaaS multiempresa.
-   Reaproveitar conceitos e componentes do Automóveis do Chiquinho após revisar sua adequação.
-   Nome, identidade visual, hero, CRECI, contatos, redes sociais e região de atuação serão mantidos pelo desenvolvedor. Imóveis, fotos e destaques serão gerenciados pelo corretor.

## 2. Tipos e características

  Tipo          Identificador
  ------------- ---------------
  Casa          `casa`
  Apartamento   `apartamento`
  Terreno       `terreno`
  Comercial     `comercial`

Subtipos comerciais: sala (`sala`), loja (`loja`), galpão (`galpao`), prédio (`predio`) e outros (`outros`). O campo `subtype` aplica-se inicialmente somente ao tipo comercial.

  Campo                           Casa   Apartamento   Terreno   Comercial
  ------------------------------- ------ ------------- --------- ------------------
  Área do terreno                 Sim    ---           Sim       Conforme subtipo
  Área construída                 Sim    ---           ---       Conforme subtipo
  Área privativa                  ---    Sim           ---       Conforme subtipo
  Dormitórios e suítes            Sim    Sim           ---       ---
  Banheiros e vagas               Sim    Sim           ---       Sim
  Quantidade de salas (`rooms`)   ---    ---           ---       Sim
  Andar                           ---    Sim           ---       Conforme subtipo
  Condomínio e IPTU               Sim    Sim           Sim       Sim

  --------------------------------------------------------------------------------------------------------
  Campo comercial                              Sala        Loja        Galpão      Prédio      Outros
  -------------------------------------------- ----------- ----------- ----------- ----------- -----------
  Área do terreno e construída                 ---         Sim         Sim         Sim         Sim

  Área privativa                               Sim         Sim         ---         ---         Sim

  Andar                                        Sim         Sim         ---         ---         Sim

  Salas, banheiros, vagas, condomínio e IPTU   Sim         Sim         Sim         Sim         Sim
  --------------------------------------------------------------------------------------------------------

Campos disponíveis não são necessariamente obrigatórios. Distinguir ausência de informação de valor zero. Metragens em m²; condomínio mensal; periodicidade do IPTU deve ser identificada. Campos especializados podem ser informados na descrição.

Diferenciais: catálogo modular (`js/data/featureCatalog.js`, nome proposto), opções por tipo e categoria, itens personalizados e separação entre características privativas e do condomínio. Categorias incluem lazer, conforto, segurança, infraestrutura, área externa, condomínio, comercial e terreno.

## 3. Finalidade e valores

-   Um cadastro pode atender venda e aluguel simultaneamente.
-   Modelo proposto: `purposes` (array), `salePrice` e `rentPrice` independentes.
-   Permitir preço sob consulta separadamente por finalidade. Não tratar preço desconhecido como zero; excluir esses imóveis de filtros específicos de preço, mantendo-os no catálogo geral.
-   Adaptar cartões, filtros, ordenação e detalhes ao novo modelo.

## 4. Situação comercial e publicação

Separar situação comercial por finalidade (disponível, reservado, vendido ou alugado, conforme aplicável) do status editorial (rascunho, publicado, oculto, arquivado).

-   Catálogo público: somente anúncios publicados com finalidade disponível ou reservada; indicar reserva.
-   Imóvel alugado pode continuar disponível para venda.
-   Venda concluída retira o anúncio inteiro do catálogo.
-   Ocultar e arquivar preservam dados e fotografias; excluir definitivamente exige confirmação e limpeza dos arquivos.
-   Publicação é uma ação explícita, com indicação dos requisitos faltantes.

## 5. Cadastro e validação

  -------------------------------------------------------------------------------------------------------------------
  Campo                                                          Rascunho                Publicação
  -------------------------------------------------------------- ----------------------- ----------------------------
  Título                                                         Obrigatório             Obrigatório

  Tipo e subtipo comercial aplicável                             Opcional                Obrigatório

  Finalidade                                                     Opcional                Pelo menos uma

  Preço ou sob consulta                                          Opcional                Por finalidade selecionada

  Descrição                                                      Opcional                Obrigatório

  Cidade e estado                                                Opcional                Obrigatório

  Fotografias                                                    Nenhuma exigida         Pelo menos uma

  Bairro, CEP, endereço, áreas, características e diferenciais   Opcional                Opcional
  -------------------------------------------------------------------------------------------------------------------

Salvar rascunhos no Firestore com identificadores automáticos, permitindo continuar em outro dispositivo. Separar cadastro de dados e gerenciamento de fotografias. Validação na interface e proteção efetiva nas regras de segurança; não confiar apenas no cliente.

## 6. Fotografias

-   Sem limite de quantidade definido pela aplicação; permanecem cotas e limites da infraestrutura.
-   Upload múltiplo, compressão e conversão WebP, tamanho inferior a 5 MB por arquivo após compressão.
-   Seleção de capa independente da ordem, reordenação e exclusão individual.
-   Página administrativa independente; armazenar no Firebase Storage.
-   Excluir fotografias ao excluir definitivamente o imóvel.

## 7. Localização e privacidade

Três níveis: endereço completo; somente bairro e cidade (padrão); localização sob consulta. No último caso, não exibir mapa nem divulgar localização. Dados privados não devem ser enviados ao navegador público, inclusive por filtros ou consultas diretas. Definir separação entre dados públicos e privados na implementação do Firestore.

CEP, logradouro, número, complemento e bairro opcionais. Cidade e estado exigidos para publicação, mesmo quando ocultos do público.

ViaCEP incluído no MVP: consulta opcional por botão, apenas no cadastro administrativo, preenchimento editável, serviço modular (`js/services/cep.js`, nome proposto). Tempo de espera inicial sugerido de 5 segundos, ajustável. Tratar CEP inválido, inexistente, indisponibilidade e timeout sem apagar dados existentes. Cadastro manual, salvamento e publicação não dependem da API.

## 8. Painel e site público

Estrutura administrativa proposta: `admin/index.html`, `admin/painel.html`, `admin/cadastrar-imovel.html`, `admin/fotografias-imovel.html`.

Login e autorização administrativa segura; cadastro, edição, listagem, fotos, publicação, ocultação, arquivamento e exclusão. Priorizar uso no celular.

Preservar identidade visual, favoritos, WhatsApp e navegação existentes. Integrar dados dinâmicos, adaptar filtros e ordenação, modernizar detalhes e galeria e oferecer Google Maps conforme privacidade. Revisar IDs de documentos, favoritos e renderização segura de conteúdo dinâmico.

## 9. Ambiente demonstrativo

O ImóvelPro será também vitrine comercial. Criar contas administrativas temporárias manualmente no Firebase, sem entregar acesso ao Console ou credenciais de infraestrutura. Não implementar perfil demo separado nem cadastro público inicialmente.

-   Uma demonstração por vez; alterações de teste podem aparecer no catálogo público.
-   Utilizar dados fictícios e orientar o corretor a não inserir dados confidenciais.
-   Antes da demonstração, preservar documentos do Firestore e arquivos do Storage.
-   Ao terminar, bloquear efetivamente o acesso administrativo, desativar a conta e revogar sessões antes de restaurar.
-   Restaurar o estado original, removendo registros e arquivos de teste. Testar o procedimento antes da primeira demonstração.
-   Scripts locais com Node.js e Firebase Admin SDK (`backup-demo.js` e `restore-demo.js`, nomes propostos), sem versionar credenciais ou backups privados.

## 10. Fora do MVP

-   PWA e acesso offline seletivo: avaliar demanda; não há compromisso de implementação.
-   Estatísticas, preparação de publicações para Instagram, integração com portais, cadastro rural especializado e configurações institucionais pelo painel: evoluções possíveis.
-   Geração de PDF: fora do planejamento.

## 11. Ordem de implementação

1.  Front-end público inicial --- concluído.
2.  Planejamento e regras de negócio --- concluído.
3.  Configuração Firebase.
4.  Autenticação e autorização.
5.  Estrutura Firestore e regras de segurança.
6.  Cadastro e edição.
7.  ViaCEP.
8.  Fotografias.
9.  Listagem administrativa.
10. Publicação e disponibilidade.
11. Integração pública.
12. Modernização dos detalhes.
13. Testes funcionais e de segurança.
14. Hospedagem, configuração do subdomínio e publicação.
15. Backup e restauração.
16. Preparação das demonstrações.

## 12. Método de trabalho e pendências técnicas

Implementar em etapas pequenas, explicar conceitos, propor exercícios, testar no computador e celular e realizar commits por funcionalidade. Atualizar a porcentagem de progresso somente após commits concluídos.

Ainda serão definidos o esquema definitivo de documentos, representação dos estados e preços, separação pública/privada, regras de segurança, consistência entre Firestore e Storage e detalhes dos scripts administrativos. Nomes de arquivos e campos propostos podem ser ajustados durante a implementação. Nenhuma alteração de código foi realizada na etapa de planejamento.

## 13. Hospedagem e domínios

-   A demonstração comercial do ImóvelPro utilizará o subdomínio `imovelpro.bdiniz.com.br`, vinculado à marca profissional do desenvolvedor.
-   Hospedar no Firebase Hosting do projeto ImóvelPro, independente do projeto Firebase do portfólio `bdiniz.com.br`.
-   Configurar os registros DNS no Registro.br conforme as instruções do Firebase Hosting e validar o certificado HTTPS antes da migração.
-   Não é necessário registrar outro domínio para criar o subdomínio. Os custos de hospedagem e demais serviços Firebase dependem do plano e do consumo.
-   Manter o endereço atual `https://bdiniz87.github.io/imovel-pro/` durante o desenvolvimento. Após validar a nova hospedagem, redirecionar o endereço antigo para `https://imovelpro.bdiniz.com.br/` e atualizar os links do portfólio.
-   Cada cliente comercial terá sua própria instalação e projeto Firebase, preferencialmente com domínio próprio. O subdomínio do ImóvelPro permanecerá como vitrine e ambiente demonstrativo.
-   A configuração do subdomínio será realizada na etapa de hospedagem e publicação; ainda não foi executada.
