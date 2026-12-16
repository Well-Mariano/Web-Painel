"""Exportações por município (Comex Stat / MDIC): valor em US$ FOB e principais produtos (SH4).
Uso, na pasta do projeto:  python preparar_indicadores_exportacoes.py        (tenta 2025, 2024, 2023)
                           python preparar_indicadores_exportacoes.py 2024   (ano específico)
Saída: src/data/indicadores_exportacoes.json.  O arquivo é grande; leva alguns minutos.
Atenção: o município é o do domicílio fiscal da empresa exportadora, não necessariamente o da produção.
"""
import csv, io, sys, urllib.error
from collections import Counter, defaultdict
from util_indicadores import NE, abrir, carregar_municipios, grupos, salvar

BASE = "https://balanca.economia.gov.br/balanca/bd/"
mun = carregar_municipios()
anos = [int(sys.argv[1])] if len(sys.argv) > 1 else [2025, 2024, 2023]

resp, ano = None, None
for a in anos:
    try:
        print(f"Baixando exportações municipais de {a}...")
        resp, ano = abrir(f"{BASE}comexstat-bd/mun/EXP_{a}_MUN.csv"), a
        break
    except urllib.error.HTTPError as e:
        if e.code != 404:
            sys.exit(f"Erro HTTP {e.code} ao baixar {a}")
        print(f"  {a}: arquivo não encontrado, tentando o ano anterior")
if resp is None:
    sys.exit("Nenhum ano disponível. Tente informar o ano: python preparar_indicadores_exportacoes.py 2024")

leitor = csv.DictReader(io.TextIOWrapper(resp, encoding="utf-8-sig", newline=""), delimiter=";")
precisa = {"SH4", "SG_UF_MUN", "CO_MUN", "VL_FOB"}
if not precisa <= set(leitor.fieldnames or []):
    sys.exit(f"Colunas inesperadas: {leitor.fieldnames}. Me envie esta linha para eu ajustar o script.")

total, produtos, linhas = Counter(), defaultdict(Counter), 0
for r in leitor:
    linhas += 1
    if linhas % 500000 == 0: print(f"  {linhas:,} linhas lidas")
    if r["SG_UF_MUN"] not in NE: continue
    cod, valor = r["CO_MUN"].strip(), float(r["VL_FOB"] or 0)
    total[cod] += valor
    produtos[cod][r["SH4"].strip()] += valor
print(f"  {linhas:,} linhas; {len(total)} municípios do Nordeste com exportação")

casam = sum(c in mun for c in total)
if casam / max(len(total), 1) < 0.9:
    sys.exit(f"Só {casam} de {len(total)} códigos de município batem com o código IBGE (exemplos: {list(total)[:5]}). "
             "Me envie esta mensagem para eu ajustar a ligação.")
fora = {c: v for c, v in total.items() if c not in mun}
if fora: print(f"  Aviso: {len(fora)} códigos fora da malha (US$ {sum(fora.values()):,.0f}) foram ignorados")

nomes = {}
try:
    r = csv.DictReader(io.TextIOWrapper(abrir(BASE + "tabelas/NCM_SH.csv"), encoding="latin-1", newline=""), delimiter=";")
    for x in r: nomes[x["CO_SH4"].strip()] = x["NO_SH4_POR"].replace("\xa0", " ").split(";")[0].strip()
except Exception as e:
    print(f"  Aviso: nomes dos produtos indisponíveis ({e}); serão mostrados os códigos SH4")

def resumo(membros):
    v, p = 0.0, Counter()
    for c in membros:
        v += total.get(c, 0); p.update(produtos.get(c, {}))
    if v <= 0: return None
    return {"exportacoes": round(v), "produtos": [[k, nomes.get(k, k), round(x)] for k, x in p.most_common(3)]}

valores = {}
for nivel, g in grupos(mun).items():
    valores[nivel] = {c: r for c, m in g.items() if (r := resumo(m))}
ne = valores["ne"]["ne"]
info = {"exportacoes": {"fonte": "MDIC, Comex Stat", "ano": ano, "unidade": "US$ FOB"}}
salvar("indicadores_exportacoes.json", info, valores)
print(f"Nordeste {ano} -> exportações: US$ {ne['exportacoes'] / 1e9:.1f} bi | principais produtos: {[p[1] for p in ne['produtos']]}")
print(f"Municípios com exportação: {len(valores['municipio'])}")
