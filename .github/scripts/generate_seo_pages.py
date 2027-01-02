#!/usr/bin/env python3
"""Generate static SEO game pages and sitemap from js/games-manifest.js."""

from __future__ import annotations

import html
import argparse
import os
import re
from pathlib import Path


REPO_ROOT = Path(
    os.environ.get(
        "HONEYCAT_REPO_ROOT",
        str(Path(__file__).resolve().parents[2]),
    )
).resolve()
OFFICIAL_BASE = "https://nekoshiba-trio.github.io/honeycat-arcade"
STAGING = False
ROBOTS_META_PATTERN = re.compile(
    r'<meta name="robots" content="[^"]*">'
)


def replace_robots_meta(index: str, content: str) -> str:
    updated, count = ROBOTS_META_PATTERN.subn(
        f'<meta name="robots" content="{content}">',
        index,
    )
    if count != 1:
        raise RuntimeError(
            f"Expected exactly one robots meta tag, found {count}"
        )
    return updated


def staging_homepage(index: str) -> str:
    return staging_html_document(index, f"{OFFICIAL_BASE}/")


def staging_html_document(
    document: str,
    canonical_url: str | None = None,
) -> str:
    if ROBOTS_META_PATTERN.search(document):
        updated = replace_robots_meta(document, "noindex, nofollow")
    else:
        head_close_pattern = re.compile(r"</head\s*>", re.IGNORECASE)
        updated, count = head_close_pattern.subn(
            '    <meta name="robots" content="noindex, nofollow">\n</head>',
            document,
            count=1,
        )
        if count != 1:
            raise RuntimeError("Cannot add noindex metadata: missing HTML head")

    if canonical_url is None:
        return updated

    escaped_url = html.escape(canonical_url, quote=True)
    for pattern, replacement in (
        (
            re.compile(r'<link rel="canonical" href="[^"]*">', re.IGNORECASE),
            f'<link rel="canonical" href="{escaped_url}">',
        ),
        (
            re.compile(r'<meta property="og:url" content="[^"]*">', re.IGNORECASE),
            f'<meta property="og:url" content="{escaped_url}">',
        ),
    ):
        updated, count = pattern.subn(replacement, updated)
        if count > 1:
            raise RuntimeError("Expected at most one canonical URL metadata tag")
        if count == 0:
            head_close_pattern = re.compile(r"</head\s*>", re.IGNORECASE)
            updated, head_count = head_close_pattern.subn(
                f"    {replacement}\n</head>",
                updated,
                count=1,
            )
            if head_count != 1:
                raise RuntimeError("Cannot add canonical metadata: missing HTML head")
    return updated


def sitemap_template(games: list[dict[str, object]], staging: bool) -> str:
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n'
    sitemap += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    if not staging:
        urls = [f"{OFFICIAL_BASE}/"]
        urls.extend(
            f"{OFFICIAL_BASE}/games/{game['id']}/"
            for game in games
        )
        sitemap += "".join(
            f"  <url>\n    <loc>{url}</loc>\n  </url>\n"
            for url in urls
        )
    sitemap += "</urlset>\n"
    return sitemap


def js_string(value: str) -> str:
    def replace_escape(match: re.Match[str]) -> str:
        escape = match.group(1)
        replacements = {
            "\"": "\"",
            "\\": "\\",
            "/": "/",
            "b": "\b",
            "f": "\f",
            "n": "\n",
            "r": "\r",
            "t": "\t",
        }
        if escape in replacements:
            return replacements[escape]
        if len(escape) == 4 and escape[0] == "u":
            try:
                return chr(int(escape[1:], 16))
            except ValueError:
                return match.group(0)
        return match.group(0)

    return re.sub(r"\\(u[0-9A-Fa-f]{4}|.)", replace_escape, value)


def parse_manifest() -> list[dict[str, object]]:
    source = (REPO_ROOT / "js/games-manifest.js").read_text(encoding="utf-8")
    id_matches = list(re.finditer(r'^\s*id:\s*"([^"]+)",', source, re.MULTILINE))
    entries: list[tuple[str, str]] = []
    for index, match in enumerate(id_matches):
        next_start = id_matches[index + 1].start() if index + 1 < len(id_matches) else len(source)
        entries.append((match.group(1), source[match.end():next_start]))
    games: list[dict[str, object]] = []
    ids: set[str] = set()

    for game_id, body in entries:
        if game_id in ids:
            raise RuntimeError(f"Duplicate game id: {game_id}")
        ids.add(game_id)

        def field(name: str) -> str:
            match = re.search(rf'\b{name}:\s*"((?:\\.|[^"\\])*)"', body)
            if not match:
                raise RuntimeError(f"Missing {name} for {game_id}")
            return js_string(match.group(1))

        category = field("category")
        name = field("name")
        description = field("description")

        seo_match = re.search(r"seo:\s*\{([\s\S]*?)\n\s{12}\}", body)
        if not seo_match:
            raise RuntimeError(f"Missing SEO data for {game_id}")
        seo_body = seo_match.group(1)

        def seo_field(name: str) -> str:
            match = re.search(rf'\b{name}:\s*"((?:\\.|[^"\\])*)"', seo_body)
            if not match:
                raise RuntimeError(f"Missing SEO {name} for {game_id}")
            return js_string(match.group(1))

        faq_match = re.search(r"faq:\s*\[([\s\S]*?)\n\s{16}\]", seo_body)
        if not faq_match:
            raise RuntimeError(f"Missing FAQ data for {game_id}")
        faq = [
            (js_string(question), js_string(answer))
            for question, answer in re.findall(
                r'\[\s*"((?:\\.|[^"\\])*)",\s*"((?:\\.|[^"\\])*)"\s*\]',
                faq_match.group(1),
            )
        ]
        if not faq:
            raise RuntimeError(f"FAQ is empty for {game_id}")

        games.append({
            "id": game_id,
            "name": name,
            "description": description,
            "category": category,
            "seo": {
                "title": seo_field("title"),
                "description": seo_field("description"),
                "intro": seo_field("intro"),
                "objective": seo_field("objective"),
                "controls": seo_field("controls"),
                "devices": seo_field("devices"),
                "faq": faq,
            },
        })

    if len(games) != 7:
        raise RuntimeError(f"Expected 7 manifest games, found {len(games)}")
    return games


def page_template(game: dict[str, object]) -> str:
    game_id = str(game["id"])
    name = str(game["name"])
    description = str(game["description"])
    category = str(game["category"])
    seo = game["seo"]
    assert isinstance(seo, dict)
    canonical = f"{OFFICIAL_BASE}/games/{game_id}/"
    play_url = f"../../#game={html.escape(game_id, quote=True)}"

    faq_items = seo["faq"]
    assert isinstance(faq_items, list)
    faq_html = "".join(
        f"<details>\n"
        f"                    <summary>{html.escape(question)}</summary>\n"
        f"                    <p>{html.escape(answer)}</p>\n"
        f"                </details>\n"
        for question, answer in faq_items
    )
    faq_json_ld = [
        {
            "@type": "Question",
            "name": question,
            "acceptedAnswer": {"@type": "Answer", "text": answer},
        }
        for question, answer in faq_items
    ]

    json_ld = [
        {
            "@context": "https://schema.org",
            "@type": "VideoGame",
            "name": name,
            "description": description,
            "applicationCategory": category,
            "operatingSystem": "Web Browser",
            "inLanguage": "zh-Hant",
            "url": canonical,
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": 1,
                    "name": "Honeycat Arcade",
                    "item": f"{OFFICIAL_BASE}/",
                },
                {
                    "@type": "ListItem",
                    "position": 2,
                    "name": name,
                    "item": canonical,
                },
            ],
        },
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": faq_json_ld,
        },
    ]
    import json

    json_ld_json = (
        json.dumps(json_ld, ensure_ascii=False)
        .replace("&", "\\u0026")
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
    )
    robots = "noindex, nofollow" if STAGING else "index, follow"

    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{html.escape(str(seo["title"]))}</title>
    <meta name="description" content="{html.escape(str(seo["description"]), quote=True)}">
    <meta name="robots" content="{robots}">
    <link rel="canonical" href="{canonical}">
    <meta property="og:title" content="{html.escape(str(seo["title"]), quote=True)}">
    <meta property="og:description" content="{html.escape(str(seo["description"]), quote=True)}">
    <meta property="og:url" content="{canonical}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Honeycat Arcade">
    <meta property="og:locale" content="zh_TW">
    <meta property="og:image" content="{OFFICIAL_BASE}/assets/og/honeycat-arcade.png">
    <meta property="og:image:alt" content="Honeycat Arcade 免費線上小遊戲平台">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{html.escape(str(seo["title"]), quote=True)}">
    <meta name="twitter:description" content="{html.escape(str(seo["description"]), quote=True)}">
    <meta name="twitter:image" content="{OFFICIAL_BASE}/assets/og/honeycat-arcade.png">
    <link rel="icon" type="image/svg+xml" href="../../assets/icons/favicon.svg">
    <link rel="stylesheet" href="../../css/main.css">
    <link rel="stylesheet" href="../../css/games/seo.css">
    <script type="application/ld+json">{json_ld_json}</script>
</head>
<body class="seo-game-page">
    <header class="seo-game-header">
        <a class="seo-brand" href="../../">Honeycat Arcade</a>
        <nav aria-label="麵包屑導覽">
            <ol class="seo-breadcrumb">
                <li><a href="../../">首頁</a></li>
                <li><a href="../../#gameGrid">{html.escape(name)}</a></li>
            </ol>
        </nav>
    </header>
    <main>
        <article>
            <h1>{html.escape(name)}</h1>
            <p class="seo-lede">{html.escape(str(seo["intro"]))}</p>
            <a class="seo-play-button" href="{play_url}">立即遊玩</a>

            <section>
                <h2>遊戲目標與規則</h2>
                <p>{html.escape(str(seo["objective"]))}</p>
            </section>
            <section>
                <h2>操作方式</h2>
                <p>{html.escape(str(seo["controls"]))}</p>
            </section>
            <section>
                <h2>適用裝置</h2>
                <p>{html.escape(str(seo["devices"]))}</p>
            </section>
            <section>
                <h2>常見問題</h2>
                {faq_html}
            </section>
        </article>
    </main>
    <footer class="seo-game-footer">
        <a href="../../">回到 Honeycat Arcade 遊戲列表</a>
    </footer>
</body>
</html>
"""


def main() -> None:
    global STAGING
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--staging",
        action="store_true",
        help="Generate noindex metadata while retaining production canonical URLs.",
    )
    args = parser.parse_args()
    STAGING = args.staging

    games = parse_manifest()
    if STAGING:
        index_path = REPO_ROOT / "index.html"
        index = index_path.read_text(encoding="utf-8")
        index = staging_homepage(index)
        index_path.write_text(index, encoding="utf-8")
    else:
        index_path = REPO_ROOT / "index.html"
        index = index_path.read_text(encoding="utf-8")
        index = replace_robots_meta(index, "index, follow")
        index = index.replace(
            "https://nekoshiba-trio.github.io/honeycat-arcade-staging/",
            "https://nekoshiba-trio.github.io/honeycat-arcade/",
        )
        index_path.write_text(index, encoding="utf-8")

    for game in games:
        game_id = str(game["id"])
        directory = REPO_ROOT / "games" / game_id
        directory.mkdir(parents=True, exist_ok=True)
        (directory / "index.html").write_text(
            page_template(game),
            encoding="utf-8",
        )

    if STAGING:
        suggestion_path = REPO_ROOT / "suggestion.html"
        if suggestion_path.is_file():
            suggestion = suggestion_path.read_text(encoding="utf-8")
            suggestion_path.write_text(
                staging_html_document(
                    suggestion,
                    f"{OFFICIAL_BASE}/suggestion.html",
                ),
                encoding="utf-8",
            )

    sitemap = sitemap_template(games, STAGING)
    (REPO_ROOT / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    print(f"Generated {len(games)} SEO game pages and sitemap.xml")


if __name__ == "__main__":
    main()
