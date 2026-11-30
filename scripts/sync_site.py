#!/usr/bin/env python3
"""Synchronize article listings, RSS and sitemap using only the standard library."""
import argparse
from difflib import unified_diff
from datetime import date, datetime, timezone
from email.utils import format_datetime
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://dunyujian.cc.cd"
ATOM = "http://www.w3.org/2005/Atom"
SM = "http://www.sitemaps.org/schemas/sitemap/0.9"


class Element:
    def __init__(self, tag="", attrs=()):
        self.tag, self.attrs, self.children = tag, dict(attrs), []

    @property
    def text(self):
        return "".join(child if isinstance(child, str) else child.text for child in self.children).strip()

    def find(self, tag=None, cls=None):
        found = []
        for child in self.children:
            if isinstance(child, Element):
                if (tag is None or child.tag == tag) and (cls is None or cls in child.attrs.get("class", "").split()):
                    found.append(child)
                found.extend(child.find(tag, cls))
        return found


class Document(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.root = Element()
        self.stack = [self.root]
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if self.stack[-1].tag == tag:
            self.stack.pop()

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def read(path):
    return (ROOT / path).read_text(encoding="utf-8-sig")


def articles():
    result = []
    old_tags = {}
    for item in Document(read("posts/index.html")).root.find(cls="post-item"):
        links = item.find("a")
        if links:
            old_tags[links[0].attrs.get("href", "").split("?")[0]] = [node.text for node in item.find(cls="tag")]
    for path in sorted((ROOT / "posts").glob("*.html")):
        if path.name == "index.html":
            continue
        doc = Document(read(path.relative_to(ROOT))).root
        meta = {node.attrs.get("name"): node.attrs.get("content", "") for node in doc.find("meta")}
        titles = doc.find("h1") or doc.find("title")
        dates = [node.attrs["datetime"] for node in doc.find("time") if re.fullmatch(r"\d{4}-\d{2}-\d{2}", node.attrs.get("datetime", ""))]
        if not titles or not dates or not meta.get("description") or not meta.get("categories"):
            raise ValueError(f"{path.name}: missing title, publication date, description or categories")
        date.fromisoformat(dates[0])
        heads = doc.find(cls="post__head")
        tags = [node.text for node in (heads[0].find(cls="tag") if heads else [])] or old_tags.get(path.name, [])
        result.append(dict(path="posts/" + path.name, title=titles[0].text, date=dates[0],
                           description=meta["description"], categories=[x.strip() for x in re.split(r"[,，]", meta["categories"]) if x.strip()], tags=tags))
    return sorted(result, key=lambda item: (item["date"], item["path"]), reverse=True)


def xml_bytes(root):
    ET.indent(root, space="  ")
    return ET.tostring(root, encoding="utf-8", xml_declaration=True) + b"\n"


def generated(posts):
    ET.register_namespace("atom", ATOM)
    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")
    for key, value in [("title", "再也的小站"), ("link", SITE + "/blog.html"), ("description", "记录技术、阅读和生活。"), ("language", "zh-CN")]:
        ET.SubElement(channel, key).text = value
    ET.SubElement(channel, f"{{{ATOM}}}link", href=SITE + "/feed.xml", rel="self", type="application/rss+xml")
    for post in posts:
        item = ET.SubElement(channel, "item")
        for key, value in [("title", post["title"]), ("link", SITE + "/" + post["path"]), ("description", post["description"]), ("pubDate", format_datetime(datetime.fromisoformat(post["date"]).replace(tzinfo=timezone.utc), usegmt=True))]:
            ET.SubElement(item, key).text = value
        ET.SubElement(item, "guid", isPermaLink="true").text = SITE + "/" + post["path"]
        for category in post["categories"]:
            ET.SubElement(item, "category").text = category
    paths = {"index.html", "blog.html", "about.html", "games.html", "posts/index.html", "projects/index.html", "schedule/index.html", "tools/index.html", "tools/serialweb/index.html"}
    paths.update(post["path"] for post in posts)
    paths.update(path.relative_to(ROOT).as_posix() for path in (ROOT / "games").glob("*/index.html"))
    missing = sorted(path for path in paths if not (ROOT / path).is_file())
    if missing:
        raise ValueError("Missing public pages: " + ", ".join(missing))
    ET.register_namespace("", SM)
    sitemap = ET.Element(f"{{{SM}}}urlset")
    for path in sorted(paths):
        node = ET.SubElement(sitemap, f"{{{SM}}}url")
        ET.SubElement(node, f"{{{SM}}}loc").text = SITE + ("/" if path == "index.html" else "/" + path)
    return {"feed.xml": xml_bytes(rss), "sitemap.xml": xml_bytes(sitemap), "robots.txt": ("User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: " + SITE + "/sitemap.xml\n").encode("utf-8")}


def listing(post):
    e = escape
    categories = " ".join(post["categories"])
    tags = "".join('<li><span class="tag">' + e(tag) + "</span></li>" for tag in post["tags"])
    cats = "".join('<span class="category-tag">' + e(cat) + "</span>" for cat in post["categories"])
    return f'<li class="post-item" data-categories="{e(categories)}"><a href="{e(post["path"].split("/", 1)[1])}"><time datetime="{post["date"]}">{post["date"]}</time><div><h3>{e(post["title"])}</h3><p>{e(post["description"])}</p><ul class="tags post-item__tags">{tags}</ul><div aria-label="文章分类" class="post-item__categories">{cats}</div></div></a></li>'


def listing_updates(posts):
    archive = read("posts/index.html")
    # Nested tag lists prevent a simple non-greedy </ul> match; the empty-state block is the boundary.
    archive, count = re.subn(r'(<ul class="post-list">).*?(</ul>\s*<div class="category-empty")', lambda m: m[1] + "\n" + "\n".join(map(listing, posts)) + "\n" + m[2], archive, count=1, flags=re.S)
    if count != 1:
        raise ValueError("posts/index.html: post-list boundary missing")
    archive = re.sub(r'(data-category-count="">).*?(</span>)', lambda m: m[1] + f'共 {len(posts)} 篇' + m[2], archive)
    def category_count(match):
        category = match[2]
        count = sum(not category or category in post["categories"] for post in posts)
        return match[1] + str(count) + match[3]
    archive = re.sub(r'(<button[^>]*data-category="([^"]*)"[^>]*>.*?<span class="category-filter__count">)\d+(</span>)', category_count, archive)
    blog = read("blog.html")
    recent = []
    for post in posts[:5]:
        recent.append(f'<li><a href="{escape(post["path"])}"><time datetime="{post["date"]}">{post["date"]}</time><span class="recent-list__title">{escape(post["title"])}</span><span class="recent-list__arrow" aria-hidden="true">↗</span></a></li>')
    blog, count = re.subn(r'(<ol class="recent-list">).*?(</ol>)', lambda m: m[1] + "\n" + "\n".join(recent) + "\n      " + m[2], blog, count=1, flags=re.S)
    if count != 1:
        raise ValueError("blog.html: recent-list missing")
    return {"posts/index.html": archive.encode("utf-8"), "blog.html": blog.encode("utf-8")}


def check_links(paths):
    errors = []
    for path in paths:
        for node in Document(read(path)).root.find():
            for attribute in ("href", "src"):
                value = node.attrs.get(attribute)
                if not value:
                    continue
                url = urlsplit(value)
                if url.scheme or url.netloc:
                    if url.scheme not in ("http", "https") or url.netloc != urlsplit(SITE).netloc:
                        continue
                    target = ROOT / unquote(url.path).lstrip("/")
                elif url.path.startswith("/"):
                    target = ROOT / unquote(url.path).lstrip("/")
                elif url.path:
                    target = ROOT / Path(path).parent / unquote(url.path)
                else:
                    continue
                if target.is_dir():
                    target /= "index.html"
                if not target.is_file():
                    errors.append(f"{path}: dead link {value}")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="report stale output and broken local links without writing")
    args = parser.parse_args()
    try:
        posts = articles()
        output = generated(posts)
        output.update(listing_updates(posts))
        errors = []
        for path, content in output.items():
            existing = (ROOT / path).read_bytes() if (ROOT / path).exists() else b""
            # Text files may have CRLF in Windows checkouts.
            if existing.replace(b"\r\n", b"\n") != content.replace(b"\r\n", b"\n"):
                if args.check:
                    errors.append(f"{path}: out of sync; run python scripts/sync_site.py")
                    diff = unified_diff(existing.decode("utf-8-sig").splitlines(), content.decode("utf-8").splitlines(), fromfile=path, tofile=path + " (expected)", lineterm="")
                    errors.extend(list(diff)[:60])
                else:
                    (ROOT / path).write_bytes(content)
                    print(f"Updated {path}")
        errors.extend(check_links([post["path"] for post in posts] + ["posts/index.html", "blog.html"]))
        if errors:
            print("\n".join(errors), file=sys.stderr)
            return 1
        print(f"{'Checked' if args.check else 'Synchronized'} {len(posts)} articles, listings, RSS, sitemap and robots.txt")
        return 0
    except (ValueError, OSError, ET.ParseError) as error:
        print(str(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
