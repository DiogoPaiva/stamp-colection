# Arquitectura inicial

## Componentes

1. **Frontend:** aplicação React/TypeScript servida localmente durante o desenvolvimento e compilada para distribuição local.
2. **API:** aplicação PHP 8+ com endpoints REST para catálogo, coleção, pesquisa e importação. O backend é a única camada que acede à base de dados.
3. **Persistência:** MariaDB com InnoDB, chaves estrangeiras e migrações SQL versionadas.
4. **Importador:** comandos Python que recolhem ou leem dados de fontes autorizadas, normalizam-nos para um formato intermédio e criam lotes para revisão.
5. **Ficheiros:** imagens guardadas em `storage/images/`; a base de dados guarda caminhos relativos, metadados e direitos. O directório é ignorado pelo Git.

## Relações filatélicas

`territory` representa uma entidade geográfica/histórica. `postal_administration` representa quem emitiu ou administrou o correio. A tabela `administration_territory` regista a relação durante um período e pode representar administrações com vários territórios ou alterações territoriais.

Uma `issue` (emissão) liga-se à administração postal responsável e, quando conhecida, ao território ou territórios a que se aplica. Cada `stamp` (selo individual) liga-se a uma emissão. Assim, uma alteração de soberania ou administração não muda retroactivamente a entidade emissora de emissões anteriores, e a pesquisa por território não depende de inferências.

Cada selo pode ter um valor de catálogo e um valor de colecionador, em EUR, acompanhados pela fonte e pelo ano da avaliação. Estes campos são independentes: o valor de colecionador não é inferido por uma proporção fixa do valor de catálogo. Os totais pessoais incluem apenas avaliações conhecidas e são ponderados pela quantidade possuída.

## Proveniência e validação

`data_source` descreve a publicação ou fonte consultada, incluindo URL, data de acesso e condições de utilização. As tabelas `issue_source` e `stamp_source` registam que fonte sustenta um registo, os campos cobertos, a localização na fonte e o estado de verificação. Cada importação tem um lote e preserva o conteúdo original recebido para permitir revisão e rastreio.

Importações começam como pendentes. Apenas dados revistos são associados ao catálogo definitivo. Os campos técnicos e históricos podem permanecer nulos enquanto não houver fonte suficiente.

Cada registo de importação aponta para no máximo uma emissão ou um selo. Os endpoints de importação deverão validar esta regra antes de aceitar o registo.

## Imagens e direitos

Cada imagem tem caminho local, origem e estado de direitos. O estado inicial é `unknown`. A aplicação não deve apresentar uma imagem importada como reutilizável até existir licença ou autorização documentada. Não guardar binários no Git.

## Fora do âmbito da primeira fase

- Contas multiutilizador, sincronização na nuvem e acesso público.
- Scraping activo antes de seleccionar fontes e confirmar os seus termos.
- Inventário completo do catálogo sem fontes verificáveis.
