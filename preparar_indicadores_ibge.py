"""Indicadores do IBGE para o painel: população, PIB, composição do valor adicionado,
produção agrícola (PAM) e extração vegetal + silvicultura (PEVS).

Uso, na pasta do projeto (onde está public/geo):  python preparar_indicadores_ibge.py
Saída: src/data/indicadores_ibge.json (municípios, estados, RGIs e Nordeste, prontos para consulta)
Precisa de internet. Os códigos de variáveis são descobertos pelo nome na API de metadados do IBGE
e conferidos antes de baixar; se algo não bater, o script para e explica.
"""
import json, re, sys, time, urllib.request

API = "https://servicodados.ibge.gov.br/api/v3/agregados"
UFS = "21,22,23,24,25,26,27,28,29"
LOC = f"N6[N3[{UFS}]]"

def get(url, tentativas=4):
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                return json.load(r)
        except Exception as e:
            if i == tentativas - 1:
                sys.exit(f"Falha ao acessar {url}\n  {e}")
            time.sleep(3 * (i + 1))

def meta(tabela):
    return get(f"{API}/{tabela}/metadados")

def variavel(m, padrao, nao=None):
    achadas = [v for v in m["variaveis"] if re.search(padrao, v["nome"], re.I) and not (nao and re.search(nao, v["nome"], re.I))]
    if len(achadas) != 1:
        sys.exit(f"Tabela {m['id']}: esperava 1 variável com /{padrao}/, achei {[v['nome'] for v in achadas]}.\n"
                 f"Variáveis da tabela: {[(v['id'], v['nome']) for v in m['variaveis']]}")
    return achadas[0]

def categoria_total(m, nome_class):
    for c in m["classificacoes"]:
        if re.search(nome_class, c["nome"], re.I):
            t = [x for x in c["categorias"] if re.fullmatch(r"total", x["nome"].strip(), re.I)]
            if len(t) != 1:
                sys.exit(f"Tabela {m['id']}: não achei a categoria 'Total' em '{c['nome']}'")
            return c["id"], t[0]["id"]
    sys.exit(f"Tabela {m['id']}: classificação /{nome_class}/ não encontrada: {[c['nome'] for c in m['classificacoes']]}")

def baixar(tabela, var, periodos="-1", classe=None):
    """Devolve {cod_municipio: (ano, valor)} com o período mais recente que tenha dado."""
    url = f"{API}/{tabela}/periodos/{periodos}/variaveis/{var}?localidades={LOC}"
    if classe:
        url += f"&classificacao={classe[0]}[{classe[1]}]"
    saida = {}
    for r in get(url)[0]["resultados"]:
        for s in r["series"]:
            for ano, v in sorted(s["serie"].items()):
                if v not in (None, "", "-", "...", "X", "..", "0") or v == "0":
                    try: saida[s["localidade"]["id"]] = (int(ano), float(v))
                    except ValueError: pass
    return saida

def rotular(d):
    anos = {a for a, _ in d.values()}
    return max(anos) if anos else None

dados, info = {}, {}
def guardar(chave, d, escala, rotulo, fonte, unidade, **extra):
    dados[chave] = {k: v * escala for k, (_, v) in d.items()}
    info[chave] = {"rotulo": rotulo, "fonte": fonte, "unidade": unidade, "ano": rotular(d), "municipios_com_dado": len(d), **extra}
    print(f"  {rotulo}: {len(d)} municípios, ano {info[chave]['ano']}")

print("População (Censo 2022)")
m = meta(4714)
v = variavel(m, r"^população residente$")
guardar("populacao", baixar(4714, v["id"], "2022"), 1, "População residente", "IBGE, Censo Demográfico 2022", "hab")

print("PIB dos Municípios")
m = meta(5938)
v = variavel(m, r"^produto interno bruto a preços correntes$", r"per capita")
guardar("pib", baixar(5938, v["id"]), 1000, "PIB a preços correntes", "IBGE, PIB dos Municípios", "R$")

print("Valor adicionado por setor (último ano publicado com a abertura)")
setores = {"vab_agro": r"agropecu", "vab_ind": r"ind[uú]stria", "vab_serv": r"dos servi[cç]os", "vab_adm": r"da administra"}
for chave, pad in setores.items():
    achadas = [x for x in m["variaveis"] if re.search(r"^valor adicionado bruto", x["nome"], re.I) and re.search(pad, x["nome"], re.I)]
    if len(achadas) != 1:
        sys.exit(f"Setor {chave}: variáveis candidatas {[x['nome'] for x in achadas]}")
    guardar(chave, baixar(5938, achadas[0]["id"], "-5"), 1000, achadas[0]["nome"], "IBGE, PIB dos Municípios", "R$")

print("Produção agrícola (PAM)")
m = meta(5457)
v = variavel(m, r"^valor da produ[cç][aã]o$")
guardar("agricola", baixar(5457, v["id"], classe=categoria_total(m, r"produto das lavouras")), 1000,
        "Valor da produção das lavouras", "IBGE, Produção Agrícola Municipal", "R$")

print("Extração vegetal e silvicultura (PEVS)")
soma, anos = {}, set()
for tabela, nome_class in ((289, r"tipo de produto extrativo"), (291, r"esp[eé]cie florestal|tipo de produto")):
    m = meta(tabela)
    v = variavel(m, r"^valor da produ[cç][aã]o", r"percentual|participa")
    d = baixar(tabela, v["id"], classe=categoria_total(m, nome_class))
    for k, (a, x) in d.items():
        soma[k] = (a, soma.get(k, (a, 0))[1] + x)
    anos |= {a for a, _ in d.values()}
guardar("extrativismo", soma, 1000, "Valor da extração vegetal e silvicultura", "IBGE, PEVS", "R$")

# ---- Agregação para estados, RGIs e Nordeste ----
geo = json.load(open("public/geo/municipios_ne.geojson", encoding="utf-8"))
mun = {f["properties"]["cod_ibge"]: f["properties"] for f in geo["features"]}
ADITIVOS = list(dados)
def somar(codigos):
    return {c: round(sum(dados[c].get(m, 0) for m in codigos), 2) for c in ADITIVOS}
def derivados(x):
    out = dict(x)
    if x.get("populacao") and "pib" in x:
        out["pib_per_capita"] = round(x["pib"] / x["populacao"], 2)
    tot = sum(x.get(k, 0) for k in setores)
    if tot:
        for k in setores:
            if k in x: out[k + "_pct"] = round(100 * x[k] / tot, 2)
    return out

grupos = {"municipio": {c: [c] for c in mun}, "uf": {}, "rgi": {}, "ne": {"ne": list(mun)}}
for c, p in mun.items():
    grupos["uf"].setdefault(c[:2], []).append(c)
    grupos["rgi"].setdefault(p["cod_rgi"], []).append(c)
saida = {"info": info, "valores": {}}
for nivel, g in grupos.items():
    saida["valores"][nivel] = {}
    for cod, membros in g.items():
        if nivel == "municipio":
            x = {k: dados[k][cod] for k in ADITIVOS if cod in dados[k]}
        else:
            x = somar(membros)
            x["_municipios"] = len(membros)
        saida["valores"][nivel][cod] = derivados(x)

import os
os.makedirs("src/data", exist_ok=True)
with open("src/data/indicadores_ibge.json", "w", encoding="utf-8") as f:
    json.dump(saida, f, ensure_ascii=False, separators=(",", ":"))
print("\nPronto: src/data/indicadores_ibge.json")
ne = saida["valores"]["ne"]["ne"]
print("Nordeste -> população:", f"{ne['populacao']:,.0f}", "| PIB (R$ bi):", round(ne["pib"] / 1e9, 1), "| PIB per capita (R$):", round(ne["pib_per_capita"]))
faltam = [k for k in ("populacao", "pib", "agricola") if len(dados[k]) < 1790]
print("Cobertura incompleta (<1.790 municípios):", faltam or "nenhuma")
