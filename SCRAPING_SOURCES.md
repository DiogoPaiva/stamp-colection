# Recolha de dados filatélicos

## Fontes e âmbito

- **CTT — Plano de Emissões**: fonte primária para as emissões recentes de Portugal. A lista inclui emissões por ano, ligações a pagelas e páginas de produto. A captura já existente no projecto mantém estas entradas como propostas pendentes de validação. O scraper não deve copiar imagens dos CTT para o filesystem sem uma licença de reutilização expressa; guarda a referência de origem.
- **StampVault — dados de catálogo**: fonte complementar para cobertura histórica de Portugal e administrações postais relacionadas. O projecto declara os dados de catálogo sob **CC BY 4.0**. O script [scrape_open_stamp_catalogue.py](scripts/scrape_open_stamp_catalogue.py) consulta apenas pastas de emissores de interesse nas regiões relevantes, guarda as linhas originais sem as reescrever e gera um manifesto com repositório, licença, atribuição e hashes.

O resultado é uma captura de trabalho para revisão, não uma afirmação de completude filatélica. Os catálogos comerciais de referência (Mundifil/Afinsa, Scott, Stanley Gibbons e Michel) são protegidos e não são raspados. As classificações por ano de independência são sugestões para triagem; datas de emissão e administrações devem ser confirmadas antes da publicação no catálogo.

## Emissores cobertos pelo importador aberto

Portugal, Açores, Madeira, Angra, Horta, Ponta Delgada, Funchal, Angola, Cabo Verde, Guiné Portuguesa, Moçambique e administrações/distritos associados, Índia Portuguesa, Macau, Timor Português, São Tomé e Príncipe, Congo Português e emissões gerais das colónias portuguesas. A lista de aliases está no próprio script e os territórios que também têm emissões após independência são separados por sugestões de administração e ano; registos sem ano ficam explicitamente por resolver.

## Execução local

Na raiz do projecto, com Python 3.10 ou superior, Git 2.25 ou superior e acesso à Internet:

```powershell
python scripts/scrape_open_stamp_catalogue.py --output storage/import/stampvault
```

O comando cria `records.jsonl` e `manifest.json`, e mantém uma clonagem parcial em `source-repositories/` só com as bases SQLite dos emissores selecionados. Para descarregar também as imagens publicadas pela fonte sob a mesma licença, acrescentar `--download-images`. Isso pode ocupar bastante espaço e demora mais; as imagens ficam nas pastas locais dos respectivos emissores e `images.jsonl` regista o caminho, URL de origem, licença, atribuição e SHA-256. A clonagem é parcial: não descarrega as restantes áreas filatélicas do mundo.

Os registos ficam pendentes de revisão. Não se deve remover a atribuição nem promover automaticamente o material capturado para emissões/selo individual: a correspondência entre cada linha, a emissão, o território e a administração postal precisa de validação filatélica. As páginas de pagela dos CTT continuam a ser uma fonte recomendada para confirmar emissões modernas e dados técnicos.
