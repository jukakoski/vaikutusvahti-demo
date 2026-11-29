"""Create the local search index. Only public statute URLs and reviewed public links are fetched."""
import argparse
import concurrent.futures
import datetime
import json
import os
import re
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit

import requests
from bs4 import BeautifulSoup
from pypdf import PdfReader

FI = {
    "2003/434": "Hallintolaki", "2004/759": "Työelämän tietosuojalaki",
    "2023/703": "Asiakastietolaki", "2018/1050": "Tietosuojalaki",
    "2025/124": "Kyberturvallisuuslaki", "2019/906": "Tiedonhallintalaki",
    "1999/621": "Julkisuuslaki", "2016/1397": "Hankintalaki",
    "2014/1325": "Yhdenvertaisuuslaki", "1986/609": "Tasa-arvolaki",
}
EU = {
    "02016R0679-20160504": "GDPR", "02024R1689-20260727": "EU:n tekoälysäädös",
}
GUIDE_HOSTS = {"ethics-of-ai.mooc.fi", "ai.xamk.fi", "kehittajille.suomi.fi",
               "www.terveystalo.com", "digifinland.fi", "www.lut.fi"}
LAW_HOSTS = {"publications.europa.eu", "opendata.finlex.fi", "www.finlex.fi"}
def fetch(url, hosts, accept):
    for _ in range(6):
        u = urlsplit(url)
        if u.scheme != "https" or u.hostname not in hosts or u.username or u.password or u.port:
            raise ValueError("Lähdeosoite on sallitun luettelon ulkopuolella.")
        response = requests.get(url, headers={"Accept": accept}, allow_redirects=False, timeout=24)
        if response.is_redirect:
            target = urlsplit(urljoin(url, response.headers["location"]))
            url = urlunsplit(("https", target.netloc, target.path, target.query, ""))
            continue
        response.raise_for_status()
        if response.status_code != 200 or len(response.content) < 300:
            raise ValueError("Lähdesisältö puuttuu.")
        return response.content, url
    raise ValueError("Liikaa uudelleenohjauksia.")

def compact(tag):
    return " ".join(tag.stripped_strings)
def row(key, kind, title, section, url, text):
    return dict(id=key, kind=kind, title=title, section=section, url=url, text=text)
def finlex(code):
    page, _ = fetch("https://www.finlex.fi/fi/lainsaadanto/"+code, LAW_HOSTS, "text/html")
    html = page.decode("utf-8")
    date = re.search(r"ajantasa/(\d{4})-(\d{2})-(\d{2})/fin", html)
    if not date:
        raise ValueError("Finlexin ajantasaversion päivämäärä puuttuu.")
    year, month, day = date.groups()
    changes = re.findall(rf"{int(day)}\.{int(month)}\.{year}/(\d+)", html)
    editions = [year+v.zfill(4) for v in sorted(set(changes),key=int,reverse=True)]+[""]
    for edition in editions:
        url = "https://opendata.finlex.fi/finlex/avoindata/v1/akn/fi/act/statute-consolidated/"+code+"/fin@"+edition
        try:
            raw, _ = fetch(url, LAW_HOSTS, "application/xml")
        except requests.HTTPError as error:
            if error.response.status_code==404:
                continue
            raise
        doc = BeautifulSoup(raw, "xml")
        aliases = [a.get("value","") for a in doc.select("FRBRExpression FRBRalias")]
        if any(date.group() in value for value in aliases):
            break
    else:
        raise ValueError("Finlexin ajantasaista versiota ei voitu todentaa.")
    rows = []
    for tag in doc.find_all("section"):
        num, heading = tag.find("num", recursive=False), tag.find("heading", recursive=False)
        if not num or not tag.get("eId") or not tag.find("content"):
            continue
        section = compact(num)
        anchor = re.sub(r"v[0-9]{8}", "", tag["eId"])
        rows.append(row("fi:"+code+":"+anchor, "law", FI[code], section+" "+(compact(heading) if heading else ""),
                        "https://www.finlex.fi/fi/lainsaadanto/"+code+"#"+anchor, compact(tag)))
    return rows

def eurlex(code):
    raw, url = fetch("https://publications.europa.eu/resource/celex/"+code+".FIN", LAW_HOSTS, "application/xhtml+xml")
    doc = BeautifulSoup(raw, "html.parser")
    rows = []
    for tag in doc.find_all(id=re.compile(r"^art_\d+[a-z]?$")):
        title = tag.select_one(".eli-title") or tag.select_one(".stitle-article-norm")
        num = tag["id"].removeprefix("art_")
        rows.append(row("eu:"+code+":"+num, "law", EU[code], num+" artikla · "+(compact(title) if title else ""),
                        url+"#"+tag["id"], compact(tag)))
    return rows

def guide(url):
    raw, final = fetch(url, GUIDE_HOSTS, "text/html")
    doc = BeautifulSoup(raw, "html.parser")
    main = doc.select_one("article") or doc.select_one("main")
    if not main:
        raise ValueError("Leipäteksti puuttuu.")
    for part in main.select("script,style,nav,aside,footer,button,form"):
        part.decompose()
    title = compact(doc.title).split(" | ")[0]
    section, anchor, result = title, "", []
    for tag in main.find_all(["h1","h2","h3","h4","p","li"]):
        text = compact(tag)
        if tag.name.startswith("h"):
            section, anchor = text, tag.get("id","")
        elif len(text)>65 and not (tag.name=="li" and tag.find("p")):
            result.append(row("guide:"+url+":"+str(len(result)), "guidance", title, section,
                              final+("#"+anchor if anchor else ""), text[:2400]))
    return result

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ethics-pdf", default=os.getenv("VV_ETHICS_PDF"))
    parser.add_argument("--public-only", action="store_true", help="Lue vain julkinen lähdeluettelo")
    parser.add_argument("--output", default=".local-data/index.json")
    args = parser.parse_args()
    jobs = [(code, finlex) for code in FI]+[(code, eurlex) for code in EU]
    if args.public_only:
        urls = Path(__file__).with_name("public-guides.txt").read_text().splitlines()
        jobs.extend((url, guide) for url in urls if url)
    elif args.ethics_pdf:
        links = set()
        for page in PdfReader(args.ethics_pdf).pages:
            for annotation in page.get("/Annots", []):
                uri = annotation.get_object().get("/A", {}).get("/URI")
                if uri and urlsplit(uri).scheme == "https":
                    links.add(str(uri))
        jobs.extend((url, guide) for url in sorted(links))
    documents, failures = [], []
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        futures = [(key,pool.submit(fn,key)) for key,fn in jobs]
        for key,future in futures:
            try:
                chunks=future.result()
                if not chunks:
                    raise ValueError("Indeksoitavia kohtia ei löytynyt.")
                documents.extend(chunks)
                print(key, len(chunks))
            except Exception as error:
                failures.append({"source":key,"error":type(error).__name__})
                print("Lähde jäi lukematta:",key,type(error).__name__)
    target = Path(args.output)
    target.parent.mkdir(mode=0o700, parents=True,exist_ok=True)
    data = dict(updated=datetime.datetime.now(datetime.timezone.utc).isoformat(), documents=documents, failures=failures)
    tmp = target.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False),encoding="utf-8")
    os.chmod(tmp,0o600)
    if failures and target.exists():
        tmp.unlink()
        raise SystemExit("Aiempi indeksi säilytettiin. Tarkista epäonnistuneet lähteet.")
    tmp.replace(target)
    print(len(documents),"lähdekohtaa")
    if failures:
        raise SystemExit(1)
if __name__=="__main__":
    main()
