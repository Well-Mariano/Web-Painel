import { FAIXAS, dinheiro } from './dados'

export type Intervalo = [number, number]
const ultimo = FAIXAS.length - 1

export default function Filtro({ valor: [a, b], aoMudar }: { valor: Intervalo; aoMudar: (v: Intervalo) => void }) {
  const pos = (i: number) => (i / ultimo) * 100
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:gap-3 sm:px-4 sm:text-sm">
      <span className="hidden text-slate-500 sm:inline">Orçamento</span>
      <span className="w-[4.5rem] text-right font-semibold tabular-nums sm:w-20">{dinheiro(FAIXAS[a])}</span>
      <div className="faixa relative h-6 min-w-[110px] flex-1 lg:w-48 lg:flex-none">
        <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded bg-slate-200" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded bg-[#0F4C5C]" style={{ left: `${pos(a)}%`, width: `${pos(b) - pos(a)}%` }} />
        <input type="range" min={0} max={ultimo} value={a} aria-label="Orçamento mínimo"
          onChange={(e) => aoMudar([Math.min(+e.target.value, b), b])} />
        <input type="range" min={0} max={ultimo} value={b} aria-label="Orçamento máximo"
          onChange={(e) => aoMudar([a, Math.max(+e.target.value, a)])} />
      </div>
      <span className="w-[4.5rem] font-semibold tabular-nums sm:w-20">{b === ultimo ? `${dinheiro(FAIXAS[ultimo - 1])}+` : dinheiro(FAIXAS[b])}</span>
    </div>
  )
}
