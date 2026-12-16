import { EIXOS } from './dados'

type Props = { contagem: Record<string, number>; selecionados: string[]; aoAlternar: (e: string) => void; aoLimpar: () => void }

// Seleção múltipla: o painel mostra os projetos que tenham qualquer um dos eixos marcados
export default function Eixos({ contagem, selecionados, aoAlternar, aoLimpar }: Props) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold">Eixos de atuação</h3>
        {selecionados.length > 0 && <button onClick={aoLimpar} className="text-sm text-[#0F4C5C] underline">Limpar filtro</button>}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por eixo de atuação">
        {EIXOS.map((e) => {
          const ligado = selecionados.includes(e)
          const n = contagem[e] ?? 0
          return (
            <button key={e} aria-pressed={ligado} disabled={!ligado && n === 0} onClick={() => aoAlternar(e)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                ligado ? 'border-[#0F4C5C] bg-[#0F4C5C] text-white' : 'border-[#0F4C5C]/30 bg-[#0F4C5C]/10 hover:bg-[#0F4C5C]/20'}`}>
              {e}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${ligado ? 'bg-white/25' : 'bg-white'}`}>{n}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
        {selecionados.length ? 'Mostrando projetos com qualquer um dos eixos marcados.' : 'Clique para filtrar. Um projeto pode ter mais de um eixo.'}
      </p>
    </div>
  )
}
