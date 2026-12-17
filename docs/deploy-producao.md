# Publicação em produção

## Destino e desenho

Esta aplicação será publicada em **https://www.diogopaiva.com/stamps-collection/**, separada do portfólio que já ocupa a raiz do domínio.

O workflow `.github/workflows/deploy-production.yml` deste repositório:

1. faz checkout explícito de `master`;
2. instala dependências e compila o frontend com o `base` de Vite `/stamps-collection/`;
3. prepara o build React, os ficheiros PHP necessários e `.htaccess`;
4. envia apenas para `/public_html/stamps-collection/` por FTPS;
5. valida a API e a ligação à base de dados através do endpoint de health.

O workflow do portfólio continua a publicar o seu próprio `dist/` em `/public_html/`. Não o altere para apontar à pasta desta aplicação. Os secrets de GitHub são por repositório, pelo que `FTP_USERNAME` e `FTP_PASSWORD` têm de estar configurados também neste repositório (ou partilhados ao nível da organização). Mantenha `dangerous-clean-slate: false` no deploy da raiz; não use uma limpeza total de `/public_html/`.

Para aproveitar a configuração existente, o workflow usa FTPS explícito na porta 21, tal como o workflow do portfólio, com validação estrita do certificado TLS. FTPS protege a transferência e não deve ser confundido com FTP simples ou SFTP.

## Compatibilidade e riscos nesta primeira fase

1. **A aplicação ainda não tem área de acesso nem autenticação/autorização.** Para avançar já com a publicação, o site e a API ficarão acessíveis publicamente. A API permite criar, editar e apagar dados da coleção e do catálogo; qualquer visitante poderá executar essas operações até ser implementada a área de acesso. Não use dados privados/importantes na instância pública antes de proteger a API. HTTPS protege a ligação, mas não impede alterações por terceiros.
2. **O deploy não é atómico.** Um envio interrompido pode deixar ficheiros de versões diferentes. Faça backup e teste antes de o usar com dados importantes. A versão FTPS não tem acesso a comandos remotos, pelo que não consegue alternar releases por symlink.
3. **A base de dados e as imagens não são enviadas pelo workflow.** A pasta `storage/` é ignorada pelo Git e os dados da BD residem no MySQL/MariaDB; têm de ser preparados/migrados separadamente.
4. **O checkout local observado é `developer`, mas o remoto tem `master`.** Integre nele as alterações aprovadas. O workflow publica apenas `master`, inclusive quando iniciado manualmente.

Confirme também:

- O document root do domínio principal é `/public_html/` e o diretório `/public_html/stamps-collection/` existe e é gravável por FTPS.
- Apache permite `.htaccess`, `mod_rewrite`, `SetEnv` e `Options -Indexes` através de `AllowOverride` (incluindo `FileInfo` e `Options`).
- O alojamento disponibiliza PHP **8.1+**, `PDO`/`pdo_mysql`, `mbstring` e `fileinfo`.
- O certificado HTTPS de `www.diogopaiva.com` está ativo.
- O frontend usa o prefixo `/stamps-collection/` para assets, chamadas à API, imagens e bandeiras. A aplicação continuará a funcionar na raiz em desenvolvimento local.

## Configuração GitHub

O workflow usa o ambiente GitHub `DP_website_PROD`, onde devem estar os secrets e a variable listados abaixo. Se esse ambiente já existe neste repositório, não precisas de criar outro. O nome configurado em `environment:` no YAML tem de corresponder ao ambiente onde guardaste as credenciais. Configure required reviewers nesse ambiente se quiser aprovação antes de cada deploy.

### Secrets do ambiente

| Nome | Valor |
| --- | --- |
| `FTP_USERNAME` | Utilizador FTP/FTPS do cPanel, com acesso limitado à pasta da aplicação. |
| `FTP_PASSWORD` | Password desse utilizador. |

Se o portfólio já usar `FTP_USERNAME` e `FTP_PASSWORD`, adicione os mesmos valores a este repositório; os secrets não são automaticamente partilhados entre repositórios pessoais.

### Variables do ambiente

| Nome | Valor |
| --- | --- |
| `PRODUCTION_HEALTH_URL` | `https://www.diogopaiva.com/stamps-collection/api/v1/health` |

O host FTPS (`ftp.diogopaiva.com`), a porta 21, o protocolo `ftps` e o destino `/public_html/stamps-collection/` estão definidos no workflow, de acordo com o workflow do portfólio fornecido.

## Preparar o alojamento e migrar os dados

Há duas partes diferentes: as migrações SQL criam/atualizam o **esquema** (tabelas e colunas); um dump da BD migra os **registos** (catálogo, coleção, fontes, imagens, etc.). O workflow de deploy só publica código e não faz nenhuma destas operações na BD.

Para publicar a BD local já preenchida, a opção mais segura é importar um dump completo para uma base de produção vazia:

1. Ative HTTPS e crie `/public_html/stamps-collection/` no cPanel. Confirme que o utilizador FTPS tem acesso a essa pasta, mas não precisa de acesso mais amplo.
2. No cPanel, crie uma nova base de dados vazia e um utilizador MySQL/MariaDB próprio, com permissões apenas nessa base. Não use `root`.
3. Faça um backup/export da BD local `stamps_collection`, incluindo **estrutura e dados** de todas as tabelas. No phpMyAdmin, exporte como SQL sem incluir comandos para criar/selecionar a base local; selecione a base de produção vazia antes de importar.
4. Importe o dump na base de produção vazia. Como o dump completo já contém as tabelas e colunas, **não execute `001`, `002`, `003` ou `004` separadamente nessa mesma base**. Se já criaste outra BD de produção e aplicaste `001`/`002`, não importes o dump completo por cima dela: mantém-na como está e cria outra BD vazia para o dump, ou faz uma migração apenas de dados após verificar cuidadosamente a compatibilidade.
5. Se preferires criar uma BD vazia aplicando migrações em vez de usar um dump completo, executa apenas `001_initial_schema.sql` e depois `002_catalogue_enrichment.sql`; as migrações `003_localized_titles.sql` e `004_stamp_values.sql` destinam-se a versões antigas do esquema. Neste caso, os registos da BD local continuam a ter de ser migrados separadamente.
6. Crie `/public_html/stamps-collection/backend/config.local.php` a partir de `backend/config.local.example.php`, preenchendo host, porta, nome da base, utilizador e password da BD de produção escolhida. O workflow não envia este ficheiro e exclui `config.local.php` da sincronização para o preservar.
7. Prepare `/public_html/stamps-collection/storage/` para as imagens referenciadas pela BD importada. Transfira os ficheiros necessários mantendo os caminhos relativos exatos de `image.storage_path` (por exemplo `storage/import/stampvault/...`). O `.htaccess` bloqueia acesso HTTP direto a `storage/`; a API serve as imagens.
8. Não copie `storage/` às cegas: contém dados e auxiliares de importação além das imagens. Faça backup, transfira apenas os ficheiros necessários e confirme que o utilizador PHP consegue lê-los.

Se a base local não tiver dados que queiras publicar, podes começar com o esquema vazio (`001` + `002`) e importar/popular os dados mais tarde.

O pacote enviado contém apenas os ficheiros do build frontend, `backend/src`, `backend/public` e o `.htaccess`. Não inclui `node_modules`, migrações, `backend/config.local.php`, scripts de importação, dados ou imagens.

## Primeiro deploy e validação

1. Confirme os dois secrets FTPS, a variable do URL de health e a configuração PHP/BD.
2. Faça merge das alterações aprovadas em `master`, ou execute **Actions → Deploy stamps collection → Run workflow** selecionando `master`. Execuções manuais de outros branches são ignoradas.
3. Confirme que build, envio FTPS e health check passaram.
4. Abra `https://www.diogopaiva.com/stamps-collection/` e teste navegação, catálogo, imagens, chamadas da API e operações de gestão. O acesso será público nesta fase.
5. Guarde um backup do document root desta subpasta, da BD e das imagens antes de alterações futuras. A sincronização não limpa toda a pasta do servidor; os assets antigos com hash podem ser removidos posteriormente numa limpeza controlada. Nunca remova `backend/config.local.php` nem `storage/`.

## Manifesto, segredos e Docker

Não versionar `DB_NAME`, utilizador ou password da BD num manifest. A configuração PHP de produção fica no servidor em `backend/config.local.php`; as credenciais FTPS ficam em GitHub Secrets. O URL de health é uma GitHub Variable. Nome/labels/tags não são necessários para este deploy; a versão publicada é identificada pelo commit em `master`.

Docker pode ajudar a uniformizar o ambiente local, mas não é necessário para este alojamento e não facilita a publicação em cPanel sem suporte a containers. Para o servidor atual, React estático + PHP no Apache + MySQL/MariaDB é o desenho mais simples.

## Referências

- [Workflow de segurança do GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions)
- [GitHub Actions secrets e environments](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
- [Apache `.htaccess`](https://httpd.apache.org/docs/2.4/howto/htaccess.html)
- [FTP-Deploy-Action: opções FTPS e exclusões](https://github.com/SamKirkland/FTP-Deploy-Action)
