#!/usr/bin/env python3
"""Group captured StampVault rows into postal issues for the PHP CLI importer."""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, default=Path("storage/import/stampvault"))
    args = parser.parse_args()
    records_path = args.input / "records.jsonl"
    images_path = args.input / "images.jsonl"
    image_hashes = {}
    with images_path.open(encoding="utf-8") as source:
        for line in source:
            image = json.loads(line)
            image_hashes[image["path"].replace("/", "\\")] = image["sha256"]

    groups = defaultdict(list)
    with records_path.open(encoding="utf-8") as source:
        for line in source:
            record = json.loads(line)
            fields = record.get("source_fields", {})
            identity = (
                record["source_repository"], record["source_path"],
                record["territory_key"], str(fields.get("group") or fields.get("id")),
            )
            local_path = record.get("image_local_path")
            if local_path:
                record["image_sha256"] = image_hashes.get(local_path)
            groups[identity].append(record)

    target = args.input / "issue-groups.jsonl"
    with target.open("w", encoding="utf-8", newline="\n") as output:
        for identity in sorted(groups):
            records = groups[identity]
            records.sort(key=lambda item: (
                int(item.get("source_fields", {}).get("sortid") or 0),
                str(item.get("source_fields", {}).get("id") or ""),
            ))
            first = records[0]
            output.write(json.dumps({
                "source_repository": identity[0],
                "source_path": identity[1],
                "territory_key": identity[2],
                "source_group": identity[3],
                "records": records,
            }, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Emissões agrupadas: {len(groups):,}; selos: {sum(map(len, groups.values())):,}; ficheiro: {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
