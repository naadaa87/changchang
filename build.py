#!/usr/bin/env python3
"""창창 정적 페이지 빌드 스크립트.

src/layout.html 과 src/pages/*.html 을 합쳐 public/*.html 을 만듭니다.
각 페이지 첫 줄은 <!--{json}--> 형식의 메타 정보입니다.
  title, desc, nav, scripts(list), head, bodyclass, bare(관리자처럼 헤더·푸터 없는 페이지)
"""
import json, re, pathlib, datetime

ROOT = pathlib.Path(__file__).parent
BASE = "https://changchangfactory.pages.dev"
VER = datetime.datetime.now().strftime("%Y%m%d%H%M")

layout = (ROOT / "src/layout.html").read_text(encoding="utf-8")
out_dir = ROOT / "public"
urls = []

for page in sorted((ROOT / "src/pages").glob("*.html")):
    raw = page.read_text(encoding="utf-8")
    m = re.match(r"<!--(\{.*?\})-->\s*", raw, re.S)
    meta = json.loads(m.group(1)) if m else {}
    content = raw[m.end():] if m else raw
    name = page.stem
    path = "" if name == "index" else name
    scripts = "\n".join(f'<script src="/assets/{s}?v={VER}" defer></script>' for s in meta.get("scripts", []))
    if meta.get("bare"):
        html = content.replace("{{ver}}", VER)
    else:
        html = layout
        for k, v in {
            "title": meta.get("title", "창창"),
            "desc": meta.get("desc", ""),
            "nav": meta.get("nav", name),
            "head": meta.get("head", ""),
            "bodyclass": meta.get("bodyclass", ""),
            "scripts": scripts,
            "base": BASE,
            "path": path,
            "ver": VER,
        }.items():
            html = html.replace("{{" + k + "}}", v)
        html = html.replace("{{content}}", content)
        nav = meta.get("nav", name)
        html = html.replace(f'data-nav="{nav}"', f'data-nav="{nav}" class="on"')
    (out_dir / f"{name}.html").write_text(html, encoding="utf-8")
    if not meta.get("noindex"):
        urls.append(f"{BASE}/{path}")
    print("built", name)

today = datetime.date.today().isoformat()
sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
sitemap += [f"  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>" for u in urls]
sitemap.append("</urlset>")
(out_dir / "sitemap.xml").write_text("\n".join(sitemap) + "\n", encoding="utf-8")
(out_dir / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
print("sitemap", len(urls))
