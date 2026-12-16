import { useCallback, useEffect, useMemo, useState } from 'react'
import Busca from './Busca'
import { COD_UF, EIXOS, FAIXAS, NOME_UF, PROJETOS, dinheiro, resumir, type Escala } from './dados'
import Eixos from './Eixos'
import Ficha from './Ficha'
import Indicadores from './Indicadores'
import Filtro, { type Intervalo } from './Filtro'
import Metodologia from './Metodologia'
import Tutorial, { CHAVE } from './Tutorial'
import Mapa, { type Aba, type Nivel, type Territorio } from './Mapa'

const n = (v: number) => v.toLocaleString('pt-BR')

export default function App() {
  const [aba, setAba] = useState<Aba>('geo')
  const [uf, setUf] = useState<Territorio | null>(null)
  const [municipio, setMunicipio] = useState<Territorio | null>(null)
  const [rgi, setRgi] = useState<Territorio | null>(null)
  const [faixa, setFaixa] = useState<Intervalo>([0, FAIXAS.length - 1])
  const [eixosSel, setEixosSel] = useState<string[]>([])
  const [aberta, setAberta] = useState(false)
  const [metodo, setMetodo] = useState(false)
  const [tutorial, setTutorial] = useState(() => {
    try { return !localStorage.getItem(CHAVE) } catch { return true }
  })
  const fecharTutorial = () => {
    setTutorial(false)
    try { localStorage.setItem(CHAVE, '1') } catch { /* navegação privada: o guia volta na próxima visita */ }
  }

  const porOrcamento = useMemo(
    () => PROJETOS.filter((p) => p.orcamento != null && p.orcamento >= FAIXAS[faixa[0]] && p.orcamento <= FAIXAS[faixa[1]]),
    [faixa])
  const projetos = useMemo(
    () => (eixosSel.length ? porOrcamento.filter((p) => p.eixos.some((e) => eixosSel.includes(e))) : porOrcamento),
    [porOrcamento, eixosSel])
  const sel = municipio ?? uf ?? rgi
  const escala: Escala | null = municipio ? 'municipio' : uf ? 'uf' : rgi ? 'rgi' : null
  const r = useMemo(() => resumir(projetos, escala, sel?.codigo ?? null), [projetos, escala, sel])
  const nome = sel?.nome ?? 'Nordeste'
  // Quantos projetos do território têm cada eixo, ignorando o próprio filtro de eixo
  const contagemEixos = useMemo(() => {
    const c: Record<string, number> = Object.fromEntries(EIXOS.map((e) => [e, 0]))
    for (const { p } of resumir(porOrcamento, escala, sel?.codigo ?? null).itens) for (const e of p.eixos) c[e] = (c[e] ?? 0) + 1
    return c
  }, [porOrcamento, escala, sel])
  const filtroEixos = (
    <Eixos contagem={contagemEixos} selecionados={eixosSel} aoLimpar={() => setEixosSel([])}
      aoAlternar={(e) => setEixosSel((x) => (x.includes(e) ? x.filter((y) => y !== e) : [...x, e]))} />
  )

  const escolher = useCallback((n: Nivel, t: Territorio | null) => {
    if (n === 'rgi') { setAba('rgi'); setUf(null); setMunicipio(null); setRgi(t); return }
    setAba('geo'); setRgi(null)
    if (n === 'uf') { setUf(t); setMunicipio(null); return }
    if (t?.uf) setUf({ codigo: COD_UF[t.uf], nome: NOME_UF[t.uf], uf: t.uf })
    setMunicipio(t)
  }, [])
  const subir = useCallback(() => {
    if (municipio) setMunicipio(null); else if (uf) setUf(null); else setRgi(null)
  }, [municipio, uf])
  const trocarAba = (a: Aba) => { setAba(a); setUf(null); setMunicipio(null); setRgi(null) }
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && !aberta && !metodo && !tutorial && subir()
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [aberta, metodo, tutorial, subir])

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200 px-3 py-2 sm:px-5">
        <span className="text-base font-bold text-[#0F4C5C] sm:text-xl">Chamada Nordeste</span>
        <div className="order-3 w-full lg:order-none lg:w-auto"><Filtro valor={faixa} aoMudar={setFaixa} /></div>
        <div className="flex gap-1">
        <button onClick={() => setTutorial(true)} className="rounded-lg px-2 py-2 text-sm font-medium text-[#0F4C5C] hover:bg-slate-100 sm:px-3">Como usar</button>
        <button onClick={() => setMetodo(true)} className="rounded-lg px-2 py-2 text-sm font-medium text-[#0F4C5C] hover:bg-slate-100 sm:px-3">Metodologia</button>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[68%_32%] lg:overflow-hidden">
        <Mapa projetos={projetos} aba={aba} uf={uf} municipio={municipio} rgi={rgi} aoEscolher={escolher} />
        <aside className="bg-[#F8FAFC] p-4 sm:p-5 lg:overflow-y-auto">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/60 p-1">
            {([['geo', 'Estado e município'], ['rgi', 'RGI']] as const).map(([a, rotulo]) => (
              <button key={a} onClick={() => trocarAba(a)}
                className={`rounded-md py-2 text-sm font-medium ${a === aba ? 'bg-[#0F4C5C] text-white' : ''}`}>{rotulo}</button>
            ))}
          </div>
          <Busca projetos={projetos} aoEscolher={escolher} />
          <nav className="mt-3 flex flex-wrap items-center gap-1 text-sm text-slate-600" aria-label="Nível selecionado">
            <button onClick={() => trocarAba(aba)} className="underline">Nordeste</button>
            {[uf, municipio, rgi].filter((x): x is Territorio => !!x).map((x, i, l) => (
              <span key={x.codigo} className="flex items-center gap-1">
                › {i < l.length - 1 ? <button onClick={() => escolher('uf', x)} className="underline">{x.nome}</button> : <b>{x.nome}</b>}
              </span>
            ))}
          </nav>

          <section className="mt-4 rounded-2xl bg-gradient-to-br from-[#F4A340] to-[#D97706] p-5 text-slate-900 shadow">
            <p className="font-semibold">Projetos em {nome}</p>
            <p className="mt-2 text-5xl font-bold tabular-nums">{r.itens.length}</p>
            <p className="mt-1 text-sm">Orçamento rateado: <b className="tabular-nums">{dinheiro(r.orcamento)}</b></p>
            <button disabled={!r.itens.length} onClick={() => setAberta(true)}
              className="mt-4 rounded-lg bg-white/80 px-3 py-2 text-sm font-medium hover:bg-white disabled:opacity-50">
              Ver fichas dos projetos →
            </button>
          </section>
          <div className="mt-5">{filtroEixos}</div>

          <h3 className="mt-5 mb-2 font-semibold">Empregos estimados</h3>
          <div className="grid grid-cols-2 gap-3">
            {[['Diretos na operação', r.diretosOperacao], ['Diretos, fase não informada', r.diretosSemFase]].map(([t, v]) => {
              const x = v as typeof r.diretosOperacao
              return (
                <div key={t as string} className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-xs text-slate-500">{t as string}</p>
                  <p className="text-xl font-bold tabular-nums sm:text-2xl">{x.informam ? n(x.valor) : '—'}</p>
                  <p className="text-xs text-slate-500">{x.informam} de {r.itens.length} projetos informaram</p>
                </div>
              )
            })}
          </div>
          <Indicadores nivel={municipio ? 'municipio' : uf ? 'uf' : rgi ? 'rgi' : 'ne'} codigo={sel?.codigo ?? 'ne'} />
          <p className="mt-4 text-xs text-slate-500">
            Em projetos com vários municípios, orçamento e empregos são divididos em partes iguais entre eles. Empregos são estimativas
            declaradas pelas empresas.
          </p>
        </aside>
      </main>
      {tutorial && <Tutorial aoFechar={fecharTutorial} />}
      {metodo && <Metodologia aoFechar={() => setMetodo(false)} />}
      {aberta && <Ficha titulo={nome} itens={r.itens} filtro={filtroEixos} aoFechar={() => setAberta(false)} />}
    </div>
  )
}
