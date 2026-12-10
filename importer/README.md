# Importador filatélico

O importador captura informação publicada por fontes configuradas e cria lotes locais de revisão. Não escreve directamente no catálogo: uma captura tem de ser revista antes de se tornar emissão ou selo.

## Preparação

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item sources.example.toml sources.toml
```

Preencha `sources.toml` com uma entrada `[[sources]]` por fonte. Configure seletores CSS específicos depois de rever a política da fonte, os termos, o `robots.txt` e os sinais `Content-Signal`. A configuração deve indicar os domínios permitidos, o intervalo entre pedidos, os campos que a fonte publica e as condições de uso das imagens.

## Captura

```powershell
python scraper.py --config sources.ctt.toml --source ctt-plano-emissoes
```

Os lotes ficam em `importer/runs/<data>_<fonte>/`, com `records.jsonl` e `manifest.json`. Cada registo conserva a URL da página, a data de captura, o identificador externo, os valores extraídos e os URLs das imagens encontrados.

O adaptador `sources.ctt.toml` recolhe os cartões de referência do [Plano de Emissões CTT](https://www.ctt.pt/particulares/filatelia/plano-emissoes/). A captura segue o sinal `Content-Signal use=reference`: guarda título, ano, texto de data, URL da página e referências às imagens. Não copia o texto integral da página nem os ficheiros de imagem. Esta página fornece apenas cobertura contemporânea e não representa um catálogo completo.

Por omissão, as imagens são apenas referenciadas. Para as copiar para `storage/images/`, use `--include-images` e configure a fonte com `download_allowed = true`, um estado de direitos permitido e uma licença ou autorização documentada. Os ficheiros são verificados por tipo, tamanho e SHA-256; a localização local e a proveniência ficam no lote.

O crawler limita-se aos domínios autorizados na configuração, consulta `robots.txt`, aplica o intervalo entre pedidos e não tenta contornar autenticação, paywalls, CAPTCHA ou bloqueios. Se os termos ou direitos não estiverem claros, mantenha a captura desactivada até resolver a situação com a fonte.

## Enviar um lote para revisão

Com a API local activa, envie um lote capturado para as tabelas `import_batch` e `import_record`:

```powershell
python publish_batch.py .\runs\<lote>
```

O painel **Importações** permite rejeitar entradas ou criar emissões em rascunho. Essa acção associa a fonte ao registo e conserva os valores originais do lote. A administração postal e os territórios têm de ser escolhidos manualmente; a captura não os presume.

## Cobertura

Não existe ainda um conjunto de fontes configurado para cobrir todas as administrações e épocas. Um adaptador não deve afirmar cobertura completa sem reconciliação com catálogos de referência. Os campos não publicados pela fonte ficam vazios, e os lotes permanecem separados do catálogo até revisão.

O WADP Numbering System da UPU é uma fonte candidata para emissões certificadas desde a criação da base, em 2002. Não cobre sozinho as primeiras emissões nem toda a filatelia colonial; os termos e direitos de cada fonte/imagem têm de ser revistos antes de activar um adaptador.
