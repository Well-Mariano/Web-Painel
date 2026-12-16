import dados from './data/projetos.json'

export interface Projeto {
  id: number; nome: string | null; razao_social: string; nome_fantasia: string | null
  eixos: string[]; orcamento: number | null; duracao_meses: number | null
  retorno_meses: number | null; empregados_atuais: number | null
  municipios: { uf: string; nome: string; cod_ibge: string; cod_rgi: string }[]
  empregos: Record<string, number> | null
}
export const PROJETOS = dados as unknown as Projeto[]

export type Escala = 'uf' | 'municipio' | 'rgi'
export const CORES = ['#FBE3BF', '#F2A65A', '#D97706', '#8A3B06']
export const SEM_PROJETO = '#FBF7EE'

// "cortes" = valor mínimo de cada classe de cor, ajustado à distribuição de cada recorte
export const ESCALAS = {
  uf: { rotulo: 'Estado', arquivo: 'estados', cortes: [1, 20, 30, 50] },
  municipio: { rotulo: 'Município', arquivo: 'municipios_ne', cortes: [1, 2, 4, 9] },
  rgi: { rotulo: 'RGI', arquivo: 'rgis_ne', cortes: [1, 3, 6, 11] },
} as const

export function faixas(cortes: readonly number[]) {
  return cortes.map((min, i) => {
    const max = cortes[i + 1] - 1
    return i === cortes.length - 1 ? `${min}+` : max === min ? `${min}` : `${min}–${max}`
  })
}

export const codigoDe = (m: Projeto['municipios'][number], escala: Escala) =>
  escala === 'uf' ? m.cod_ibge.slice(0, 2) : escala === 'rgi' ? m.cod_rgi : m.cod_ibge

// Cada projeto conta uma única vez em cada território
export function contar(escala: Escala, lista: Projeto[] = PROJETOS) {
  const total = new Map<string, number>()
  for (const p of lista)
    for (const c of new Set(p.municipios.map((m) => codigoDe(m, escala)))) total.set(c, (total.get(c) ?? 0) + 1)
  return total
}

// Orçamento e empregos são rateados em partes iguais entre os municípios do projeto
export function resumir(lista: Projeto[], escala: Escala | null, codigo: string | null) {
  const itens: { p: Projeto; fracao: number }[] = []
  for (const p of lista) {
    const n = p.municipios.length
    const k = codigo && escala ? p.municipios.filter((m) => codigoDe(m, escala) === codigo).length : n
    if (k && n) itens.push({ p, fracao: k / n })
  }
  const emprego = (campo: string) => {
    let valor = 0, informam = 0
    for (const { p, fracao } of itens) {
      const v = p.empregos?.[campo]
      if (v != null) { valor += v * fracao; informam++ }
    }
    return { valor: Math.round(valor), informam }
  }
  return {
    itens,
    orcamento: itens.reduce((t, { p, fracao }) => t + (p.orcamento ?? 0) * fracao, 0),
    eixos: [...new Set(itens.flatMap(({ p }) => p.eixos))],
    diretosOperacao: emprego('diretos_operacao'),
    diretosSemFase: emprego('diretos_sem_fase'),
  }
}

export const FAIXAS = [0, 500e3, 1e6, 2e6, 5e6, 10e6, 25e6, 50e6, 100e6, 500e6, 1e9, 5e9, Infinity]

export function dinheiro(v: number) {
  if (!isFinite(v)) return 'sem limite'
  const f = (x: number, u: string) => `R$ ${x.toFixed(1).replace('.', ',').replace(',0', '')} ${u}`
  return v >= 1e12 ? f(v / 1e12, 'tri') : v >= 1e9 ? f(v / 1e9, 'bi') : v >= 1e6 ? f(v / 1e6, 'mi') : v >= 1e3 ? f(v / 1e3, 'mil') : `R$ ${Math.round(v)}`
}

export const NOME_UF: Record<string, string> = { MA: 'Maranhão', PI: 'Piauí', CE: 'Ceará', RN: 'Rio Grande do Norte', PB: 'Paraíba', PE: 'Pernambuco', AL: 'Alagoas', SE: 'Sergipe', BA: 'Bahia' }
export const COD_UF: Record<string, string> = { MA: '21', PI: '22', CE: '23', RN: '24', PB: '25', PE: '26', AL: '27', SE: '28', BA: '29' }

export function dolar(v: number) {
  const f = (x: number, u: string) => `US$ ${x.toFixed(1).replace('.', ',').replace(',0', '')} ${u}`
  return v >= 1e9 ? f(v / 1e9, 'bi') : v >= 1e6 ? f(v / 1e6, 'mi') : v >= 1e3 ? f(v / 1e3, 'mil') : `US$ ${Math.round(v)}`
}

export const EIXOS = ['Bioeconomia', 'Energias renováveis', 'Hidrogênio verde', 'Data center verde', 'Automotivo']
