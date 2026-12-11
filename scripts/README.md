# Scripts administrativos — ImóvelPro

## Finalidade

Ferramentas auxiliares para desenvolvimento e testes utilizando Node.js e Firebase Admin SDK.

## Configuração do ambiente

Requisitos:

- Node.js e npm.
- Google Cloud CLI.
- Conta Google autorizada no projeto Firebase.
- Application Default Credentials (ADC).

Configuração das credenciais:

```powershell
gcloud.cmd auth application-default login
gcloud.cmd auth application-default set-quota-project imovelpro-bdiniz
```

Instalação das dependências, dentro da pasta `scripts`:

```powershell
npm.cmd ci
```

## Comandos disponíveis

| Comando | Finalidade |
|---|---|
| `node test-connection.js` | Testar a conexão com o Firestore. |
| `node seed-properties.js --dry-run` | Simular a inserção dos imóveis fictícios. |
| `node seed-properties.js` | Inserir os imóveis fictícios. |
| `node clear-test-properties.js --dry-run` | Simular a exclusão dos imóveis fictícios. |
| `node clear-test-properties.js` | Excluir os imóveis fictícios. |

## Segurança

- Projeto de destino definido explicitamente.
- Credenciais armazenadas fora do repositório.
- Identificadores de teste com prefixo `test-`.
- Registros identificados pelos campos `isTestData` e `seedSource`.
- Confirmação obrigatória para inserção e exclusão.
- Operações de gravação realizadas em transações.
- Inserção idempotente, sem sobrescrever documentos existentes.
- Exclusão restrita aos registros identificados pelo seeding.

O Firebase Admin SDK utiliza permissões IAM e não está sujeito às regras de segurança do Firestore aplicadas aos clientes.

Os scripts são destinados ao ambiente de desenvolvimento e não devem integrar os arquivos publicados na hospedagem.

## Limitações

Os dados fictícios estão definidos em `data/test-properties.json`.

Os scripts manipulam exclusivamente a coleção privada `properties`. Não gerenciam fotografias, documentos públicos ou contas de usuários.

Os registros fictícios devem ser removidos antes da disponibilização comercial. Caso recebam fotografias ou documentos públicos associados durante o desenvolvimento, será necessário adaptar o procedimento de limpeza.

## Testes realizados

Em 11/12/2026 foram validados:

- Conexão com Firestore.
- Simulação de inserção e exclusão.
- Inserção, exclusão e reinserção.
- Idempotência da inserção.
- Exibição dos registros na listagem administrativa.