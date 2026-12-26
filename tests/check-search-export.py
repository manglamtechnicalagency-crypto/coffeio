"""Run after npm run build. Tests actual static documents; no browser, API or credentials required."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import xml.etree.ElementTree as ET
import sys


class Document(HTMLParser):
    void = set("area base br col embed hr img input link meta param source track wbr".split())

    def __init__(self, filename):
        super().__init__()
        self.nodes, self.stack = [], []
        self.feed(filename.read_text())

    def handle_starttag(self, tag, attrs):
        node = {"tag": tag, "attrs": dict(attrs), "text": [], "parents": tuple(self.stack)}
        self.nodes.append(node)
        if tag not in self.void:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i]["tag"] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        for node in self.stack:
            node["text"].append(data)

    def all(self, tag, **attrs):
        return [n for n in self.nodes if n["tag"] == tag and all(n["attrs"].get(k) == v for k,v in attrs.items())]

    def one(self, tag, **attrs):
        els = self.all(tag, **attrs)
        assert len(els) == 1, (tag, attrs, len(els))
        return els[0]


def text(node):
    return "".join(node["text"])


def run(out):
    home = Document(out / "index.html")
    origin = "https://coffeio.pages.dev/"
    assert home.one("html")["attrs"]["lang"] == "en-IN"
    assert "JNV Colony, Bikaner" in text(home.one("title"))
    assert "Bikaner" in text(home.one("h1")) and len(home.all("h1")) == 1
    title = text(home.one("title"))
    summary = home.one("meta", name="description")["attrs"]["content"]
    assert all(word in summary for word in ("Coffeio", "Bikaner", "order", "directions"))
    assert home.one("link", rel="canonical")["attrs"]["href"].rstrip("/") + "/" == origin
    assert not any("noindex" in m["attrs"].get("content","") for m in home.all("meta",name="robots"))
    assert home.one("meta", property="og:url")["attrs"]["content"].rstrip("/") + "/" == origin
    for name,attr in (("og","property"),("twitter","name")):
        for field,value in (("title",title),("description",summary),("image",origin+"images/og-image.jpg")):
            assert home.one("meta", **{attr:f"{name}:{field}"})["attrs"]["content"] == value
        assert home.one("meta", **{attr:f"{name}:image:alt"})["attrs"]["content"]
    graph=json.loads(text(home.one("script",type="application/ld+json")))
    assert graph["@context"] == "https://schema.org"
    entities=graph["@graph"]
    assert len({e["@id"] for e in entities})==len(entities)==3
    page,business,menu=entities
    assert business["@type"]=="CafeOrCoffeeShop" and page["mainEntity"]["@id"]==business["@id"]
    assert business["hasMenu"]["@id"]==menu["@id"]==origin+"#menu"
    sections=menu["hasMenuSection"]
    assert [s["name"] for s in sections]==["Hot coffee","Cold drinks","Food","Desserts"]
    assert [len(s["hasMenuItem"]) for s in sections]==[5,5,3,4]
    assert not any(key in business for key in ("openingHours","openingHoursSpecification","aggregateRating","review","priceRange"))
    for k in ("image","logo"):
        assert (out / urlsplit(business[k]).path.lstrip("/")).is_file()
    guide=home.one("aside", id="cafe-guide")
    assert "".join(guide["text"]).count("JNV Colony")>=1
    questions=[n for n in home.all("dt") if guide in n["parents"]]
    answers=[n for n in home.all("dd") if guide in n["parents"]]
    assert len(questions)==len(answers)==4 and all(text(q).endswith("?") for q in questions)
    assert all(len(text(a))>30 for a in answers)
    guide_links={n["attrs"]["href"] for n in home.all("a") if guide in n["parents"]}
    assert {business["hasMap"],"tel:"+business["telephone"],"#menu"}<=guide_links
    assert all(any(host in url for url in guide_links) for host in ("swiggy.com/","zomato.com/","onelink.to/"))
    assert "checkout" in text(answers[-1])
    price_dates=[n for n in home.all("time") if guide in n["parents"]]
    assert len(price_dates)==1 and price_dates[0]["attrs"]["datetime"] and text(price_dates[0])
    addr=business["address"]
    assert all(addr[key] in text(guide) for key in ("streetAddress","addressLocality","addressRegion","postalCode"))
    assert "Allow: /" in (out/"robots.txt").read_text()
    assert "Sitemap: "+origin+"sitemap.xml" in (out/"robots.txt").read_text()
    tree=ET.parse(out/"sitemap.xml")
    assert [el.text for el in tree.findall(".//{*}loc")]==[origin]
    not_found=Document(out/"404.html")
    assert any("noindex" in m["attrs"].get("content","") for m in not_found.all("meta",name="robots"))
    assert not not_found.all("link",rel="canonical")
    print("Search export PASS: canonical, metadata and social cards, images, single H1, linked café + 17-item menu, four visible Q&As, NAP and order links, robots/sitemap, 404 noindex.")


if __name__=="__main__":
    run(Path(sys.argv[1] if len(sys.argv)>1 else "out"))
