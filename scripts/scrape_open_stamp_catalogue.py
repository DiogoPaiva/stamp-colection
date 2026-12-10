#!/usr/bin/env python3
"""Stage Portugal and historic Portuguese-territory stamp data from StampVault.

StampVault's catalogue data repositories declare CC BY 4.0. This script uses
Git's partial clone and sparse checkout so that it downloads only relevant
issuer directories, rather than a multi-gigabyte world region. Every original
SQLite row is retained in JSONL with source path and attribution. New records
remain pending review; this script does not add them to the production catalog.

Usage:
  python scripts/scrape_open_stamp_catalogue.py --output storage/import/stampvault
  python scripts/scrape_open_stamp_catalogue.py --output storage/import/stampvault --download-images
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sqlite3
import subprocess
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

LICENSE = "CC BY 4.0"
LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"
SOURCE_URL = "https://github.com/StampVault/StampVault"
REPOSITORIES = ("Europe", "Africa1", "Africa2", "Asia")
ATTRIBUTION = "StampVault contributors; https://github.com/StampVault/StampVault"

# The issuing authority is kept separate from the present-day country where
# historic administrations are represented separately in the source catalog.
ISSUERS = {
    "portugal": {"aliases": ("portugal",), "administration": "Portugal"},
    "azores": {"aliases": ("azores", "açores", "acores"), "administration": "Açores"},
    "madeira": {"aliases": ("madeira",), "administration": "Madeira"},
    "angra": {"aliases": ("angra",), "administration": "Angra"},
    "horta": {"aliases": ("horta",), "administration": "Horta"},
    "ponta_delgada": {"aliases": ("ponta delgada",), "administration": "Ponta Delgada"},
    "funchal": {"aliases": ("funchal",), "administration": "Funchal"},
    "angola": {"aliases": ("angola",), "administration": "Angola"},
    "cape_verde": {"aliases": ("cape verde", "capeverde", "cabo verde"), "administration": "Cabo Verde"},
    "guinea_independent": {"aliases": ("guinea",), "administration": "Guiné (República independente)"},
    "guinea_bissau": {"aliases": ("guinea bissau", "guine bissau", "guineabissau", "guinea-bissau"), "administration": "Guiné-Bissau (República independente)"},
    "portuguese_guinea": {"aliases": ("portuguese guinea", "guiné portuguesa"), "administration": "Guiné Portuguesa"},
    "mozambique": {"aliases": ("mozambique", "moçambique"), "administration": "Moçambique"},
    "mozambique_company": {"aliases": ("mozambique company", "companhia de moçambique"), "administration": "Companhia de Moçambique"},
    "nyassa": {"aliases": ("nyassa", "companhia do niassa"), "administration": "Companhia do Niassa"},
    "inhambane": {"aliases": ("inhambane",), "administration": "Inhambane"},
    "quelimane": {"aliases": ("quelimane",), "administration": "Quelimane"},
    "tete": {"aliases": ("tete",), "administration": "Tete"},
    "zambezia": {"aliases": ("zambezia", "zambézia"), "administration": "Zambézia"},
    "kionga": {"aliases": ("kionga",), "administration": "Kionga"},
    "lourenco_marques": {"aliases": ("lourenco marques", "lourenço marques"), "administration": "Lourenço Marques"},
    "portuguese_india": {"aliases": ("portuguese india", "india portuguesa", "portuguese-india"), "administration": "Índia Portuguesa"},
    "macau": {"aliases": ("macau", "macao"), "administration": "Macau"},
    "portuguese_timor": {"aliases": ("portuguese timor", "timor", "timor português"), "administration": "Timor Português"},
    "timor_leste": {"aliases": ("timor leste", "timor-leste", "timorleste"), "administration": "Timor-Leste (República independente)"},
    "st_thomas_prince": {"aliases": ("st thomas and prince islands", "st thomas and prince", "sao tome and principe", "são tomé e príncipe", "sao tome", "saotomeandprincipe"), "administration": "São Tomé e Príncipe"},
    "portuguese_congo": {"aliases": ("portuguese congo", "congo português"), "administration": "Congo Português"},
    "portuguese_africa": {"aliases": ("portuguese africa", "portuguese colonies", "portuguese colonies general issue", "africa portuguesa"), "administration": "Emissões Gerais das Colónias Portuguesas"},
}

# These boundaries create review suggestions, not definitive historical facts.
# Successor records live in their own administration even if source folder is
# labelled with an older territory name.
SUCCESSOR_ISSUES_FROM = {
    "angola": (1976, "Angola (República independente)"),
    "cape_verde": (1975, "Cabo Verde (República independente)"),
    "portuguese_guinea": (1973, "Guiné-Bissau (República independente)"),
    "mozambique": (1975, "Moçambique (República independente)"),
    "portuguese_india": (1961, "Índia (administração postal indiana)"),
    "macau": (1999, "Macau (Região Administrativa Especial)"),
    "portuguese_timor": (2002, "Timor-Leste (República independente)"),
    "st_thomas_prince": (1975, "São Tomé e Príncipe (República independente)"),
}


def norm(value: str) -> str:
    value = unicodedata.normalize("NFKD", value.casefold())
    value = "".join(char for char in value if not unicodedata.combining(char))
    return re.sub(r"[^a-z0-9]+", " ", value).strip()


def matches_issuer(folder: str, spec: dict[str, Any]) -> bool:
    name = norm(folder)
    compact_name = name.replace(" ", "")
    aliases = {norm(alias) for alias in spec["aliases"]}
    return name in aliases or compact_name in {alias.replace(" ", "") for alias in aliases}


def git(args: list[str], *, cwd: Path | None = None, input_text: str | None = None) -> str:
    result = subprocess.run(
        ["git", *args], cwd=cwd, input=input_text, text=True,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=1800,
    )
    if result.returncode != 0:
        details = result.stderr.strip() or result.stdout.strip()
        raise subprocess.CalledProcessError(result.returncode, result.args, output=result.stdout, stderr=details)
    return result.stdout.strip()


def ensure_partial_clone(repo: str, clone_path: Path) -> str:
    if not (clone_path / ".git").exists():
        clone_path.parent.mkdir(parents=True, exist_ok=True)
        git(["clone", "--filter=blob:none", "--no-checkout", "--depth", "1", f"https://github.com/StampVault/{repo}.git", str(clone_path)])
    # Resolve the current source revision without checking it out yet. The
    # sparse file list must be installed before checkout or Git would populate
    # every (large) regional directory.
    git(["fetch", "--depth", "1", "origin"], cwd=clone_path)
    return git(["rev-parse", "FETCH_HEAD"], cwd=clone_path)


def get_root_directories(clone_path: Path, commit: str) -> list[str]:
    output = git(["ls-tree", "--name-only", "-d", commit], cwd=clone_path)
    return output.splitlines() if output else []


def selected_issuers(root_directories: list[str]) -> list[tuple[str, str]]:
    selected: list[tuple[str, str]] = []
    for folder in root_directories:
        for issuer_key, spec in ISSUERS.items():
            if matches_issuer(folder, spec):
                selected.append((folder, issuer_key))
                break
    return selected


def list_files(clone_path: Path, commit: str, folder: str) -> list[str]:
    output = git(["ls-tree", "-r", "--name-only", commit, "--", folder], cwd=clone_path)
    return output.splitlines() if output else []


def sparse_checkout(clone_path: Path, commit: str, patterns: list[str]) -> None:
    configured = subprocess.run(["git", "config", "--bool", "core.sparseCheckout"], cwd=clone_path, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if configured.returncode != 0 or configured.stdout.strip().casefold() != "true":
        git(["sparse-checkout", "init", "--no-cone"], cwd=clone_path)
    git(["sparse-checkout", "set", "--no-cone", "--skip-checks", "--stdin"], cwd=clone_path, input_text="\n".join(patterns) + "\n")
    git(["checkout", "-f", "--detach", commit], cwd=clone_path)


def read_db(db_path: Path, repo: str, source_path: str) -> list[dict[str, Any]]:
    connection = sqlite3.connect(f"file:{db_path.resolve().as_posix()}?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    try:
        tables = [row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
        records: list[dict[str, Any]] = []
        for table in tables:
            safe_table = table.replace('"', '""')
            columns = [row[1] for row in connection.execute(f'PRAGMA table_info("{safe_table}")')]
            for row in connection.execute(f'SELECT * FROM "{safe_table}"'):
                records.append({
                    "source_table": table,
                    "source_fields": {column: row[column] for column in columns},
                    "source_repository": repo,
                    "source_path": source_path,
                })
        return records
    finally:
        connection.close()


def issue_year(fields: dict[str, Any]) -> int | None:
    for key, value in fields.items():
        if value is None or not any(token in norm(str(key)) for token in ("year", "date", "issue", "issued")):
            continue
        match = re.search(r"(?<!\d)(18\d{2}|19\d{2}|20\d{2})(?!\d)", str(value))
        if match:
            return int(match.group(1))
    return None


def administration_suggestion(issuer_key: str, fields: dict[str, Any]) -> tuple[str, str]:
    boundary = SUCCESSOR_ISSUES_FROM.get(issuer_key)
    year = issue_year(fields)
    if not boundary:
        return ISSUERS[issuer_key]["administration"], "territory from source; postal administration requires review"
    if year is None:
        return ISSUERS[issuer_key]["administration"], "unresolved: issue year missing; review before import"
    transition_year, successor_name = boundary
    if year >= transition_year:
        return successor_name, "successor administration suggested by year; verify before import"
    return ISSUERS[issuer_key]["administration"], "Portuguese administration suggested by year; verify before import"


def record_id(fields: dict[str, Any]) -> str | None:
    for key, value in fields.items():
        if value is not None and norm(str(key)) in {"id", "stamp id", "stamp number", "catalog id"}:
            return Path(str(value)).stem.casefold()
    return None


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Pasta local para a captura e proveniência")
    parser.add_argument("--download-images", action="store_true", help="Incluir imagens licenciadas da fonte na captura local")
    parser.add_argument("--delay", type=float, default=0.05, help="Intervalo entre pedidos aos repositórios")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    captured_at = datetime.now(timezone.utc).isoformat()
    manifest: dict[str, Any] = {
        "source_name": "StampVault stamp data",
        "source_url": SOURCE_URL,
        "data_license": LICENSE,
        "license_url": LICENSE_URL,
        "attribution": ATTRIBUTION,
        "captured_at": captured_at,
        "review_status": "pending",
        "downloaded_images": args.download_images,
        "repositories": {},
        "record_count": 0,
        "image_count": 0,
    }
    records_path = args.output / "records.jsonl"
    images_path = args.output / "images.jsonl"
    if images_path.exists():
        images_path.unlink()

    with records_path.open("w", encoding="utf-8", newline="\n") as records_file:
        for repo in REPOSITORIES:
            clone_path = args.output / "source-repositories" / repo
            repo_meta: dict[str, Any] = {"databases": []}
            manifest["repositories"][repo] = repo_meta
            try:
                repo_meta["commit"] = ensure_partial_clone(repo, clone_path)
                commit = repo_meta["commit"]
                selected = selected_issuers(get_root_directories(clone_path, commit))
                patterns: list[str] = []
                source_files: dict[str, list[str]] = {}
                for folder, issuer_key in selected:
                    files = list_files(clone_path, commit, folder)
                    source_files[folder] = files
                    db_rel = next((name for name in files if name.casefold() == f"{folder}/data.db".casefold()), None)
                    if db_rel:
                        patterns.append("/" + db_rel)
                    if args.download_images:
                        patterns.extend("/" + name for name in files if "/images/" in name.casefold())
                sparse_checkout(clone_path, commit, patterns)
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired, OSError) as error:
                repo_meta["error"] = str(error)
                continue

            repo_count = 0
            for folder, issuer_key in selected:
                db_rel = next((name for name in source_files[folder] if name.casefold() == f"{folder}/data.db".casefold()), None)
                if not db_rel:
                    repo_meta["databases"].append({"territory_key": issuer_key, "path": folder, "error": "data.db was not listed in this source directory"})
                    continue
                db_path = clone_path / Path(db_rel)
                if not db_path.is_file():
                    repo_meta["databases"].append({"territory_key": issuer_key, "path": db_rel, "error": "data.db was not checked out"})
                    continue
                try:
                    rows = read_db(db_path, repo, db_rel)
                except sqlite3.Error as error:
                    repo_meta["databases"].append({"territory_key": issuer_key, "path": db_rel, "error": str(error)})
                    continue

                image_relpaths = [name for name in source_files[folder] if "/images/" in name.casefold()]
                images_by_id = {Path(name).stem.casefold(): name for name in image_relpaths}
                for row_index, record in enumerate(rows):
                    fields = record["source_fields"]
                    postal_admin, status_note = administration_suggestion(issuer_key, fields)
                    source_image = images_by_id.get(record_id(fields) or "")
                    local_image = None
                    if source_image and args.download_images:
                        source_path = clone_path / Path(source_image)
                        if source_path.is_file():
                            # The sparse-checkout file itself is the local
                            # image asset; avoid keeping a second 1+ GB copy.
                            local_image = str(source_path.relative_to(args.output))
                            with images_path.open("a", encoding="utf-8", newline="\n") as image_meta:
                                image_meta.write(json.dumps({
                                    "path": local_image,
                                    "source_url": f"https://github.com/StampVault/{repo}/blob/{repo_meta['commit']}/{source_image}",
                                    "sha256": sha256(source_path),
                                    "license": LICENSE,
                                    "license_url": LICENSE_URL,
                                    "attribution": ATTRIBUTION,
                                    "review_status": "pending",
                                }, ensure_ascii=False) + "\n")
                            manifest["image_count"] += 1
                    record.update({
                        "territory_key": issuer_key,
                        "postal_administration_suggestion": postal_admin,
                        "historical_status": status_note,
                        "source_image_path": source_image,
                        "image_local_path": local_image,
                        "source_license": LICENSE,
                        "source_license_url": LICENSE_URL,
                        "source_attribution": ATTRIBUTION,
                        "source_row": row_index,
                    })
                    records_file.write(json.dumps(record, ensure_ascii=False, default=str) + "\n")
                repo_count += len(rows)
                repo_meta["databases"].append({
                    "territory_key": issuer_key,
                    "postal_administration": ISSUERS[issuer_key]["administration"],
                    "path": db_rel,
                    "rows": len(rows),
                    "database_sha256": sha256(db_path),
                    "image_paths_available": len(image_relpaths),
                })
                time.sleep(args.delay)
            repo_meta["captured_rows"] = repo_count
            manifest["record_count"] += repo_count

    (args.output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Capturados {manifest['record_count']} registos preliminares e {manifest['image_count']} imagens; manifesto: {args.output / 'manifest.json'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
