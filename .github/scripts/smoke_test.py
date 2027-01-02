#!/usr/bin/env python3
"""Lightweight static and browser smoke tests for Honeycat Arcade.

Static checks rely exclusively on the Python standard library so they can run
anywhere without extra dependencies. Pass ``--browser`` (used in CI) to also
execute an end-to-end Playwright Chromium smoke test against a local HTTP
server.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import runpy
import shutil
import struct
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

REPO_ROOT = Path(
    os.environ.get(
        "HONEYCAT_REPO_ROOT",
        str(Path(__file__).resolve().parents[2]),
    )
).resolve()
TRUSTED_REPO_ROOT = Path(
    os.environ.get(
        "HONEYCAT_TRUSTED_REPO_ROOT",
        str(Path(__file__).resolve().parents[2]),
    )
).resolve()
STAGING_MODE = False

EXTERNAL_SCHEMES = (
    "http://",
    "https://",
    "//",
    "mailto:",
    "tel:",
    "data:",
    "javascript:",
)


class _AssetReferenceParser(HTMLParser):
    """Collect local ``<link href>`` and ``<script src>`` references from HTML."""

    def __init__(self) -> None:
        super().__init__()
        self.references: list[tuple[str, str]] = []

    def handle_starttag(
        self, tag: str, attrs: list[tuple[str, str | None]]
    ) -> None:
        tag_lower = tag.lower()
        attr_map = {name.lower(): value for name, value in attrs}
        if tag_lower == "link" and attr_map.get("href"):
            self.references.append(("link[href]", attr_map["href"] or ""))
        elif tag_lower == "script" and attr_map.get("src"):
            self.references.append(("script[src]", attr_map["src"] or ""))


class _SeoMetadataParser(HTMLParser):
    """Collect robots, canonical, and Open Graph URLs from one HTML document."""

    def __init__(self) -> None:
        super().__init__()
        self.robots: list[str] = []
        self.canonicals: list[str] = []
        self.open_graph_urls: list[str] = []

    def handle_starttag(
        self, tag: str, attrs: list[tuple[str, str | None]]
    ) -> None:
        attributes = {name.lower(): value or "" for name, value in attrs}
        if tag.lower() == "meta" and attributes.get("name", "").lower() == "robots":
            self.robots.append(attributes.get("content", "").strip().lower())
        if tag.lower() == "meta" and attributes.get("property", "").lower() == "og:url":
            self.open_graph_urls.append(attributes.get("content", "").strip())
        if (
            tag.lower() == "link"
            and "canonical" in attributes.get("rel", "").lower().split()
        ):
            self.canonicals.append(attributes.get("href", "").strip())


def _is_external_or_anchor(target: str) -> bool:
    stripped = target.strip()
    if not stripped or stripped.startswith("#"):
        return True
    lowered = stripped.lower()
    return any(lowered.startswith(prefix) for prefix in EXTERNAL_SCHEMES)


def _resolve_local_path(base_dir: Path, raw_target: str) -> Path | None:
    """Resolve a local relative target inside REPO_ROOT, or return None if external."""
    target = raw_target.strip()
    if target.startswith("<") and target.endswith(">"):
        target = target[1:-1].strip()
    else:
        # Strip optional Markdown link title such as: (path/to/file.md "title")
        target = target.split()[0] if target else ""

    if _is_external_or_anchor(target):
        return None

    parsed = urllib.parse.urlsplit(target)
    if parsed.scheme or parsed.netloc:
        return None

    rel_path = urllib.parse.unquote(parsed.path)
    if not rel_path:
        return None

    if rel_path.startswith("/"):
        candidate = (REPO_ROOT / rel_path.lstrip("/")).resolve()
    else:
        candidate = (base_dir / rel_path).resolve()

    return candidate


def _is_within_repo(path: Path) -> bool:
    try:
        path.relative_to(REPO_ROOT.resolve())
        return True
    except ValueError:
        return False


def check_index_assets() -> list[str]:
    """Verify all local <link href> and <script src> assets in index.html exist."""
    index_path = REPO_ROOT / "index.html"
    if not index_path.is_file():
        return [f"Missing entry file: {index_path}"]

    parser = _AssetReferenceParser()
    parser.feed(index_path.read_text(encoding="utf-8"))

    errors: list[str] = []
    checked = 0

    for tag_desc, raw_ref in parser.references:
        resolved = _resolve_local_path(index_path.parent, raw_ref)
        if resolved is None:
            continue
        checked += 1
        if not _is_within_repo(resolved):
            errors.append(
                f"index.html {tag_desc} points outside repository: {raw_ref}"
            )
        elif not resolved.is_file():
            errors.append(
                f"index.html {tag_desc} target does not exist: {raw_ref}"
            )

    if checked == 0:
        errors.append("No local <link href> or <script src> assets found in index.html")

    print(f"[static] index.html asset check: {checked} local reference(s) checked")
    return errors


def check_test_tree() -> list[str]:
    """Reject symlinks and special files before reading untrusted site content."""
    if not REPO_ROOT.is_dir():
        return [f"Test site root is not a directory: {REPO_ROOT}"]

    errors: list[str] = []
    for current, directories, files in os.walk(REPO_ROOT, followlinks=False):
        current_path = Path(current)
        directories[:] = [
            name for name in directories if name not in {".git", ".github"}
        ]
        for name in directories + files:
            path = current_path / name
            path.lstat()
            if path.is_symlink():
                errors.append(f"Test site contains a symbolic link: {path.relative_to(REPO_ROOT)}")
            elif name in directories and not path.is_dir():
                errors.append(f"Test site contains a non-directory: {path.relative_to(REPO_ROOT)}")
            elif name in files and not path.is_file():
                errors.append(f"Test site contains a non-regular file: {path.relative_to(REPO_ROOT)}")
    return errors


def _strip_markdown_code(markdown_text: str) -> str:
    """Remove fenced code blocks and inline code spans before link extraction."""
    without_fences = re.sub(r"```[\s\S]*?```", "", markdown_text)
    without_inline = re.sub(r"`[^`\n]*`", "", without_fences)
    return without_inline


def check_readme_links() -> list[str]:
    """Verify all local Markdown links in README.md point to existing files."""
    readme_path = REPO_ROOT / "README.md"
    if not readme_path.is_file():
        return [f"Missing documentation file: {readme_path}"]

    content = _strip_markdown_code(readme_path.read_text(encoding="utf-8"))
    link_pattern = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")

    errors: list[str] = []
    checked = 0

    for match in link_pattern.finditer(content):
        raw_target = match.group(1)
        resolved = _resolve_local_path(readme_path.parent, raw_target)
        if resolved is None:
            continue
        checked += 1
        if not _is_within_repo(resolved):
            errors.append(
                f"README.md link points outside repository: {raw_target}"
            )
        elif not resolved.exists():
            errors.append(
                f"README.md link target does not exist: {raw_target}"
            )

    print(f"[static] README.md link check: {checked} local link(s) checked")
    return errors


def check_official_urls_and_catalog() -> list[str]:
    """Ensure public documentation uses the verified Pages and repository URLs."""
    errors: list[str] = []
    official_site = "https://nekoshiba-trio.github.io/honeycat-arcade/"
    official_repo = "https://github.com/nekoshiba-trio/honeycat-arcade"

    for relative_path in ("README.md", "CONTRIBUTING.md"):
        path = REPO_ROOT / relative_path
        if not path.is_file():
            errors.append(f"Missing public documentation: {relative_path}")
            continue
        content = path.read_text(encoding="utf-8")
        if "honeycatray.github.io/honeycat-arcade" in content:
            errors.append(
                f"{relative_path} contains a legacy Pages URL"
            )
        if "github.com/HoneycatRay/honeycat-arcade" in content:
            errors.append(
                f"{relative_path} contains a legacy repository URL"
            )

    readme = REPO_ROOT / "README.md"
    if readme.is_file():
        content = readme.read_text(encoding="utf-8")
        if official_site not in content:
            errors.append("README.md does not contain the verified official Pages URL")
        if official_repo not in content:
            errors.append("README.md does not contain the verified repository URL")

    manifest_path = REPO_ROOT / "js" / "games-manifest.js"
    if manifest_path.is_file():
        manifest = manifest_path.read_text(encoding="utf-8")
        manifest_ids = re.findall(r'^\s*id:\s*"([^"]+)",', manifest, re.MULTILINE)
        if len(manifest_ids) != 7:
            errors.append(
                f"Expected 7 manifest games for P0 catalog, found {len(manifest_ids)}"
            )
        if readme.is_file():
            readme_content = readme.read_text(encoding="utf-8")
            missing_names = []
            for game_id in manifest_ids:
                if game_id == "snake" and "貪吃蛇" not in readme_content:
                    missing_names.append("貪吃蛇")
                elif game_id == "2048" and "2048" not in readme_content:
                    missing_names.append("2048")
                elif game_id == "breakout" and "打磚塊" not in readme_content:
                    missing_names.append("打磚塊")
                elif game_id == "minesweeper" and "踩地雷" not in readme_content:
                    missing_names.append("踩地雷")
                elif game_id == "tetris" and "俄羅斯方塊" not in readme_content:
                    missing_names.append("俄羅斯方塊")
                elif game_id == "flappy-sky" and "Flappy Sky" not in readme_content:
                    missing_names.append("Flappy Sky")
                elif game_id == "honeycat-volleyball" and "蜂蜜貓打排球" not in readme_content:
                    missing_names.append("蜂蜜貓打排球")
            if missing_names:
                errors.append(
                    "README.md public catalog misses manifest games: "
                    + ", ".join(missing_names)
                )

    print("[static] Official URL and public game catalog check")
    return errors


def check_home_seo() -> list[str]:
    """Verify the homepage SEO foundation and index-only sitemap."""
    errors: list[str] = []
    index_path = REPO_ROOT / "index.html"
    if not index_path.is_file():
        return ["Missing index.html for homepage SEO check"]

    index = index_path.read_text(encoding="utf-8")
    official_url = "https://nekoshiba-trio.github.io/honeycat-arcade/"

    title_match = re.search(r"<title>([^<]+)</title>", index, re.IGNORECASE)
    if not title_match or not title_match.group(1).strip():
        errors.append("index.html is missing a non-empty title")
    if "name=\"description\"" not in index:
        errors.append("index.html is missing meta description")
    if f'href="{official_url}"' not in index:
        errors.append("index.html canonical does not point to the official homepage")
    if f'property="og:url" content="{official_url}"' not in index:
        errors.append("index.html Open Graph URL does not point to the official homepage")
    expected_robots = "noindex, nofollow" if STAGING_MODE else "index, follow"
    if f'<meta name="robots" content="{expected_robots}">' not in index:
        errors.append(f"index.html robots metadata must be {expected_robots}")
    if "https://nekoshiba-trio.github.io/honeycat-arcade-staging" in index:
        errors.append("index.html contains a Staging URL in SEO metadata")
    if "application/ld+json" not in index:
        errors.append("index.html is missing JSON-LD")
    if '"name": "Honeycat Arcade"' not in index:
        errors.append("index.html JSON-LD name is not Honeycat Arcade")
    json_ld_match = re.search(
        r'<script type="application/ld\+json">\s*([\s\S]*?)\s*</script>',
        index,
    )
    if not json_ld_match:
        errors.append("index.html WebSite JSON-LD is missing")
    else:
        try:
            website_data = json.loads(json_ld_match.group(1))
            if website_data.get("@type") != "WebSite":
                errors.append("index.html JSON-LD is not a WebSite")
        except json.JSONDecodeError as error:
            errors.append(f"index.html JSON-LD is invalid: {error}")
    if "property=\"og:" not in index:
        errors.append("index.html is missing Open Graph metadata")
    if "honeycat-arcade.png" not in index:
        errors.append("index.html is missing the Open Graph image")
    if "seo-answer" not in index or "離線條件" not in index:
        errors.append("index.html is missing answer-first homepage content")

    og_path = REPO_ROOT / "assets" / "og" / "honeycat-arcade.png"
    if not og_path.is_file():
        errors.append("Missing Open Graph image asset")
    else:
        with og_path.open("rb") as image:
            header = image.read(24)
        if len(header) >= 24:
            width, height = struct.unpack(">II", header[16:24])
            if (width, height) != (1200, 630):
                errors.append(
                    f"Open Graph image dimensions are {width}x{height}; expected 1200x630"
                )

    sitemap_path = REPO_ROOT / "sitemap.xml"
    if not sitemap_path.is_file():
        errors.append("Missing sitemap.xml")
    else:
        sitemap = sitemap_path.read_text(encoding="utf-8")
        locs = re.findall(r"<loc>([^<]+)</loc>", sitemap)
        try:
            ET.fromstring(sitemap)
        except ET.ParseError as error:
            errors.append(f"sitemap.xml is not valid XML: {error}")
        if STAGING_MODE and locs:
            errors.append("Staging sitemap must not contain URLs")
        elif not STAGING_MODE and official_url not in locs:
            errors.append("sitemap.xml must contain the official homepage")
        if "<lastmod>" in sitemap:
            errors.append("sitemap.xml must not add unverified lastmod values")

    print("[static] Homepage SEO and sitemap check")
    return errors


def check_game_seo_pages() -> list[str]:
    """Verify static game pages and sitemap agree with the Manifest."""
    errors: list[str] = []
    index_path = REPO_ROOT / "index.html"
    if not index_path.is_file():
        return ["Missing index.html for game SEO breadcrumb check"]

    homepage = index_path.read_text(encoding="utf-8")
    game_grid_ids = re.findall(r'\bid=["\']gameGrid["\']', homepage)
    if len(game_grid_ids) != 1:
        errors.append(
            f"index.html has {len(game_grid_ids)} gameGrid IDs; expected exactly 1"
        )

    manifest_path = REPO_ROOT / "js" / "games-manifest.js"
    if not manifest_path.is_file():
        return ["Missing games manifest for SEO page check"]

    manifest = manifest_path.read_text(encoding="utf-8")
    game_ids = re.findall(r'^\s*id:\s*"([^"]+)",', manifest, re.MULTILINE)
    generator_path = TRUSTED_REPO_ROOT / ".github" / "scripts" / "generate_seo_pages.py"
    generator = runpy.run_path(str(generator_path))
    generator["page_template"].__globals__["STAGING"] = STAGING_MODE
    generated_pages = {
        str(game["id"]): generator["page_template"](game)
        for game in generator["parse_manifest"]()
    }

    def breadcrumb_targets(page: str) -> list[str]:
        breadcrumb = re.search(
            r'<ol class="seo-breadcrumb">([\s\S]*?)</ol>',
            page,
        )
        if not breadcrumb:
            return []
        return re.findall(r'<a\b[^>]*href="([^"]+)"', breadcrumb.group(1))

    sitemap_path = REPO_ROOT / "sitemap.xml"
    sitemap = sitemap_path.read_text(encoding="utf-8") if sitemap_path.is_file() else ""

    for game_id in game_ids:
        canonical = f"https://nekoshiba-trio.github.io/honeycat-arcade/games/{game_id}/"
        page_path = REPO_ROOT / "games" / game_id / "index.html"
        if not page_path.is_file():
            errors.append(f"Missing static SEO page: games/{game_id}/index.html")
            continue
        page = page_path.read_text(encoding="utf-8")
        expected_robots = "noindex, nofollow" if STAGING_MODE else "index, follow"
        if f'<meta name="robots" content="{expected_robots}">' not in page:
            errors.append(
                f"games/{game_id}/index.html robots metadata must be {expected_robots}"
            )
        if f'<link rel="canonical" href="{canonical}">' not in page:
            errors.append(f"games/{game_id}/index.html has the wrong canonical")
        if "<h1>" not in page:
            errors.append(f"games/{game_id}/index.html is missing h1")
        if "立即遊玩" not in page:
            errors.append(f"games/{game_id}/index.html is missing play link")
        json_ld_match = re.search(
            r'<script type="application/ld\+json">([\s\S]*?)</script>',
            page,
        )
        if not json_ld_match:
            errors.append(f"games/{game_id}/index.html is missing JSON-LD")
        else:
            try:
                json_ld = json.loads(json_ld_match.group(1))
                types = {
                    item.get("@type")
                    for item in json_ld
                    if isinstance(item, dict)
                }
                if not {"VideoGame", "BreadcrumbList", "FAQPage"}.issubset(types):
                    errors.append(
                        f"games/{game_id}/index.html has incomplete JSON-LD types"
                    )
            except json.JSONDecodeError as error:
                errors.append(
                    f"games/{game_id}/index.html JSON-LD is invalid: {error}"
                )
        generated_page = generated_pages.get(game_id)
        if generated_page is None:
            errors.append(
                f"SEO page generator did not produce a page for {game_id}"
            )
        elif generated_page != page:
            errors.append(
                f"games/{game_id}/index.html differs from generator output"
            )
        expected_breadcrumbs = ["../../", "../../#gameGrid"]
        generated_breadcrumbs = (
            breadcrumb_targets(generated_page) if generated_page is not None else []
        )
        if generated_breadcrumbs != expected_breadcrumbs:
            errors.append(
                f"SEO page generator has incorrect breadcrumb links for {game_id}: "
                f"{generated_breadcrumbs!r}"
            )
        actual_breadcrumbs = breadcrumb_targets(page)
        if actual_breadcrumbs != expected_breadcrumbs:
            errors.append(
                f"games/{game_id}/index.html has incorrect breadcrumb links: "
                f"{actual_breadcrumbs!r}"
            )
        if not STAGING_MODE and canonical not in sitemap:
            errors.append(f"sitemap.xml is missing canonical for {game_id}")

    if sitemap:
        locs = re.findall(r"<loc>([^<]+)</loc>", sitemap)
        if len(locs) != len(set(locs)):
            errors.append("sitemap.xml contains duplicate URLs")
        if STAGING_MODE and locs:
            errors.append("Staging sitemap must not contain URLs")
        elif not STAGING_MODE and len(locs) != len(game_ids) + 1:
            errors.append(
                f"sitemap.xml has {len(locs)} URLs; expected {len(game_ids) + 1}"
            )

    print("[static] Static game SEO page and sitemap check")
    return errors


def check_staging_metadata() -> list[str]:
    """Ensure Staging is noindex while all canonical URLs remain in Production."""
    errors: list[str] = []
    index_path = REPO_ROOT / "index.html"
    generator_path = TRUSTED_REPO_ROOT / ".github" / "scripts" / "generate_seo_pages.py"
    if not index_path.is_file() or not generator_path.is_file():
        return ["Missing homepage or SEO generator for Staging metadata check"]

    generator = runpy.run_path(str(generator_path))
    official_base = "https://nekoshiba-trio.github.io/honeycat-arcade"
    staging_base = "https://nekoshiba-trio.github.io/honeycat-arcade-staging"
    staged_home = generator["staging_homepage"](
        index_path.read_text(encoding="utf-8")
    )
    if '<meta name="robots" content="noindex, nofollow">' not in staged_home:
        errors.append("Staging homepage is missing noindex, nofollow")
    if f'<link rel="canonical" href="{official_base}/">' not in staged_home:
        errors.append("Staging homepage canonical does not point to Production")
    if staging_base in staged_home:
        errors.append("Staging homepage metadata contains a Staging URL")

    suggestion_path = REPO_ROOT / "suggestion.html"
    if suggestion_path.is_file():
        suggestion = suggestion_path.read_text(encoding="utf-8")
        if (
            STAGING_MODE
            and '<meta name="robots" content="noindex, nofollow">' not in suggestion
        ):
            errors.append("Staging suggestion page is missing noindex, nofollow")
        staged_suggestion = generator["staging_html_document"](
            suggestion,
            f"{official_base}/suggestion.html",
        )
        if '<meta name="robots" content="noindex, nofollow">' not in staged_suggestion:
            errors.append("Staging suggestion page is missing noindex, nofollow")
        if f'<link rel="canonical" href="{official_base}/suggestion.html">' not in staged_suggestion:
            errors.append("Staging suggestion page canonical does not point to Production")
        if f'<meta property="og:url" content="{official_base}/suggestion.html">' not in staged_suggestion:
            errors.append("Staging suggestion page og:url does not point to Production")

    ld_match = re.search(
        r'<script type="application/ld\+json">\s*([\s\S]*?)\s*</script>',
        staged_home,
    )
    if not ld_match:
        errors.append("Staging homepage is missing JSON-LD")
    else:
        try:
            website_data = json.loads(ld_match.group(1))
            if website_data.get("url") != f"{official_base}/":
                errors.append("Staging WebSite JSON-LD URL does not point to Production")
        except json.JSONDecodeError as error:
            errors.append(f"Staging homepage JSON-LD is invalid: {error}")

    generator["page_template"].__globals__["STAGING"] = True
    games = generator["parse_manifest"]()
    for game in games:
        game_id = str(game["id"])
        canonical = f"{official_base}/games/{game_id}/"
        page = generator["page_template"](game)
        if '<meta name="robots" content="noindex, nofollow">' not in page:
            errors.append(f"Staging page for {game_id} is missing noindex, nofollow")
        if f'<link rel="canonical" href="{canonical}">' not in page:
            errors.append(f"Staging page canonical for {game_id} does not point to Production")
        if f'<meta property="og:url" content="{canonical}">' not in page:
            errors.append(f"Staging page og:url for {game_id} does not point to Production")
        if staging_base in page:
            errors.append(f"Staging page metadata for {game_id} contains a Staging URL")

    if "<loc>" in generator["sitemap_template"](games, True):
        errors.append("Staging sitemap must not advertise Staging URLs")

    print("[static] Staging noindex and Production canonical check")
    return errors


def check_staging_html_documents() -> list[str]:
    """Require noindex on every HTML document in the Staging site tree."""
    if not STAGING_MODE:
        return []

    errors: list[str] = []
    production_base = "https://nekoshiba-trio.github.io/honeycat-arcade/"
    for path in REPO_ROOT.rglob("*"):
        if not path.is_file() or path.suffix.lower() != ".html":
            continue
        if any(part in {".git", ".github"} for part in path.relative_to(REPO_ROOT).parts):
            continue
        parser = _SeoMetadataParser()
        parser.feed(path.read_text(encoding="utf-8"))
        relative = path.relative_to(REPO_ROOT).as_posix()
        if parser.robots != ["noindex, nofollow"]:
            errors.append(f"{relative} must contain exactly one noindex, nofollow tag")
        if (
            len(parser.canonicals) != 1
            or not parser.canonicals[0].startswith(production_base)
        ):
            errors.append(f"{relative} must have one Production canonical URL")
        if (
            len(parser.open_graph_urls) != 1
            or not parser.open_graph_urls[0].startswith(production_base)
        ):
            errors.append(f"{relative} must have one Production og:url")

    print("[static] Every Staging HTML page is noindex and canonicalized to Production")
    return errors


def check_manifest_and_sw_assets() -> list[str]:
    """Verify game assets declared in js/games-manifest.js and sw.js PRECACHE_ASSETS exist."""
    errors: list[str] = []

    manifest_path = REPO_ROOT / "js" / "games-manifest.js"
    if manifest_path.is_file():
        manifest_text = manifest_path.read_text(encoding="utf-8")
        asset_refs = re.findall(r'"((?:css|js)/games/[^"]+)"', manifest_text)
        for raw_ref in asset_refs:
            resolved = _resolve_local_path(REPO_ROOT, raw_ref)
            if resolved is None:
                continue
            if not _is_within_repo(resolved):
                errors.append(
                    f"js/games-manifest.js asset points outside repository: {raw_ref}"
                )
            elif not resolved.is_file():
                errors.append(
                    f"js/games-manifest.js asset does not exist: {raw_ref}"
                )
        if not asset_refs:
            errors.append("No game assets declared in js/games-manifest.js")
        print(
            f"[static] games-manifest.js asset check: {len(asset_refs)} game asset(s) checked"
        )

    sw_path = REPO_ROOT / "sw.js"
    if sw_path.is_file():
        sw_text = sw_path.read_text(encoding="utf-8")
        precache_match = re.search(
            r"PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\];", sw_text
        )
        if precache_match:
            sw_refs = re.findall(r'"([^"]+)"', precache_match.group(1))
            checked_sw = 0
            for raw_ref in sw_refs:
                if raw_ref in {"./", "/"}:
                    continue
                resolved = _resolve_local_path(REPO_ROOT, raw_ref)
                if resolved is None:
                    continue
                checked_sw += 1
                if not _is_within_repo(resolved):
                    errors.append(
                        f"sw.js precache asset points outside repository: {raw_ref}"
                    )
                elif not resolved.is_file():
                    errors.append(
                        f"sw.js precache asset does not exist: {raw_ref}"
                    )
            print(
                f"[static] sw.js precache check: {checked_sw} local asset(s) checked"
            )

    return errors


def _wait_for_server(url: str, proc: subprocess.Popen[bytes], timeout: float = 10.0) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            raise RuntimeError(
                f"Local HTTP server exited prematurely with code {proc.returncode}"
            )
        try:
            with urllib.request.urlopen(url, timeout=1.0) as response:
                if response.status == 200:
                    return
        except (urllib.error.URLError, TimeoutError, OSError):
            time.sleep(0.1)
    raise RuntimeError(f"Timed out waiting for local HTTP server at {url}")


def run_browser_smoke_test(port: int) -> list[str]:
    """Run Playwright Chromium smoke test against a local Python HTTP server."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        return [
            "Playwright is not installed. Install it with: "
            "python3 -m pip install playwright && python3 -m playwright install chromium"
        ]

    base_path = "/honeycat-arcade"
    base_url = f"http://127.0.0.1:{port}{base_path}"

    errors: list[str] = []
    console_errors: list[str] = []
    page_errors: list[str] = []

    with tempfile.TemporaryDirectory(prefix="honeycat-arcade-smoke-") as temp_dir:
        site_root = Path(temp_dir) / "honeycat-arcade"
        site_root.mkdir()
        for entry in REPO_ROOT.iterdir():
            if entry.name in {".git", ".github", "sw.js"}:
                continue
            target = site_root / entry.name
            if entry.is_dir():
                shutil.copytree(entry, target)
            else:
                shutil.copy2(entry, target)

        sw_path = REPO_ROOT / "sw.js"
        current_sw = sw_path.read_text(encoding="utf-8")
        legacy_sw, version_replacements = re.subn(
            r'const CACHE_NAME = `\$\{CACHE_PREFIX\}v30`;',
            'const CACHE_NAME = `${CACHE_PREFIX}v29`;',
            current_sw,
            count=1
        )
        directory_index_lookup = """    if (request.mode === "navigate") {
        const requestUrl = new URL(request.url);
        const directoryUrl = new URL(requestUrl.href);
        directoryUrl.pathname = `${directoryUrl.pathname.replace(/\\/?$/, "/")}`;
        directoryUrl.search = "";
        directoryUrl.hash = "";
        const directoryIndex = new URL("index.html", directoryUrl);
        const cachedIndex = await cache.match(directoryIndex.href);
        if (cachedIndex) {
            if (!requestUrl.pathname.endsWith("/")) {
                return Response.redirect(directoryUrl.href, 301);
            }
            return cachedIndex;
        }
    }

"""
        legacy_sw, lookup_replacements = legacy_sw.replace(
            directory_index_lookup,
            "",
            1
        ), legacy_sw.count(directory_index_lookup)
        if version_replacements != 1 or lookup_replacements != 1:
            raise RuntimeError(
                "Could not derive the previous v29 Service Worker from sw.js"
            )
        (site_root / "sw.js").write_text(legacy_sw, encoding="utf-8")
        server_proc = subprocess.Popen(
            [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
            cwd=temp_dir,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        try:
            _wait_for_server(f"{base_url}/index.html", server_proc)

            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(headless=True)
                try:
                    context = browser.new_context(
                        viewport={"width": 1280, "height": 800}
                    )
                    page = context.new_page()

                    def handle_route(route) -> None:
                        hostname = urllib.parse.urlsplit(route.request.url).hostname
                        if hostname in {"127.0.0.1", "localhost"}:
                            route.continue_()
                        else:
                            route.fulfill(
                                status=200,
                                content_type="application/javascript",
                                body=""
                            )

                    page.route("**/*", handle_route)
                    page.on(
                        "console",
                        lambda msg: console_errors.append(msg.text)
                        if msg.type == "error"
                        else None,
                    )
                    page.on("pageerror", lambda exc: page_errors.append(str(exc)))
                    page.goto(f"{base_url}/index.html", wait_until="load")

                    catalog_info = page.evaluate(
                        """() => {
                            const hasManifest = Boolean(
                                window.MiniArcadeManifest &&
                                typeof window.MiniArcadeManifest.getAll === "function"
                            );
                            const list = hasManifest
                                ? window.MiniArcadeManifest.getAll()
                                : Object.values(window.MiniArcadeGames || {});
                            const eagerGameScripts = document.querySelectorAll('script[src^="js/games/"]').length;
                            const eagerGameStyles = document.querySelectorAll('link[href^="css/games/"]').length;
                            return {
                                hasManifest,
                                eagerGameScripts,
                                eagerGameStyles,
                                games: list.map(game => ({
                                    id: game && game.id ? String(game.id) : "",
                                    name: game && game.name ? String(game.name) : "",
                                    scripts: Array.isArray(game && game.scripts) ? game.scripts : [],
                                    styles: Array.isArray(game && game.styles) ? game.styles : []
                                }))
                            };
                        }"""
                    )

                    registered_games = catalog_info["games"]
                    if not registered_games:
                        errors.append("No games found in MiniArcadeManifest / MiniArcadeGames")
                        return errors

                    if catalog_info["hasManifest"]:
                        if catalog_info["eagerGameScripts"] > 0 or catalog_info["eagerGameStyles"] > 0:
                            errors.append(
                                "Expected lazy loading on initial page load, but found "
                                f"{catalog_info['eagerGameScripts']} eager game script(s) and "
                                f"{catalog_info['eagerGameStyles']} eager game stylesheet(s)"
                            )
                        else:
                            print(
                                "[browser] Verified lazy loading: 0 eager game scripts/styles on initial load"
                            )

                    print(
                        f"[browser] Found {len(registered_games)} catalog game(s): "
                        + ", ".join(g["id"] for g in registered_games)
                    )

                    card_count = page.locator("#gameGrid .game-card").count()
                    if card_count != len(registered_games):
                        errors.append(
                            f"Rendered game card count ({card_count}) does not match "
                            f"catalog games ({len(registered_games)})"
                        )
                    for game in registered_games:
                        card = page.locator("#gameGrid .game-card").filter(
                            has=page.locator(
                                "h3",
                                has_text=re.compile(
                                    rf"^\s*{re.escape(game['name'])}\s*$"
                                ),
                            )
                        )
                        info_link = card.locator(".game-info-link")
                        expected_url = urllib.parse.urljoin(
                            f"{base_url}/",
                            f"games/{game['id']}/",
                        )
                        if card.count() != 1 or info_link.count() != 1:
                            errors.append(
                                f"Game card for {game['id']} is missing its static info link"
                            )
                        elif info_link.evaluate("(link) => link.href") != expected_url:
                            errors.append(
                                f"Game card for {game['id']} links to the wrong SEO page"
                            )

                    page.wait_for_function(
                        """async () => {
                            const registration = await navigator.serviceWorker.getRegistration();
                            return Boolean(
                                registration &&
                                registration.active &&
                                registration.active.state === "activated" &&
                                navigator.serviceWorker.controller
                            );
                        }""",
                        timeout=15000
                    )
                    old_cache_status = page.evaluate(
                        """async () => {
                            const registration = await navigator.serviceWorker.ready;
                            const worker = registration.active;
                            return await new Promise(resolve => {
                                const channel = new MessageChannel();
                                const timer = setTimeout(() => resolve(null), 5000);
                                channel.port1.onmessage = event => {
                                    clearTimeout(timer);
                                    resolve(event.data);
                                };
                                worker.postMessage(
                                    { type: "GET_CACHE_STATUS" },
                                    [channel.port2]
                                );
                            });
                        }"""
                    )
                    if (
                        not old_cache_status
                        or old_cache_status.get("cacheName") != "mini-arcade-v29"
                        or not old_cache_status.get("allCached")
                    ):
                        errors.append(
                            "Previous v29 Service Worker did not precache all "
                            "declared app assets"
                        )

                    context.set_offline(True)
                    legacy_home_response = page.goto(
                        f"{base_url}/",
                        wait_until="load",
                        timeout=15000
                    )
                    if (
                        legacy_home_response is None
                        or legacy_home_response.status != 200
                        or page.locator("#gameGrid").count() != 1
                    ):
                        errors.append(
                            "Previous v29 Service Worker did not serve the cached "
                            "homepage while offline"
                        )
                    context.set_offline(False)

                    storage_before = page.evaluate(
                        """() => {
                            const storage = window.MiniArcadeStorage;
                            storage.saveScore("snake", 812);
                            storage.recordGamePlayed("snake");
                            storage.setSetting("theme", "dark");
                            storage.toggleFavorite("snake");
                            localStorage.setItem("miniArcade_tetris_difficulty", "hard");
                            return Object.fromEntries(
                                Object.keys(localStorage)
                                    .filter(key =>
                                        key.startsWith("hc-arcade:v1:") ||
                                        key.startsWith("miniArcade_")
                                    )
                                    .sort()
                                    .map(key => [key, localStorage.getItem(key)])
                            );
                        }"""
                    )
                    if not storage_before:
                        errors.append("Representative player data was not written before SW update")

                    (site_root / "sw.js").write_text(current_sw, encoding="utf-8")
                    update_time = time.time() + 2
                    os.utime(site_root / "sw.js", (update_time, update_time))
                    update_status = page.evaluate(
                        """async () => {
                            const registration = await navigator.serviceWorker.getRegistration();
                            const updateWorker = new Promise((resolve, reject) => {
                                const timeout = setTimeout(
                                    () => reject(new Error(
                                        "Service worker update did not start"
                                    )),
                                    30000
                                );
                                registration.addEventListener(
                                    "updatefound",
                                    () => {
                                        const worker = registration.installing;
                                        if (!worker) {
                                            clearTimeout(timeout);
                                            reject(new Error(
                                                "Service worker update started without an installing worker"
                                            ));
                                            return;
                                        }
                                        const handleStateChange = () => {
                                            if (worker.state === "activated") {
                                                clearTimeout(timeout);
                                                resolve(worker);
                                            } else if (worker.state === "redundant") {
                                                clearTimeout(timeout);
                                                reject(new Error(
                                                    "Updated service worker became redundant before activation"
                                                ));
                                            }
                                        };
                                        worker.addEventListener(
                                            "statechange",
                                            handleStateChange
                                        );
                                        handleStateChange();
                                    },
                                    { once: true }
                                );
                            });
                            await registration.update();
                            const worker = await updateWorker;
                            return await new Promise((resolve, reject) => {
                                const channel = new MessageChannel();
                                const timer = setTimeout(() => reject(new Error(
                                    "Updated service worker did not report cache status"
                                )), 5000);
                                channel.port1.onmessage = event => {
                                    clearTimeout(timer);
                                    const status = event.data;
                                    if (
                                        status &&
                                        status.cacheName === "mini-arcade-v30" &&
                                        status.allCached
                                    ) {
                                        resolve(status);
                                    } else {
                                        reject(new Error(
                                            `Updated service worker cache is incomplete: ${JSON.stringify(status)}`
                                        ));
                                    }
                                };
                                worker.postMessage(
                                    { type: "GET_CACHE_STATUS" },
                                    [channel.port2]
                                );
                            });
                        }"""
                    )
                    cache_names = page.evaluate("caches.keys()")
                    if "mini-arcade-v29" in cache_names:
                        errors.append("Service worker update left the v29 cache behind")
                    if "mini-arcade-v30" not in cache_names:
                        errors.append("Service worker update did not retain the complete v30 cache")
                    storage_after = page.evaluate(
                        """() => Object.fromEntries(
                            Object.keys(localStorage)
                                .filter(key =>
                                    key.startsWith("hc-arcade:v1:") ||
                                    key.startsWith("miniArcade_")
                                )
                                .sort()
                                .map(key => [key, localStorage.getItem(key)])
                        )"""
                    )
                    if storage_after != storage_before:
                        errors.append("Service worker update changed localStorage player data")
                    print(
                        "[browser] Verified v29 -> v30 update: "
                        f"{update_status['cachedCount']}/{update_status['totalCount']} assets cached, "
                        "old cache removed, localStorage unchanged"
                    )

                    registration_scope = page.evaluate(
                        """async () => (await navigator.serviceWorker.ready).scope"""
                    )
                    expected_scope = f"{base_url}/"
                    if registration_scope != expected_scope:
                        errors.append(
                            f"Service worker scope {registration_scope} escaped GitHub Pages subpath "
                            f"{expected_scope}"
                        )
                    resource_paths = page.evaluate(
                        """() => Array.from(
                            document.querySelectorAll('link[rel="stylesheet"], script[src]')
                        ).map(element => new URL(
                            element.href || element.src,
                            document.baseURI
                        )).filter(url => url.origin === location.origin)
                          .map(url => url.pathname)"""
                    )
                    escaped_resources = [
                        path for path in resource_paths
                        if not path.startswith(f"{base_path}/")
                    ]
                    if escaped_resources:
                        errors.append(
                            "Page resources escaped the GitHub Pages subpath: "
                            + ", ".join(escaped_resources)
                        )
                    print("[browser] Verified asset and service worker URLs stay under /honeycat-arcade/")

                    context.set_offline(True)
                    for game in registered_games:
                        game_id = game["id"]
                        expected_name = game["name"]
                        expected_canonical = (
                            "https://nekoshiba-trio.github.io/honeycat-arcade/"
                            f"games/{game_id}/"
                        )
                        for route in (
                            f"{base_url}/games/{game_id}/",
                            f"{base_url}/games/{game_id}"
                        ):
                            response = page.goto(
                                route,
                                wait_until="load",
                                timeout=15000
                            )
                            route_label = route.removeprefix(base_url)
                            if response is None or response.status != 200:
                                errors.append(
                                    f"Offline SEO route {route_label} for {game_id} "
                                    f"returned {None if response is None else response.status}"
                                )
                                continue
                            heading = page.locator("h1").first.inner_text().strip()
                            canonical = page.locator(
                                'link[rel="canonical"]'
                            ).get_attribute("href")
                            if heading != expected_name:
                                errors.append(
                                    f"Offline SEO route {route_label} showed heading "
                                    f"{heading!r}, expected {expected_name!r}"
                                )
                            if canonical != expected_canonical:
                                errors.append(
                                    f"Offline SEO route {route_label} has canonical "
                                    f"{canonical!r}"
                                )
                            expected_route = (
                                route if route.endswith("/")
                                else f"{route}/"
                            )
                            if page.url != expected_route:
                                errors.append(
                                    f"Offline SEO route {route_label} navigated to {page.url}, "
                                    f"expected {expected_route}"
                                )
                            seo_resource_paths = page.evaluate(
                                """() => Array.from(
                                    document.querySelectorAll(
                                        'link[rel="stylesheet"], script[src]'
                                    )
                                ).map(element => new URL(
                                    element.href || element.src,
                                    document.baseURI
                                )).filter(url => url.origin === location.origin)
                                  .map(url => url.pathname)"""
                            )
                            escaped_seo_resources = [
                                path for path in seo_resource_paths
                                if not path.startswith(f"{base_path}/")
                            ]
                            if escaped_seo_resources:
                                errors.append(
                                    f"Offline SEO page {route_label} loads resources outside "
                                    "the GitHub Pages subpath: "
                                    + ", ".join(escaped_seo_resources)
                                )
                            print(
                                f"[browser] Verified direct offline SEO page "
                                f"({route_label}): {game_id}"
                            )

                            breadcrumb_links = page.locator(".seo-breadcrumb a")
                            if breadcrumb_links.count() != 2:
                                errors.append(
                                    f"Offline SEO route {route_label} for {game_id} "
                                    f"has {breadcrumb_links.count()} breadcrumb links; expected 2"
                                )
                                continue
                            breadcrumb_target = page.evaluate(
                                """href => {
                                    const target = new URL(href, document.baseURI);
                                    return { pathname: target.pathname, hash: target.hash };
                                }""",
                                breadcrumb_links.nth(1).get_attribute("href"),
                            )
                            if (
                                breadcrumb_target["pathname"] != f"{base_path}/"
                                or breadcrumb_target["hash"] != "#gameGrid"
                            ):
                                errors.append(
                                    f"Offline breadcrumb from {route_label} for {game_id} "
                                    f"resolves outside the homepage game grid: "
                                    f"{breadcrumb_target!r}"
                                )
                                continue
                            breadcrumb_links.nth(1).click()
                            page.wait_for_url(
                                f"{base_url}/#gameGrid",
                                timeout=5000
                            )
                            if page.locator("#gameGrid").count() != 1:
                                errors.append(
                                    f"Offline breadcrumb from {game_id} did not reach "
                                    "the homepage game grid"
                                )
                            page.goto(route, wait_until="load", timeout=15000)

                            footer_link = page.locator(".seo-game-footer a")
                            if footer_link.count() != 1:
                                errors.append(
                                    f"Offline SEO route {route_label} for {game_id} "
                                    f"did not render its footer link at {page.url}"
                                )
                                continue
                            footer_link.click()
                            page.wait_for_url(f"{base_url}/", timeout=5000)
                            if page.locator("h1").count() == 0:
                                errors.append(
                                    f"Offline return link from {game_id} did not render the homepage"
                                )

                    page.goto(f"{base_url}/", wait_until="load", timeout=15000)
                    for game in registered_games:
                        game_label = game["id"]
                        game_name = game["name"]
                        exact_name = re.compile(rf"^\s*{re.escape(game_name)}\s*$")
                        card = page.locator("#gameGrid .game-card").filter(
                            has=page.locator("h3", has_text=exact_name)
                        )
                        if card.count() != 1:
                            errors.append(
                                f"Expected 1 offline card for {game_name}, found {card.count()}"
                            )
                            continue
                        card.first.click()
                        page.wait_for_selector("#gameModal.is-open", state="visible", timeout=5000)
                        page.wait_for_function(
                            """gameId => Object.values(window.MiniArcadeGames || {}).some(
                                game => game && game.id === gameId &&
                                    typeof game.launch === "function"
                            )""",
                            arg=game_label,
                            timeout=5000
                        )
                        if page.locator("#gameContainer").evaluate(
                            "element => element.childElementCount"
                        ) == 0:
                            errors.append(f"Offline game {game_label} rendered an empty container")
                        page.locator("#pauseButton").click()
                        page.locator("#pauseButton").click()
                        page.locator("#restartButton").click()
                        for asset_path in game["scripts"]:
                            script_count = page.locator(
                                f'script[src="{asset_path}"]'
                            ).count()
                            if script_count != 1:
                                errors.append(
                                    f"Offline game {game_label} injected "
                                    f"{script_count} copies of {asset_path}"
                                )
                        for asset_path in game["styles"]:
                            stylesheet_count = page.locator(
                                f'link[rel="stylesheet"][href="{asset_path}"]'
                            ).count()
                            if stylesheet_count != 1:
                                errors.append(
                                    f"Offline game {game_label} injected "
                                    f"{stylesheet_count} copies of {asset_path}"
                                )
                        if page.locator("#gameContainer").evaluate(
                            "element => element.childElementCount"
                        ) == 0:
                            errors.append(f"Offline game {game_label} rendered empty after restart")
                        page.locator("#closeGameButton").click()
                        page.wait_for_selector("#gameModal.hidden", state="attached", timeout=5000)
                        print(
                            "[browser] Verified offline game lifecycle "
                            f"(launch -> pause -> resume -> restart -> close): {game_label}"
                        )

                    page.goto(f"{base_url}/", wait_until="load", timeout=15000)
                    first_game = registered_games[0]
                    page.locator("#gameGrid .game-info-link").first.click()
                    page.wait_for_url(
                        f"{base_url}/games/{first_game['id']}/",
                        timeout=5000,
                    )
                    if page.locator("#gameModal.is-open").count():
                        errors.append(
                            "Opening a game info link unexpectedly launched the game modal"
                        )
                    print("[browser] Verified game-card info link opens the static SEO page")

                    mobile_context = browser.new_context(
                        viewport={"width": 390, "height": 844},
                        is_mobile=True,
                        has_touch=True,
                    )
                    mobile_page = mobile_context.new_page()

                    def handle_mobile_route(route) -> None:
                        hostname = urllib.parse.urlsplit(route.request.url).hostname
                        if hostname in {"127.0.0.1", "localhost"}:
                            route.continue_()
                        else:
                            route.fulfill(
                                status=200,
                                content_type="application/javascript",
                                body="",
                            )

                    mobile_page.route("**/*", handle_mobile_route)
                    mobile_page.goto(
                        f"{base_url}/",
                        wait_until="domcontentloaded",
                        timeout=15000,
                    )
                    mobile_page.wait_for_selector(
                        "#gameGrid .game-card",
                        timeout=10000,
                    )
                    mobile_layout = mobile_page.evaluate(
                        """() => ({
                            viewport: window.innerWidth,
                            documentWidth: document.documentElement.scrollWidth,
                            cardCount: document.querySelectorAll(
                                "#gameGrid .game-card"
                            ).length,
                            infoLinkCount: document.querySelectorAll(
                                "#gameGrid .game-info-link"
                            ).length
                        })"""
                    )
                    if (
                        mobile_layout["documentWidth"] > mobile_layout["viewport"]
                        or mobile_layout["cardCount"] != len(registered_games)
                        or mobile_layout["infoLinkCount"] != len(registered_games)
                    ):
                        errors.append(
                            f"Mobile layout or game info links failed: {mobile_layout!r}"
                        )
                    mobile_context.close()
                    print(
                        "[browser] Verified 390px mobile layout and static game links "
                        "without horizontal overflow"
                    )

                    static_context = browser.new_context(
                        viewport={"width": 390, "height": 844},
                        java_script_enabled=False,
                    )
                    static_page = static_context.new_page()
                    for game in registered_games:
                        route = f"{base_url}/games/{game['id']}/"
                        static_page.goto(route, wait_until="load", timeout=15000)
                        if (
                            static_page.locator("h1").count() != 1
                            or not static_page.locator("main").inner_text().strip()
                            or static_page.locator(".seo-play-button").count() != 1
                            or static_page.locator(
                                'script:not([type="application/ld+json"])'
                            ).count()
                        ):
                            errors.append(
                                f"SEO page for {game['id']} is not fully readable without JavaScript"
                            )
                    static_context.close()
                    print(
                        "[browser] Verified all static game pages and play links "
                        "with JavaScript disabled"
                    )
                finally:
                    browser.close()
        finally:
            server_proc.terminate()
            try:
                server_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server_proc.kill()
                server_proc.wait(timeout=5)

    for err in console_errors:
        errors.append(f"Browser console error: {err}")
    for err in page_errors:
        errors.append(f"Uncaught pageerror: {err}")

    if not console_errors and not page_errors:
        print("[browser] Zero console errors and zero pageerror exceptions")

    return errors


def main() -> int:
    global STAGING_MODE
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(
        description="Run static and optional Playwright browser smoke tests for Honeycat Arcade."
    )
    parser.add_argument(
        "--browser",
        action="store_true",
        help="Also run Playwright Chromium end-to-end smoke tests.",
    )
    parser.add_argument(
        "--staging",
        action="store_true",
        help="Assert Staging noindex metadata and an empty sitemap.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8000,
        help="Port for the temporary local HTTP server in --browser mode (default: 8000).",
    )
    args = parser.parse_args()
    STAGING_MODE = args.staging

    errors: list[str] = check_test_tree()
    if not errors:
        errors.extend(check_index_assets())
        errors.extend(check_manifest_and_sw_assets())
        errors.extend(check_readme_links())
        errors.extend(check_official_urls_and_catalog())
        errors.extend(check_home_seo())
        errors.extend(check_game_seo_pages())
        errors.extend(check_staging_metadata())
        errors.extend(check_staging_html_documents())

        if args.browser:
            errors.extend(run_browser_smoke_test(args.port))

    if errors:
        print("\nSmoke test FAILED:", file=sys.stderr)
        for error in errors:
            print(f"  - {error}", file=sys.stderr)
        return 1

    print("\nSmoke test PASSED.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
