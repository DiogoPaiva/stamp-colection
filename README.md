# Catálogo Filatélico Português

Aplicação local para catalogar selos de Portugal e de antigos territórios ultramarinos, gerir uma coleção pessoal e preservar a proveniência dos dados.

## Estado atual

- API PHP e interface React/TypeScript disponíveis para desenvolvimento local.
- MariaDB contém 18.135 emissões, 63.312 selos e 61.224 imagens associadas, importados como rascunhos a partir do StampVault.
- Os registos mantêm a proveniência e a licença CC BY 4.0 declarada pela fonte.
- Os dados de posse pessoal não foram preenchidos; podem ser importados a partir de uma exportação do Colnect.
- A fonte não inclui tiragens, números Afinsa/Scott nem cotações por estado. Esses campos ficam vazios até haver uma fonte verificável ou introdução manual.

## Estrutura

- `frontend/`: interface React e TypeScript.
- `backend/`: API REST em PHP e migrações MariaDB.
- `importer/`: adaptador para as páginas de emissões dos CTT.
- `scripts/`: captura de fontes abertas, preparação por emissão e importação para MariaDB.
- `storage/import/`: dados capturados e imagens locais; não são versionados pelo Git.
- `docs/`: decisões de arquitetura e modelo de dados.

### Organização do frontend

- `frontend/src/app/`: composição da aplicação e estado de navegação.
- `frontend/src/pages/`: páginas de catálogo, coleção, gestão e importações.
- `frontend/src/components/`: componentes reutilizáveis, agrupados por área (`catalogue`, `collection`, `imports`, `management`, `layout` e `ui`).
- `frontend/src/services/`: pedidos à API, com cliente HTTP comum e serviços por área funcional.
- `frontend/src/types/`: tipos partilhados da API e do domínio.
- `frontend/src/styles/`: estilos base, componentes de registos e catálogo; `index.css` define a ordem de carregamento.
- `frontend/src/utils/`: utilitários de apresentação, incluindo tradução de títulos conhecidos.

Os componentes não fazem pedidos HTTP directamente; usam os serviços da sua área, que partilham o tratamento de respostas e erros em `services/httpClient.ts`.

Os pedidos apresentam indicadores globais e locais de carregamento. As leituras iniciadas pelos efeitos das páginas usam `AbortController` para cancelar pedidos obsoletos quando os filtros mudam ou a página é desmontada; o cliente HTTP liberta sempre o estado global de atividade, incluindo em erros e cancelamentos.

## Requisitos

- PHP 8.5 e MariaDB 10.11 (incluídos no XAMPP instalado).
- Node.js 24 ou 26 e npm (o frontend usa Vite 8).
- Python 3.11 ou superior, para preparar e atualizar os dados capturados.
- Git, para obter os repositórios de dados abertos.

## Base de dados

As migrações ficam em `backend/migrations/`. Para uma instalação nova, aplique apenas:

1. Inicie o serviço MariaDB no XAMPP e crie a base de dados `stamps_collection` com `utf8mb4_unicode_ci`.
2. Importe `001_initial_schema.sql` e depois `002_catalogue_enrichment.sql` através do phpMyAdmin.
3. Copie `backend/config.local.example.php` para `backend/config.local.php` e configure as credenciais locais.

As migrações `003_localized_titles.sql` e `004_stamp_values.sql` são atualizações destinadas a bases antigas criadas antes de esses campos serem incluídos em `001_initial_schema.sql`. Não as execute numa base nova criada com a versão atual de `001`: as colunas já existem e o MySQL devolverá erro de coluna duplicada. Numa base existente, aplique-as apenas se os campos correspondentes ainda não existirem.

A migração 002 guarda a moeda original, a proveniência idempotente e uma estrutura para futuras cotações por catálogo, condição e edição.

Os selos podem guardar um valor de catálogo e um valor de colecionador, ambos em EUR, com fonte e ano próprios. A migração `004_stamp_values.sql` acrescenta estes campos às bases antigas; instalações novas recebem-nos em `001_initial_schema.sql`. Os totais da coleção multiplicam o valor conhecido pela quantidade possuída e indicam quantos selos têm cotação. Valores desconhecidos ficam vazios e não são estimados automaticamente como uma fração do catálogo.

As migrações SQL tratam do **esquema**, não copiam os registos da base local. Para publicar o catálogo/coleção existentes, é preciso exportar e importar também os dados da BD e transferir separadamente os ficheiros referenciados em `storage_path`. Consulte o [guia de produção](docs/deploy-producao.md) para evitar importar um dump completo por cima de tabelas já criadas.

## Capturar e importar o catálogo aberto

A captura e as imagens estão em `storage/import/stampvault/`. Para atualizar a captura e preparar os grupos por emissão:

```powershell
python scripts/scrape_open_stamp_catalogue.py --output storage/import/stampvault --download-images
python scripts/prepare_stampvault_import.py --input storage/import/stampvault
& 'C:\xampp\php\php.exe' scripts/import_stampvault_catalogue.php
```

O importador liga cada selo à respetiva emissão, guarda a proveniência e aponta para as imagens locais sem criar cópias. É reexecutável: reconhece os registos já associados à fonte. Os registos novos ficam em rascunho para validação histórica e filatélica.

A licença das imagens deve ser mantida com a atribuição StampVault contributors e a referência CC BY 4.0. Os dados não incluem números de catálogo comerciais, tiragens ou valores de venda; não os inferimos.

## Executar a aplicação localmente

### Com Docker

Com o Docker instalado, na raiz do repositório:

```bash
docker compose up
```

Abra **http://127.0.0.1:8888**. São iniciados o MariaDB 10.11 (com as migrações 001 e 002 aplicadas automaticamente na primeira execução), a API PHP em `127.0.0.1:8000` e o frontend Vite. Não é necessário XAMPP, Node.js nem `config.local.php`. Os detalhes, incluindo a importação de dados, estão em [docs/execucao-local.md](docs/execucao-local.md#execução-com-docker).

### Com XAMPP

1. Inicie o MySQL no XAMPP.
2. Na primeira utilização, confirme que `backend/config.local.php` existe (pode copiá-lo de `backend/config.local.example.php`) e configure as credenciais da base de dados. A base `stamps_collection` e as migrações numeradas em `backend/migrations/` também têm de estar aplicadas.
3. Na pasta `frontend`, instale as dependências uma vez e inicie a aplicação completa:

   ```powershell
   npm install
   npm run local
   ```

O comando inicia o servidor PHP local e o frontend Vite no endereço fixo `http://127.0.0.1:8888`. Se a porta 8888 estiver ocupada, o Vite apresenta um erro em vez de escolher outra porta. Não é necessário iniciar o Apache. Se preferir abrir a compilação de produção localmente, execute `npm run build` e depois `npm run preview`; este comando também inicia a API PHP e mantém o mesmo endereço. O executável PHP do XAMPP é detetado automaticamente em `C:\xampp\php\php.exe`; defina `XAMPP_PHP` se o XAMPP estiver instalado noutro caminho. O MySQL e a configuração da base de dados continuam a ser necessários para carregar os dados.

O frontend encaminha `/api` para a API local. `GET /api/v1/health` confirma a ligação à base de dados. Os problemas de comunicação e operações concluídas são apresentados pelo sistema global de notificações; a janela de erro permite tentar novamente ao recarregar a página.

Para obter os passos completos de instalação, configuração da base de dados, endereços dos serviços e resolução de problemas, consulte o [guia de execução local](docs/execucao-local.md).

## Publicação em produção

O workflow de deploy para Apache/PHP/MySQL e os pré-requisitos de segurança, FTPS, base de dados e armazenamento estão documentados no [guia de publicação em produção](docs/deploy-producao.md).

## Paginação da API

As listas aceitam `page` e `per_page` e devolvem os resultados em `data` e a contagem em `meta` (`page`, `per_page`, `total`). O tamanho máximo é 250 registos. Exemplos: `/api/v1/issues?page=2&per_page=50` e `/api/v1/catalogue/stamps?territory_ids=30&year=2026&page=1&per_page=25`. Os detalhes de lotes de importação usam `records_page` e `records_per_page` para paginar os registos do lote.

## Princípios de dados

- Uma emissão e cada selo dessa emissão são registos diferentes.
- Território e administração postal são entidades diferentes, incluindo sucessões históricas.
- Anos de transição ficam sinalizados para revisão quando a fonte não permite determinar a administração com precisão.
- Condição e quantidade pertencem ao exemplar pessoal, não ao registo geral do selo.
- Lacunas de informação ficam vazias em vez de preenchidas por conjectura.
- Dados pessoais e imagens locais não são versionados pelo Git.
