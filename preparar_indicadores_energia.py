"""Capacidade de geração eólica e solar centralizada por município (ANEEL, SIGA): em operação, em construção e outorgada sem obra iniciada.
Uso, na pasta do projeto:  python preparar_indicadores_energia.py
Saída: src/data/indicadores_energia.json
Não inclui micro e minigeração distribuída (placas em telhados). Em usinas com vários municípios, a potência é dividida igualmente.
"""
import csv, datetime, io, re, sys
from collections import defaultdict
from util_indicadores import NE, abrir, carregar_municipios, grupos, indice_nomes, norm, salvar

URL = ("https://dadosabertos.aneel.gov.br/dataset/6d90b77c-c5f5-4d81-bdec-7bc619494bb9/resource/"
       "11ec447d-698d-4ab8-977f-b424d5deee6a/download/siga-empreendimentos-geracao.csv")
mun = carregar_municipios()
nomes = indice_nomes(mun)

print("Baixando o SIGA da ANEEL...")
bruto = abrir(URL).read()
for cod in ("utf-8-sig", "latin-1"):
    try: texto = bruto.decode(cod); break
    except UnicodeDecodeError: continue
primeira = texto.split("\n", 1)[0]
leitor = csv.DictReader(io.StringIO(texto), delimiter=";" if primeira.count(";") >= primeira.count(",") else ",")
cols = leitor.fieldnames or []

def achar(padrao, descricao):
    c = [x for x in cols if re.search(padrao, x, re.I)]
    if not c:
        sys.exit(f"Não achei a coluna de {descricao}. Colunas do arquivo: {cols}\nMe envie esta linha para eu ajustar o script.")
    return c[0]
c_tipo, c_fase = achar(r"tipogeracao", "tipo de geração"), achar(r"fase", "fase da usina")
c_fisc, c_outo = achar(r"potenciafiscalizada", "potência fiscalizada"), achar(r"potenciaoutorgada", "potência outorgada")
c_mun, c_uf = achar(r"mun", "municípios"), achar(r"^siguf|^uf", "UF")
print(f"  Colunas usadas: {c_tipo}, {c_fase}, {c_fisc}, {c_outo}, {c_mun}, {c_uf}")

def numero(s):
    s = (s or "").strip()
    if not s: return 0.0
    return float(s.replace(".", "").replace(",", ".")) if "," in s else float(s)

TIPOS = {"EOL": "eolica", "UFV": "solar"}
mw = defaultdict(float)   # (município, tipo, situação) -> MW
semcasar, usinas, lidas = defaultdict(float), 0, 0
for r in leitor:
    tipo = TIPOS.get(r[c_tipo].strip())
    if not tipo: continue
    fase = norm(r[c_fase])
    sit = "op" if "operac" in fase else ("outorga" if "naoiniciad" in fase else "obra") if "constru" in fase else None
    if not sit: continue
    kw = numero(r[c_fisc]) if sit == "op" else numero(r[c_outo])
    achados = re.findall(r"([^,;|]+?)\s+-\s+([A-Z]{2})\b", r[c_mun])
    if not achados: achados = [(r[c_mun], r[c_uf].strip())] if r[c_mun].strip() else []
    achados = [(n.strip(), u) for n, u in achados if u in NE]
    if not achados: continue
    lidas += 1
    for n, u in achados:
        cod = nomes.get((u, norm(n)))
        if cod: mw[(cod, tipo, sit)] += kw / len(achados) / 1000
        else: semcasar[f"{n} - {u}"] += kw / len(achados) / 1000
    usinas += 1
print(f"  {usinas} empreendimentos eólicos e solares no Nordeste (operação ou em construção)")
tot, perd = sum(mw.values()), sum(semcasar.values())
if perd / max(tot + perd, 1) > 0.05:
    exemplos = sorted(semcasar.items(), key=lambda x: -x[1])[:8]
    sys.exit(f"{perd:,.0f} MW ({100 * perd / (tot + perd):.0f}%) sem município correspondente. Exemplos: {exemplos}\nMe envie esta mensagem para eu ajustar.")
if semcasar: print(f"  Aviso: {len(semcasar)} nomes sem correspondência ({perd:,.0f} MW), ignorados: {sorted(semcasar)[:5]}")

CAMPOS = {("eolica", "op"): "eolica_mw", ("solar", "op"): "solar_mw", ("eolica", "obra"): "eolica_obra_mw", ("solar", "obra"): "solar_obra_mw",
          ("eolica", "outorga"): "eolica_outorga_mw", ("solar", "outorga"): "solar_outorga_mw"}
def resumo(membros):
    x = {campo: round(sum(mw.get((c, t, s), 0) for c in membros), 2) for (t, s), campo in CAMPOS.items()}
    return x if any(x.values()) else None
valores = {}
for nivel, g in grupos(mun).items():
    valores[nivel] = {c: r for c, m in g.items() if (r := resumo(m))}
ne = valores["ne"]["ne"]
info = {"energia": {"fonte": "ANEEL, SIGA", "ano": datetime.date.today().year, "unidade": "MW"}}
salvar("indicadores_energia.json", info, valores)
print(f"Nordeste -> eólica em operação: {ne['eolica_mw']:,.0f} MW | solar em operação: {ne['solar_mw']:,.0f} MW | "
      f"em construção: eólica {ne['eolica_obra_mw']:,.0f} MW, solar {ne['solar_obra_mw']:,.0f} MW | "
      f"outorgadas sem obra iniciada: eólica {ne['eolica_outorga_mw']:,.0f} MW, solar {ne['solar_outorga_mw']:,.0f} MW")
print(f"Municípios com eólica ou solar: {len(valores['municipio'])}")
