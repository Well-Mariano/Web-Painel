import { useEffect, useMemo, useState } from 'react'
import { ESCALAS, NOME_UF, contar, type Escala, type Projeto } from './dados'
import type { Nivel, Territorio } from './Mapa'

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const ROTULO_NIVEL: Record<Escala, string> = { uf: 'estado', municipio: 'município', rgi: 'RGI' }
const ORDEM: Escala[] = ['uf', 'municipio', 'rgi']
type Base = { nivel: Nivel; t: Territorio; rotulo: string }

export default function Busca({ projetos, aoEscolher }: { projetos: Projeto[]; aoEscolher: (n: Nivel, t: Territorio) => void }) {
  const [texto, setTexto] = useState('')
  const [todos, setTodos] = useState<Base[]>([])
  const [ativa, setAtiva] = useState(0)

  useEffect(() => {
    Promise.all(ORDEM.map((e) => fetch(`./geo/${ESCALAS[e].arquivo}.geojson`).then((r) => r.json()))).then((gs) =>
      setTodos(gs.flatMap((g, i) => g.features.map(({ properties: p }: { properties: Record<string, string> }) => {
        const nivel = ORDEM[i]
        const nome = p.nome ?? NOME_UF[p.uf]
        return { nivel, t: { codigo: p.cod_ibge, nome, uf: p.uf }, rotulo: nivel === 'uf' ? `${nome} (${p.uf})` : `${nome} - ${p.uf}` }
      }))))
  }, [])

  const contagens = useMemo(() => Object.fromEntries(ORDEM.map((e) => [e, contar(e, projetos)])) as Record<Escala, Map<string, number>>, [projetos])
  const termo = normalizar(texto.trim())
  const achados = useMemo(() => {
    if (!termo) return []
    const n = (o: Base) => contagens[o.nivel].get(o.t.codigo) ?? 0
    return todos.filter((o) => normalizar(o.rotulo).includes(termo))
      .sort((a, b) => +!normalizar(a.rotulo).startsWith(termo) - +!normalizar(b.rotulo).startsWith(termo)
        || ORDEM.indexOf(a.nivel) - ORDEM.indexOf(b.nivel) || n(b) - n(a) || a.rotulo.localeCompare(b.rotulo, 'pt-BR'))
      .slice(0, 8).map((o) => ({ ...o, n: n(o) }))
  }, [termo, todos, contagens])

  const escolher = (o: Base) => { aoEscolher(o.nivel, o.t); setTexto('') }
  return (
    <div className="relative mt-3">
      <input value={texto} onChange={(e) => { setTexto(e.target.value); setAtiva(0) }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setTexto('')
          if (!achados.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setAtiva((ativa + 1) % achados.length) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setAtiva((ativa - 1 + achados.length) % achados.length) }
          if (e.key === 'Enter') escolher(achados[ativa])
        }}
        placeholder="Buscar estado, município ou RGI..." aria-label="Buscar território"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-[#0F4C5C]" />
      {termo && todos.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm shadow-lg">
          {achados.map((o, i) => (
            <li key={o.nivel + o.t.codigo}>
              <button onClick={() => escolher(o)} onMouseEnter={() => setAtiva(i)}
                className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left ${i === ativa ? 'bg-slate-100' : ''}`}>
                <span>{o.rotulo} <span className="text-xs text-slate-500">· {ROTULO_NIVEL[o.nivel]}</span></span>
                <span className="text-slate-500 tabular-nums">{o.n}</span>
              </button>
            </li>
          ))}
          {!achados.length && <li className="px-3 py-2 text-slate-500">Nenhum resultado</li>}
        </ul>
      )}
    </div>
  )
}
