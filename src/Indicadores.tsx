import { dinheiro, dolar } from './dados'
import { ano, obter, tem } from './fontesIndicadores'

const SETORES = [
  ['vab_agro_pct', 'Agropecuária', '#6B8F4E'], ['vab_ind_pct', 'Indústria', '#0F4C5C'],
  ['vab_serv_pct', 'Serviços', '#E9B44C'], ['vab_adm_pct', 'Administração pública', '#94A3B8'],
] as const
const n = (v: number) => Math.round(v).toLocaleString('pt-BR')
// Nomes de produtos do Comex Stat podem ser longos: fica só o trecho antes do primeiro ponto e vírgula
const limpo = (s: string) => s.replace(/\u00a0/g, ' ').split(';')[0].trim()
const mw = (v = 0) => `${Math.round(v).toLocaleString('pt-BR')} MW`
const pct = (v: number) => `${v.toFixed(1).replace('.', ',')}%`

function Cartao({ titulo, children, fonte }: { titulo: string; children: React.ReactNode; fonte: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs text-slate-500">{titulo}</p>
      {children}
      <p className="mt-1 text-[11px] text-slate-400">{fonte}</p>
    </div>
  )
}

export default function Indicadores({ nivel, codigo }: { nivel: 'municipio' | 'uf' | 'rgi' | 'ne'; codigo: string }) {
  const v = obter(nivel, codigo)
  if (!tem('populacao')) return null
  const fonte = (k: string, sigla: string) => `${sigla}, ${ano(k)}`
  const soma = nivel === 'municipio' ? '' : ' · soma dos municípios'
  const semRegistro = <p className="text-sm text-slate-500">Sem registro</p>
  return (
    <>
      <h3 className="mt-5 mb-2 font-semibold">Indicadores socioeconômicos</h3>
      <div className="grid grid-cols-2 gap-3">
        <Cartao titulo="População" fonte={fonte('populacao', 'Censo')}>
          <p className="text-xl font-bold tabular-nums sm:text-2xl">{n(v.populacao)}</p>
        </Cartao>
        <Cartao titulo="PIB" fonte={fonte('pib', 'IBGE') + soma}>
          <p className="text-xl font-bold tabular-nums sm:text-2xl">{dinheiro(v.pib)}</p>
          {v.pib_per_capita && <p className="text-xs text-slate-500 tabular-nums">R$ {n(v.pib_per_capita)} per capita</p>}
        </Cartao>
        {v.vab_agro_pct !== undefined && (
          <div className="col-span-2">
            <Cartao titulo="Composição do valor adicionado" fonte={fonte('vab_agro', 'IBGE, PIB dos Municípios') + soma}>
              <div className="my-2 flex h-3 overflow-hidden rounded-full" role="img"
                aria-label={SETORES.map(([k, r]) => `${r} ${pct(v[k] ?? 0)}`).join(', ')}>
                {SETORES.map(([k, , cor]) => <div key={k} style={{ width: `${v[k] ?? 0}%`, background: cor }} />)}
              </div>
              <div className="grid grid-cols-2 gap-x-3 text-xs">
                {SETORES.map(([k, r, cor]) => (
                  <p key={k} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: cor }} />{r}
                    <b className="ml-auto tabular-nums">{pct(v[k] ?? 0)}</b>
                  </p>
                ))}
              </div>
            </Cartao>
          </div>
        )}
        {tem('exportacoes') && (
          <Cartao titulo="Exportações" fonte={fonte('exportacoes', 'Comex Stat') + soma + ' · município do exportador'}>
            {v.exportacoes ? (
              <>
                <p className="text-xl font-bold tabular-nums sm:text-2xl">{dolar(v.exportacoes)}</p>
                <ul className="mt-1 space-y-0.5 text-xs text-slate-600">
                  {(v.produtos as [string, string, number][]).map(([c, nome, x]) => (
                    <li key={c} className="flex justify-between gap-2"><span className="truncate" title={limpo(nome)}>{limpo(nome)}</span><span className="tabular-nums">{pct((100 * x) / v.exportacoes)}</span></li>
                  ))}
                </ul>
              </>
            ) : semRegistro}
          </Cartao>
        )}
        {tem('energia') && (
          <Cartao titulo="Energia eólica e solar" fonte={fonte('energia', 'ANEEL, SIGA') + soma + ' · geração centralizada'}>
            {v.eolica_mw || v.solar_mw ? (
              <>
                <p className="text-sm">Eólica <b className="text-lg tabular-nums">{mw(v.eolica_mw)}</b></p>
                <p className="text-sm">Solar <b className="text-lg tabular-nums">{mw(v.solar_mw)}</b></p>
              </>
            ) : <p className="text-sm text-slate-500">Sem usinas em operação</p>}
            {(v.eolica_obra_mw || v.solar_obra_mw) > 0 && (
              <p className="text-xs text-slate-500">Em construção: {mw((v.eolica_obra_mw ?? 0) + (v.solar_obra_mw ?? 0))}</p>
            )}
            {(v.eolica_outorga_mw || v.solar_outorga_mw) > 0 && (
              <p className="text-xs text-slate-500">Outorgada, obra não iniciada: {mw((v.eolica_outorga_mw ?? 0) + (v.solar_outorga_mw ?? 0))}</p>
            )}
          </Cartao>
        )}
        <Cartao titulo="Produção agrícola" fonte={fonte('agricola', 'PAM') + soma}>
          {v.agricola ? <p className="text-xl font-bold tabular-nums sm:text-2xl">{dinheiro(v.agricola)}</p> : semRegistro}
        </Cartao>
        <Cartao titulo="Extração vegetal e silvicultura" fonte={fonte('extrativismo', 'PEVS') + soma}>
          {v.extrativismo ? <p className="text-xl font-bold tabular-nums sm:text-2xl">{dinheiro(v.extrativismo)}</p> : semRegistro}
        </Cartao>
      </div>
    </>
  )
}
