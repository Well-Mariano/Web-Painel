"""Funções comuns aos scripts de indicadores (exportações, energia etc.)."""
import json, os, re, ssl, sys, unicodedata, urllib.error, urllib.request

NE = set("MA PI CE RN PB PE AL SE BA".split())

def norm(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)

def abrir(url, timeout=300):
    """Abre a URL; se o certificado do site do governo falhar, tenta de novo sem verificar (dados públicos)."""
    pedido = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        return urllib.request.urlopen(pedido, timeout=timeout)
    except urllib.error.URLError as e:
        if isinstance(getattr(e, "reason", None), ssl.SSLError):
            print("  Aviso: o certificado do site não pôde ser verificado; baixando mesmo assim (dados públicos).")
            return urllib.request.urlopen(pedido, timeout=timeout, context=ssl._create_unverified_context())
        raise

def carregar_municipios():
    geo = json.load(open("public/geo/municipios_ne.geojson", encoding="utf-8"))
    return {f["properties"]["cod_ibge"]: f["properties"] for f in geo["features"]}

def indice_nomes(mun):
    return {(p["uf"], norm(p["nome"])): c for c, p in mun.items()}

def grupos(mun):
    g = {"municipio": {c: [c] for c in mun}, "uf": {}, "rgi": {}, "ne": {"ne": list(mun)}}
    for c, p in mun.items():
        g["uf"].setdefault(c[:2], []).append(c)
        g["rgi"].setdefault(p["cod_rgi"], []).append(c)
    return g

def salvar(arquivo, info, valores):
    os.makedirs("src/data", exist_ok=True)
    caminho = f"src/data/{arquivo}"
    with open(caminho, "w", encoding="utf-8") as f:
        json.dump({"info": info, "valores": valores}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"\nPronto: {caminho}")
