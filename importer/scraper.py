from __future__ import annotations

import argparse
import hashlib
import json
import mimetypes
import re
import sys
import time
import tomllib
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup, Tag


ROOT = Path(__file__).resolve().parents[1]
USER_AGENT = "ArquivoFilatelicoLocal/0.1 (catalogo pessoal; contacto a configurar)"
MAX_IMAGE_BYTES = 20 * 1024 * 1024
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
ALLOWED_IMAGE_RIGHTS = {"permission_granted", "licensed", "public_domain"}


class ImportErrorMessage(Exception):
    pass


@dataclass(frozen=True)
class Source:
    code: str
    title: str
    organisation: str
    start_urls: list[str]
    allowed_domains: list[str]
    delay: float
    max_pages: int
    max_records: int
    respect_robots: bool
    content_signal_use: str
    selectors: dict
    images: dict


def load_source(config_path: Path, code: str) -> Source:
    try:
        document = tomllib.loads(config_path.read_text(encoding="utf-8"))
    except (OSError, tomllib.TOMLDecodeError) as error:
        raise ImportErrorMessage(f"Não foi possível ler a configuração TOML: {error}") from error

    for entry in document.get("sources", []):
        if entry.get("code") != code:
            continue
        source = Source(
            code=str(entry.get("code", "")),
            title=str(entry.get("title", "")),
            organisation=str(entry.get("organisation", "")),
            start_urls=list(entry.get("start_urls", [])),
            allowed_domains=[str(host).lower() for host in entry.get("allowed_domains", [])],
            delay=max(1.0, float(entry.get("request_delay_seconds", 2))),
            max_pages=max(1, min(500, int(entry.get("max_pages", 20)))),
            max_records=max(1, min(10000, int(entry.get("max_records", 500)))),
            respect_robots=bool(entry.get("respect_robots_txt", True)),
            content_signal_use=str(entry.get("content_signal_use", "reference")),
            selectors=dict(entry.get("selectors", {})),
            images=dict(entry.get("images", {})),
        )
        if not source.title or not source.start_urls or not source.allowed_domains:
            raise ImportErrorMessage("A fonte precisa de título, URL inicial e domínio permitido.")
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,62}", source.code):
            raise ImportErrorMessage("O código da fonte só pode conter letras minúsculas, números e hífen.")
        if source.content_signal_use == "no":
            raise ImportErrorMessage("A fonte declarou Content-Signal use=no; a captura foi bloqueada.")
        if not source.selectors.get("record") or not source.selectors.get("fields"):
            raise ImportErrorMessage("Defina o selector de registos e pelo menos os campos publicados pela fonte.")
        for start_url in source.start_urls:
            assert_allowed_url(source, start_url)
        return source

    raise ImportErrorMessage(f"A fonte '{code}' não existe na configuração.")


def assert_allowed_url(source: Source, url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ImportErrorMessage(f"Só são permitidos URLs HTTPS: {url}")
    hostname = parsed.hostname.lower()
    if not any(hostname == domain or hostname.endswith(f".{domain}") for domain in source.allowed_domains):
        raise ImportErrorMessage(f"O domínio não está autorizado na configuração da fonte: {hostname}")


class Crawler:
    def __init__(self, source: Source) -> None:
        self.source = source
        self.session = requests.Session()
        self.session.headers.update({"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml,image/*;q=0.8,*/*;q=0.5"})
        self.last_request = 0.0
        self.robots: dict[str, RobotFileParser] = {}
        self.content_signal: dict[str, str] = {}

    def _wait(self) -> None:
        remaining = self.source.delay - (time.monotonic() - self.last_request)
        if remaining > 0:
            time.sleep(remaining)

    def _robots_for(self, url: str) -> RobotFileParser:
        origin = f"{urlparse(url).scheme}://{urlparse(url).netloc}"
        if origin not in self.robots:
            robots_url = f"{origin}/robots.txt"
            self._wait()
            response = self.session.get(robots_url, timeout=20)
            self.last_request = time.monotonic()
            if response.status_code >= 400:
                raise ImportErrorMessage(f"Não foi possível verificar robots.txt em {origin}; captura interrompida.")
            parser = RobotFileParser(robots_url)
            parser.parse(response.text.splitlines())
            self.robots[origin] = parser
            for line in response.text.splitlines():
                match = re.match(r"\s*Content-Signal:\s*([^\r\n]+)", line, re.IGNORECASE)
                if match:
                    for signal in match.group(1).split(","):
                        if "=" in signal:
                            key, value = signal.strip().split("=", 1)
                            self.content_signal[f"{origin}:{key.strip().lower()}"] = value.strip().lower()
        return self.robots[origin]

    def get(self, url: str, *, image: bool = False) -> requests.Response:
        assert_allowed_url(self.source, url)
        if self.source.respect_robots and not self._robots_for(url).can_fetch(USER_AGENT, url):
            raise ImportErrorMessage(f"robots.txt não permite a captura: {url}")
        self._wait()
        response = self.session.get(url, timeout=30, stream=image, allow_redirects=False)
        self.last_request = time.monotonic()
        if response.is_redirect or response.is_permanent_redirect:
            location = response.headers.get("Location")
            if not location:
                raise ImportErrorMessage("Redireccionamento sem destino.")
            target = urljoin(url, location)
            assert_allowed_url(self.source, target)
            self._wait()
            response = self.session.get(target, timeout=30, stream=image, allow_redirects=False)
            self.last_request = time.monotonic()
            if response.is_redirect or response.is_permanent_redirect:
                raise ImportErrorMessage("Foram detectados redireccionamentos em cadeia; captura interrompida.")
        response.raise_for_status()
        final_url = response.url
        assert_allowed_url(self.source, final_url)
        return response

    def robots_signal(self, url: str, signal: str) -> str | None:
        parsed = urlparse(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"
        self._robots_for(url)
        return self.content_signal.get(f"{origin}:{signal}")


def text_for(element: Tag | None) -> str | None:
    if element is None:
        return None
    value = " ".join(element.stripped_strings)
    return value or None


def field_value(container: Tag, selector: str) -> str | None:
    if not selector:
        return None
    if selector.startswith("@"):
        value = container.get(selector[1:])
        if isinstance(value, list):
            return " ".join(str(part) for part in value)
        return str(value).strip() if value is not None else None
    return text_for(container.select_one(selector))


def discover_image_urls(container: Tag, selector: str, page_url: str) -> list[dict[str, str | None]]:
    if not selector:
        return []
    found: list[dict[str, str | None]] = []
    seen: set[str] = set()
    for element in container.select(selector):
        raw_url = element.get("src") or element.get("data-src") or element.get("data-original")
        if not raw_url and element.name == "source":
            raw_url = element.get("srcset", "").split(",")[0].strip().split(" ")[0]
        if not raw_url:
            continue
        absolute_url = urljoin(page_url, str(raw_url))
        if absolute_url in seen:
            continue
        seen.add(absolute_url)
        found.append({"url": absolute_url, "alt": element.get("alt"), "local_path": None, "sha256": None})
    return found


def image_extension(url: str, content_type: str) -> str:
    url_extension = Path(urlparse(url).path).suffix.lower()
    if url_extension in IMAGE_EXTENSIONS:
        return ".jpg" if url_extension == ".jpeg" else url_extension
    extension = mimetypes.guess_extension(content_type.split(";", 1)[0].strip().lower()) or ""
    if extension == ".jpe":
        extension = ".jpg"
    if extension not in IMAGE_EXTENSIONS:
        raise ImportErrorMessage(f"Formato de imagem não suportado: {content_type}")
    return extension


def signature_extension(data: bytes) -> str:
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return ".webp"
    if data.startswith((b"II*\x00", b"MM\x00*")):
        return ".tif"
    raise ImportErrorMessage("Os bytes recebidos não correspondem a uma imagem suportada.")


def download_image(crawler: Crawler, source: Source, image: dict, run_images: Path) -> None:
    response = crawler.get(str(image["url"]), image=True)
    content_type = response.headers.get("Content-Type", "").lower()
    if not content_type.startswith("image/"):
        raise ImportErrorMessage(f"A URL não devolveu uma imagem: {image['url']}")
    length = int(response.headers.get("Content-Length", "0") or 0)
    if length > MAX_IMAGE_BYTES:
        raise ImportErrorMessage(f"A imagem excede o limite de {MAX_IMAGE_BYTES} bytes.")
    data = bytearray()
    for chunk in response.iter_content(chunk_size=64 * 1024):
        data.extend(chunk)
        if len(data) > MAX_IMAGE_BYTES:
            raise ImportErrorMessage(f"A imagem excede o limite de {MAX_IMAGE_BYTES} bytes.")
    if not data:
        raise ImportErrorMessage("A imagem recebida está vazia.")
    detected_extension = signature_extension(bytes(data))
    declared_extension = image_extension(str(image["url"]), content_type)
    if detected_extension != declared_extension and not (detected_extension == ".tif" and declared_extension == ".tiff"):
        raise ImportErrorMessage("A extensão, o tipo MIME e o conteúdo da imagem não coincidem.")
    digest = hashlib.sha256(data).hexdigest()
    extension = detected_extension
    target = run_images / f"{digest}{extension}"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    image["local_path"] = target.relative_to(ROOT).as_posix()
    image["sha256"] = digest


def extract_records(source: Source, crawler: Crawler, include_images: bool) -> tuple[list[dict], list[str]]:
    queue = list(source.start_urls)
    visited_pages: set[str] = set()
    visited_records: set[str] = set()
    records: list[dict] = []
    image_selector = str(source.selectors.get("image", ""))
    field_selectors = dict(source.selectors.get("fields", {}))
    record_selector = str(source.selectors["record"])
    link_selector = str(source.selectors.get("record_link", ""))
    next_selector = str(source.selectors.get("next_page", ""))

    while queue and len(visited_pages) < source.max_pages and len(records) < source.max_records:
        page_url = queue.pop(0)
        if page_url in visited_pages:
            continue
        visited_pages.add(page_url)
        response = crawler.get(page_url)
        soup = BeautifulSoup(response.text, "html.parser")
        elements = soup.select(record_selector)

        for record_index, listing_element in enumerate(elements):
            if len(records) >= source.max_records:
                break
            target_url = response.url
            detail_response = response
            scope = listing_element
            if link_selector:
                anchor = listing_element if link_selector == "@self" else listing_element.select_one(link_selector)
                if anchor is None or not anchor.get("href"):
                    continue
                target_url = urljoin(response.url, str(anchor.get("href")))
                assert_allowed_url(source, target_url)
                detail_response = crawler.get(target_url)
                scope = BeautifulSoup(detail_response.text, "html.parser")
                identity = target_url
            else:
                listing_text = text_for(listing_element) or str(record_index)
                identity_hash = hashlib.sha256(listing_text.encode("utf-8")).hexdigest()[:16]
                target_url = f"{response.url}#record-{identity_hash}"
                identity = target_url
            if identity in visited_records:
                continue
            visited_records.add(identity)
            values = {name: field_value(scope, str(selector)) for name, selector in field_selectors.items()}
            if values.get("issue_year"):
                year_match = re.search(r"\b(?:18|19|20)\d{2}\b", values["issue_year"] or "")
                values["issue_year"] = year_match.group(0) if year_match else None
            detail = scope if isinstance(scope, BeautifulSoup) else scope
            title = values.get("title") or text_for(detail.select_one("h1")) or (detail.title.string.strip() if detail.title and detail.title.string else None)
            if not title:
                continue

            source_page_url = detail_response.url
            images = discover_image_urls(scope, image_selector, source_page_url)
            if include_images:
                rights_status = str(source.images.get("rights_status", "unknown"))
                licence_name = str(source.images.get("licence_name", "")).strip()
                licence_url = str(source.images.get("licence_url", "")).strip()
                if not source.images.get("download_allowed") or rights_status not in ALLOWED_IMAGE_RIGHTS or not (licence_name or licence_url):
                    raise ImportErrorMessage("A fonte não tem autorização/licença de imagem documentada; os URLs ficam apenas registados.")
                for image in images:
                    download_image(crawler, source, image, ROOT / "storage" / "images" / source.code)

            records.append({
                "external_identifier": target_url,
                "title": title,
                "fields": {key: value for key, value in values.items() if value is not None},
                "listing_excerpt": text_for(listing_element),
                "source": {
                    "code": source.code,
                    "title": source.title,
                    "organisation": source.organisation,
                    "url": source_page_url,
                    "accessed_at": datetime.now(timezone.utc).isoformat(),
                    "content_signal_use": source.content_signal_use,
                    "licence_name": source.images.get("licence_name", "") or None,
                    "licence_url": source.images.get("licence_url", "") or None,
                    "attribution": source.images.get("attribution", "") or None,
                },
                "images": images,
                "validation_status": "pending",
            })

        if next_selector and len(visited_pages) < source.max_pages:
            next_link = soup.select_one(next_selector)
            if next_link and next_link.get("href"):
                next_url = urljoin(response.url, str(next_link.get("href")))
                assert_allowed_url(source, next_url)
                if next_url not in visited_pages:
                    queue.append(next_url)

    return records, sorted(visited_pages)


def main() -> int:
    parser = argparse.ArgumentParser(description="Captura fontes filatélicas para revisão local.")
    parser.add_argument("--config", type=Path, default=Path(__file__).with_name("sources.toml"))
    parser.add_argument("--source", required=True, help="Código de uma fonte definida no TOML.")
    parser.add_argument("--include-images", action="store_true", help="Copia imagens apenas se a fonte documentar autorização/licença.")
    args = parser.parse_args()

    try:
        source = load_source(args.config, args.source)
        started_at = datetime.now(timezone.utc).isoformat()
        crawler = Crawler(source)
        for url in source.start_urls:
            signal = crawler.robots_signal(url, "use")
            if signal == "no":
                raise ImportErrorMessage("robots.txt declarou Content-Signal use=no; captura bloqueada.")
            if signal == "reference" and source.content_signal_use == "full":
                raise ImportErrorMessage("robots.txt permite apenas utilização de referência; a configuração pede captura integral.")

        records, visited_pages = extract_records(source, crawler, args.include_images)
        if not records:
            raise ImportErrorMessage("Não foram encontrados registos. Reveja os seletores da fonte; nenhum dado foi inventado.")

        run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ") + "_" + source.code
        run_directory = ROOT / "importer" / "runs" / run_id
        run_directory.mkdir(parents=True, exist_ok=False)
        records_path = run_directory / "records.jsonl"
        with records_path.open("w", encoding="utf-8", newline="\n") as output:
            for record in records:
                output.write(json.dumps(record, ensure_ascii=False) + "\n")

        manifest = {
            "run_id": run_id,
            "status": "pending_review",
            "source": {
                "code": source.code,
                "title": source.title,
                "organisation": source.organisation,
                "url": source.start_urls[0],
                "licence_name": source.images.get("licence_name", "") or None,
                "licence_url": source.images.get("licence_url", "") or None,
                "rights_status": source.images.get("rights_status", "unknown"),
                "download_allowed": bool(source.images.get("download_allowed")),
            },
            "started_at": started_at,
            "pages_visited": visited_pages,
            "record_count": len(records),
            "images_downloaded": sum(1 for record in records for image in record["images"] if image["local_path"]),
            "content_signal_use": source.content_signal_use,
            "review_required": True,
        }
        (run_directory / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Lote criado para revisão: {run_directory.relative_to(ROOT)}")
        print(f"Registos: {len(records)}; páginas: {len(visited_pages)}; imagens copiadas: {manifest['images_downloaded']}")
        return 0
    except (ImportErrorMessage, requests.RequestException) as error:
        print(f"Importação interrompida: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
