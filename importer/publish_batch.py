from __future__ import annotations

import argparse
import json
from pathlib import Path

import requests


def main() -> int:
    parser = argparse.ArgumentParser(description="Envia um lote local para a fila de revisão da API.")
    parser.add_argument("batch_directory", type=Path)
    parser.add_argument("--api", default="http://127.0.0.1:8000/api/v1/import-batches")
    args = parser.parse_args()

    manifest_path = args.batch_directory / "manifest.json"
    records_path = args.batch_directory / "records.jsonl"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("published_batch_id"):
        parser.error(f"Este lote já foi enviado como #{manifest['published_batch_id']}.")

    records = [json.loads(line) for line in records_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    source = manifest["source"]
    rights_status = source.get("rights_status", "unknown")
    usage_notes = (
        f"Captura local {manifest['run_id']}; Content-Signal use={manifest.get('content_signal_use', 'reference')}; "
        f"estado de direitos de imagem={rights_status}; imagens autorizadas para cópia={source.get('download_allowed', False)}."
    )
    payload = {
        "source": {
            "title": source["title"],
            "organisation": source.get("organisation"),
            "url": source["url"],
            "licence_name": source.get("licence_name"),
            "licence_url": source.get("licence_url"),
            "usage_notes": usage_notes,
        },
        "summary": f"Captura {manifest['run_id']}; {len(records)} registos pendentes de revisão.",
        "records": records,
    }
    response = requests.post(args.api, json=payload, timeout=30)
    response.raise_for_status()
    result = response.json()["data"]
    manifest["published_batch_id"] = result["id"]
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Lote #{result['id']} enviado para revisão ({result['record_count']} registos pendentes).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
