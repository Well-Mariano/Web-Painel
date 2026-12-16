import { useEffect } from 'react'
import { dinheiro, type Projeto } from './dados'

const ROTULOS: [string, string][] = [
  ['diretos_implantacao', 'Diretos na implantação'], ['diretos_operacao', 'Diretos na operação'],
  ['indiretos_implantacao', 'Indiretos na implantação'], ['indiretos_operacao', 'Indiretos na operação'],
  ['diretos_sem_fase', 'Diretos (fase não informada)'], ['indiretos_sem_fase', 'Indiretos (fase não informada)'],
  ['total_implantacao', 'Total na implantação'], ['total_operacao', 'Total na operação'], ['total_sem_fase', 'Total (fase não informada)'],
]
const meses = (v: number | null) => (v == null ? 'não informado' : `${v} ${v === 1 ? 'mês' : 'meses'}`)

export default function Ficha({ titulo, itens, filtro, aoFechar }: { titulo: string; itens: { p: Projeto; fracao: number }[]; filtro: React.ReactNode; aoFechar: () => void }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [aoFechar])
  const ordenados = [...itens].sort((x, y) => (y.p.orcamento ?? 0) - (x.p.orcamento ?? 0))
  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-slate-900/30" onClick={aoFechar}>
      <aside role="dialog" aria-label="Fichas dos projetos" onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F4C5C]">Projetos em {titulo}</h2>
            <p className="text-sm text-slate-500">{itens.length} {itens.length === 1 ? 'projeto' : 'projetos'}, do maior para o menor orçamento</p>
          </div>
          <button onClick={aoFechar} className="rounded-md px-2 py-1 text-xl leading-none hover:bg-slate-100" aria-label="Fechar">×</button>
        </div>
        <div className="mb-4 rounded-xl bg-slate-50 p-3">{filtro}</div>
        <div className="space-y-3">
          {!ordenados.length && <p className="py-8 text-center text-sm text-slate-500">Nenhum projeto com os filtros atuais.</p>}
          {ordenados.map(({ p, fracao }) => (
            <article key={p.id} className="rounded-xl border border-slate-200 p-4 text-sm">
              <h3 className="font-semibold">{p.nome ?? p.razao_social}</h3>
              <p className="text-slate-500">{p.razao_social}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.eixos.map((e) => <span key={e} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{e}</span>)}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
                <dt className="text-slate-500">Orçamento total</dt><dd className="text-right tabular-nums">{dinheiro(p.orcamento ?? 0)}</dd>
                {fracao < 1 && <><dt className="text-slate-500">Parte neste território</dt><dd className="text-right tabular-nums">{dinheiro((p.orcamento ?? 0) * fracao)}</dd></>}
                <dt className="text-slate-500">Duração</dt><dd className="text-right">{meses(p.duracao_meses)}</dd>
                <dt className="text-slate-500">Prazo de retorno</dt><dd className="text-right">{meses(p.retorno_meses)}</dd>
                {ROTULOS.filter(([k]) => p.empregos?.[k] != null).map(([k, r]) => (
                  <><dt key={k} className="text-slate-500">{r}</dt><dd className="text-right tabular-nums">{p.empregos![k].toLocaleString('pt-BR')}</dd></>
                ))}
                {!p.empregos && <><dt className="text-slate-500">Empregos estimados</dt><dd className="text-right">não informado</dd></>}
              </dl>
              <p className="mt-2 text-xs text-slate-500">{p.municipios.map((m) => `${m.nome} (${m.uf})`).join(', ')}</p>
            </article>
          ))}
        </div>
      </aside>
    </div>
  )
}
