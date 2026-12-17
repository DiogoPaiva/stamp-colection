# Execução local e configuração

Este guia explica como preparar e iniciar o catálogo localmente no Windows com XAMPP. O comando `npm run local` inicia o frontend e a API PHP; o MySQL do XAMPP continua a ser iniciado separadamente.

Em alternativa, todo o ambiente (base de dados incluída) pode ser executado com Docker; consulte [Execução com Docker](#execução-com-docker).

## Execução com Docker

Requer apenas o Docker (Docker Desktop no Windows/macOS) com o Docker Compose. Não usa XAMPP, Node.js local nem `backend/config.local.php`: a API lê a ligação à base de dados das variáveis `DB_*` definidas em `docker-compose.yml`.

| Serviço | Contentor | Endereço no anfitrião |
| --- | --- | --- |
| Site (Vite, com recarregamento automático) | `frontend` | `http://127.0.0.1:8888` |
| API PHP 8.5 | `api` | `http://127.0.0.1:8000` |
| MariaDB 10.11, base `stamps_collection` | `db` | `127.0.0.1:3307` (utilizador `stamps` / `stamps`, root `root`) |

A porta do MariaDB no anfitrião é `3307` para não colidir com o MySQL do XAMPP. As portas `8000` e `8888` são as mesmas do arranque com `npm run local`, por isso não execute os dois modos ao mesmo tempo. Para alterar credenciais ou a porta da base de dados, copie `.env.example` para `.env` na raiz e edite os valores.

### Iniciar e parar

Na raiz do repositório:

```bash
docker compose up            # inicia tudo (Ctrl+C para parar)
docker compose up -d         # ou em segundo plano
docker compose down          # para e remove os contentores (os dados mantêm-se)
```

Na primeira execução, a imagem da API é construída, o frontend instala as dependências e o MariaDB cria a base `stamps_collection` aplicando `001_initial_schema.sql` e `002_catalogue_enrichment.sql`. As migrações só são aplicadas quando o volume da base de dados é criado; as seguintes têm de ser aplicadas manualmente (ver abaixo).

O código de `backend/`, `frontend/` e `storage/` é montado nos contentores: as alterações têm efeito imediato, sem reconstruir imagens. Se `package.json` mudar, reinicie o serviço com `docker compose restart frontend`.

Confirme a ligação em `http://127.0.0.1:8000/api/v1/health` (`status: ok`, `database: connected`).

### Dados

A base criada pelo Docker começa vazia. Para carregar dados:

- **Importar um dump existente** (por exemplo exportado do XAMPP só com dados, ver o [guia de produção](deploy-producao.md)):

  ```bash
  docker compose exec -T db mariadb -uroot -proot stamps_collection < dump.sql
  ```

- **Importar o catálogo StampVault** a partir de `storage/import/stampvault/` (as imagens ficam acessíveis à API porque `storage/` está montado):

  ```bash
  docker compose exec api php scripts/import_stampvault_catalogue.php
  ```

- **Aplicar uma migração nova** numa base já criada:

  ```bash
  docker compose exec -T db mariadb -uroot -proot stamps_collection < backend/migrations/00X_nome.sql
  ```

Também é possível ligar uma ferramenta SQL (DBeaver, HeidiSQL, etc.) a `127.0.0.1:3307`.

Para apagar a base de dados e recomeçar do zero (as migrações 001 e 002 voltam a ser aplicadas):

```bash
docker compose down -v
```

Este comando apaga definitivamente os dados do volume `db-data`.

## Endereços e serviços

| Serviço | Endereço / localização | Como é iniciado |
| --- | --- | --- |
| Site | `http://127.0.0.1:8888` | Vite, iniciado por `npm run local` ou `npm run preview` |
| API PHP | `http://127.0.0.1:8000` | PHP CLI do XAMPP, servido a partir de `backend/public/` |
| Verificação da API e da base de dados | `http://127.0.0.1:8000/api/v1/health` | Endpoint PHP; também acessível pelo site em `http://127.0.0.1:8888/api/v1/health` |
| MariaDB / MySQL | `127.0.0.1:3306`, base `stamps_collection` | Iniciar o serviço MySQL no XAMPP Control Panel |
| PHP do XAMPP | `C:\xampp\php\php.exe` | Detetado automaticamente pelo comando de arranque |

A porta do site é fixa em `8888` tanto em desenvolvimento como no preview. Se estiver ocupada, o Vite termina com um erro em vez de escolher outra porta. A porta da API é `8000`. O frontend encaminha os pedidos `/api` para essa API.

O Apache não é necessário para executar a aplicação com estes comandos. Pode ser iniciado para usar ferramentas do XAMPP, como o phpMyAdmin, mas não substitui o servidor PHP iniciado pela aplicação.

## Requisitos

- XAMPP com PHP CLI e MySQL/MariaDB.
- Node.js 24 ou superior e npm.
- A base de dados local `stamps_collection`, com o esquema criado e os dados importados.

## Preparação inicial

### 1. Iniciar e preparar a base de dados

No XAMPP Control Panel, inicie **MySQL**. Para uma instalação nova, crie a base de dados com a codificação esperada:

```sql
CREATE DATABASE stamps_collection
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Importe então as migrações através do phpMyAdmin ou de outra ferramenta SQL:

- **Base nova:** aplique `backend/migrations/001_initial_schema.sql` e depois `backend/migrations/002_catalogue_enrichment.sql`. O esquema inicial já contém campos introduzidos pelas migrações 003 e 004 para bases antigas; não aplique essas duas novamente na base nova.
- **Base existente:** aplique apenas as migrações que ainda não foram aplicadas, pela ordem numérica. As migrações 003 e 004 alteram tabelas existentes e não devem ser repetidas.

O arranque do site não cria a base de dados, não aplica migrações e não importa o catálogo automaticamente.

### 2. Configurar a ligação PHP à base de dados

Na raiz do repositório, copie o exemplo apenas se o ficheiro local ainda não existir, para não substituir uma configuração já existente:

```powershell
if (-not (Test-Path backend\config.local.php)) {
    Copy-Item backend\config.local.example.php backend\config.local.php
}
```

Edite `backend/config.local.php` para corresponder à instalação local. O exemplo usa `127.0.0.1:3306`, a base `stamps_collection` e as credenciais predefinidas de uma instalação XAMPP local. Ajuste utilizador e palavra-passe se forem diferentes. Este ficheiro é ignorado pelo Git; não publique credenciais.

Se o XAMPP estiver instalado noutro local, indique o executável PHP antes de iniciar a aplicação:

```powershell
$env:XAMPP_PHP = 'D:\xampp\php\php.exe'
```

Esta variável aplica-se à sessão atual do PowerShell.

### 3. Instalar as dependências do frontend

Na primeira utilização, abra o PowerShell na pasta `frontend` e instale as dependências:

```powershell
Set-Location C:\xampp\htdocs\stamps-collection\frontend
npm install
```

Não é necessário repetir `npm install` a cada arranque, salvo quando as dependências do projeto forem alteradas.

## Iniciar e parar

Com o MySQL iniciado e a configuração pronta, execute na pasta `frontend`:

```powershell
npm run local
```

Abra **http://127.0.0.1:8888**. Este comando inicia a API PHP em `127.0.0.1:8000` e o frontend Vite em `127.0.0.1:8888`. Mantenha o terminal aberto enquanto utiliza o site; `Ctrl+C` termina os dois servidores.

Para executar a compilação de produção localmente, use o mesmo endereço:

```powershell
npm run build
npm run preview
```

Pare primeiro qualquer servidor já em execução com `Ctrl+C`; desenvolvimento e preview partilham a porta `8888`.

## Confirmar a ligação

Abra `http://127.0.0.1:8000/api/v1/health` ou execute:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v1/health
```

Uma resposta saudável contém `status: ok` e `database: connected`. O mesmo endpoint também pode ser consultado através do frontend em `http://127.0.0.1:8888/api/v1/health`.

## Resolução de problemas

- **A porta 8888 já está ocupada:** pare o Vite antigo no terminal onde foi iniciado (`Ctrl+C`) e volte a executar `npm run local`. O Vite não muda automaticamente para outra porta.
- **A API não responde:** confirme que iniciou a aplicação com `npm run local` ou `npm run preview` e que a porta `8000` está livre.
- **A API responde com erro de base de dados:** confirme que o MySQL está iniciado, que a base `stamps_collection` existe e que os valores em `backend/config.local.php` estão corretos.
- **A verificação de saúde funciona, mas o catálogo está vazio:** a ligação está ativa, mas o arranque não importa dados. Confirme se as migrações foram aplicadas e se o catálogo foi importado; os comandos de importação estão documentados no [README principal](../README.md).
- **Surge uma janela de erro no site:** leia a mensagem para identificar o serviço afetado. Depois de corrigir a causa, use **Tentar novamente** para recarregar a página.
