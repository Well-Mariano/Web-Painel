import * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification, GeoJSONSource } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { CORES, ESCALAS, NOME_UF, SEM_PROJETO, contar, faixas, type Escala, type Projeto } from './dados'

export type Territorio = { codigo: string; nome: string; uf?: string }
export type Nivel = Escala
export type Aba = 'geo' | 'rgi'
type Props = {
  projetos: Projeto[]; aba: Aba; uf: Territorio | null; municipio: Territorio | null; rgi: Territorio | null
  aoEscolher: (nivel: Nivel, t: Territorio | null) => void
}
type FC = GeoJSON.FeatureCollection<GeoJSON.Geometry, Record<string, any>>
maplibregl.setWorkerUrl(urlWorker)

const cache = new Map<string, Promise<FC>>()
function carregar(escala: Escala) {
  const nome = ESCALAS[escala].arquivo
  if (!cache.has(nome)) cache.set(nome, fetch(`./geo/${nome}.geojson`).then((r) => r.json()))
  return cache.get(nome)!
}
async function preparar(escala: Escala, n: Map<string, number>): Promise<FC> {
  const geo = await carregar(escala)
  return {
    ...geo,
    features: geo.features.map((f) => ({
      ...f,
      properties: { ...f.properties, nome: f.properties.nome ?? NOME_UF[f.properties.uf], n: n.get(f.properties.cod_ibge) ?? 0 },
    })),
  }
}
const cor = (cortes: readonly number[]) =>
  ['step', ['get', 'n'], SEM_PROJETO, ...cortes.flatMap((c, i) => [c, CORES[i]])] as unknown as ExpressionSpecification
const tiles = (url: string, credito: string) => ({ type: 'raster' as const, tiles: [url], tileSize: 256, attribution: credito })
const VAZIO: FC = { type: 'FeatureCollection', features: [] }
const colecao = (features: FC['features']): FC => ({ type: 'FeatureCollection', features })

function limites(g: GeoJSON.Geometry) {
  const b = new maplibregl.LngLatBounds()
  const andar = (c: any): void => (typeof c[0] === 'number' ? void b.extend(c as [number, number]) : c.forEach(andar))
  andar((g as GeoJSON.Polygon).coordinates)
  return b
}

export default function Mapa({ projetos, aba, uf, municipio, rgi, aoEscolher }: Props) {
  const div = useRef<HTMLDivElement>(null)
  const [mapa, setMapa] = useState<maplibregl.Map | null>(null)
  const [dica, setDica] = useState<{ nome: string; n: number; pos: number; total: number; x: number; y: number } | null>(null)
  const [satelite, setSatelite] = useState(false)
  const base: Escala = aba === 'geo' ? 'uf' : 'rgi'
  const contagem = useMemo(() => contar(base, projetos), [base, projetos])
  const contagemMun = useMemo(() => contar('municipio', projetos), [projetos])
  const ultimo = useRef('')

  useEffect(() => {
    const m = new maplibregl.Map({
      container: div.current!,
      bounds: [[-48.8, -18.4], [-34.7, -1]],
      fitBoundsOptions: { padding: 20 },
      // No celular, o mapa só se move com dois dedos, para não prender a rolagem da página
      cooperativeGestures: window.matchMedia('(max-width: 1023px) and (pointer: coarse)').matches,
      locale: {
        'CooperativeGesturesHandler.MobileHelpText': 'Use dois dedos para mover o mapa',
        'CooperativeGesturesHandler.WindowsHelpText': 'Use Ctrl + rolagem para aproximar o mapa',
        'CooperativeGesturesHandler.MacHelpText': 'Use ⌘ + rolagem para aproximar o mapa',
      },
      style: {
        version: 8,
        sources: {
          padrao: tiles('https://tile.openstreetmap.org/{z}/{x}/{y}.png', '© OpenStreetMap contributors'),
          satelite: tiles('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', '© Esri, Maxar, Earthstar Geographics'),
          base: { type: 'geojson', data: VAZIO }, detalhe: { type: 'geojson', data: VAZIO },
          selecao: { type: 'geojson', data: VAZIO }, selecaoUf: { type: 'geojson', data: VAZIO },
          ufs: { type: 'geojson', data: './geo/estados.geojson' },
        },
        layers: [
          { id: 'fundo', type: 'background', paint: { 'background-color': '#BFD8E2' } },
          { id: 'padrao', type: 'raster', source: 'padrao', paint: { 'raster-saturation': -0.6 } },
          { id: 'satelite', type: 'raster', source: 'satelite', layout: { visibility: 'none' } },
          { id: 'base', type: 'fill', source: 'base' },
          { id: 'linhas', type: 'line', source: 'base', paint: { 'line-color': '#94a3b8', 'line-width': 0.5 } },
          { id: 'detalhe', type: 'fill', source: 'detalhe' },
          { id: 'linhas-detalhe', type: 'line', source: 'detalhe', paint: { 'line-color': '#94a3b8', 'line-width': 0.5 } },
          { id: 'ufs', type: 'line', source: 'ufs', paint: { 'line-color': '#334155', 'line-width': 1 } },
          { id: 'selecaoUf', type: 'line', source: 'selecaoUf', paint: { 'line-color': '#334155', 'line-width': 2 } },
          { id: 'selecao', type: 'line', source: 'selecao', paint: { 'line-color': '#0f172a', 'line-width': 3 } },
        ],
      },
    })
    m.addControl(new maplibregl.NavigationControl(), 'top-right')
    m.addControl(new maplibregl.ScaleControl(), 'bottom-right')
    m.on('load', () => setMapa(m))
    return () => m.remove()
  }, [])

  // Camada base e interações
  useEffect(() => {
    if (!mapa) return
    let cancelado = false
    const sob = (e: maplibregl.MapMouseEvent) => {
      const det = mapa.queryRenderedFeatures(e.point, { layers: ['detalhe'] })[0]
      return { det, f: det ?? mapa.queryRenderedFeatures(e.point, { layers: ['base'] })[0] }
    }
    const dados = (f: maplibregl.MapGeoJSONFeature): Territorio => ({ codigo: f.properties.cod_ibge, nome: f.properties.nome, uf: f.properties.uf })
    const mover = (e: maplibregl.MapMouseEvent) => {
      const { det, f } = sob(e)
      mapa.getCanvas().style.cursor = f ? 'pointer' : ''
      if (!f) return setDica(null)
      const valores = [...(det && aba === 'geo' ? contagemMun : contagem).values()]
      const n = f.properties.n
      setDica({ nome: f.properties.nome, n, pos: n ? valores.filter((v) => v > n).length + 1 : 0, total: valores.length, x: e.point.x, y: e.point.y })
    }
    const clicar = (e: maplibregl.MapMouseEvent) => {
      const { det, f } = sob(e)
      if (!f) return aoEscolher(base, null)
      aoEscolher(det && aba === 'geo' ? 'municipio' : base, dados(f))
    }
    const sair = () => setDica(null)
    preparar(base, contagem).then((geo) => {
      if (cancelado) return
      ;(mapa.getSource('base') as GeoJSONSource).setData(geo)
      mapa.setPaintProperty('base', 'fill-color', cor(ESCALAS[base].cortes))
    })
    mapa.on('mousemove', mover)
    mapa.on('click', clicar)
    mapa.getCanvas().addEventListener('mouseleave', sair)
    return () => {
      cancelado = true
      mapa.off('mousemove', mover)
      mapa.off('click', clicar)
      mapa.getCanvas().removeEventListener('mouseleave', sair)
      setDica(null)
    }
  }, [mapa, aba, base, contagem, contagemMun, aoEscolher])

  // Destaque da seleção: esmaece o restante e mostra o detalhe do território
  useEffect(() => {
    if (!mapa) return
    let cancelado = false
    const fonte = (id: string) => mapa.getSource(id) as GeoJSONSource
    ;['selecao', 'selecaoUf', 'detalhe'].forEach((id) => fonte(id).setData(VAZIO))
    const alguma = !!(uf || municipio || rgi)
    mapa.setPaintProperty('base', 'fill-opacity', alguma ? 0.3 : 0.85)
    if (!alguma) { ultimo.current = ''; return }
    ;(async () => {
      const achar = (g: FC, c: string) => g.features.find((x) => x.properties.cod_ibge === c)
      let foco: FC['features'][number] | undefined
      let detalhe: FC['features'] = []
      let cortes: readonly number[] = ESCALAS.municipio.cortes
      if (aba === 'geo' && uf) {
        const [ufs, muns] = await Promise.all([preparar('uf', contagem), preparar('municipio', contagemMun)])
        if (cancelado) return
        const f = achar(ufs, uf.codigo)
        detalhe = muns.features.filter((x) => x.properties.cod_ibge.startsWith(uf.codigo))
        foco = f
        if (f) fonte('selecaoUf').setData(f)
        if (municipio) {
          const mf = achar(muns, municipio.codigo)
          if (mf) { fonte('selecao').setData(mf); foco = mf }
        }
      } else if (aba === 'rgi' && rgi) {
        const g = await preparar('rgi', contagem)
        if (cancelado) return
        foco = achar(g, rgi.codigo)
        if (foco) { fonte('selecao').setData(foco); detalhe = [foco] }
        cortes = ESCALAS.rgi.cortes
      }
      fonte('detalhe').setData(colecao(detalhe))
      mapa.setPaintProperty('detalhe', 'fill-color', cor(cortes))
      mapa.setPaintProperty('detalhe', 'fill-opacity', 0.9)
      const chave = `${aba}${uf?.codigo}${municipio?.codigo}${rgi?.codigo}`
      if (foco && ultimo.current !== chave) {
        ultimo.current = chave
        mapa.fitBounds(limites(foco.geometry), { padding: 80, maxZoom: 9 })
      }
    })()
    return () => { cancelado = true }
  }, [mapa, aba, uf, municipio, rgi, contagem, contagemMun])

  useEffect(() => {
    mapa?.setLayoutProperty('satelite', 'visibility', satelite ? 'visible' : 'none')
    mapa?.setLayoutProperty('padrao', 'visibility', satelite ? 'none' : 'visible')
  }, [mapa, satelite])

  const nivel: Escala = aba === 'rgi' ? 'rgi' : uf ? 'municipio' : 'uf'
  return (
    <div className="relative h-[55svh] min-h-[320px] min-w-0 lg:h-auto">
      <div ref={div} className="h-full w-full" />
      <div className="absolute top-3 right-14 flex rounded-lg bg-white p-1 text-xs shadow sm:text-sm">
        {[true, false].map((s) => (
          <button key={String(s)} onClick={() => setSatelite(s)} className={`rounded-md px-3 py-1 ${satelite === s ? 'bg-[#0F4C5C] text-white' : ''}`}>
            {s ? 'Satélite' : 'Padrão'}
          </button>
        ))}
      </div>
      <div className="absolute bottom-3 left-3 rounded-xl bg-white px-3 py-2 text-xs shadow-md sm:text-sm lg:px-4 lg:py-3 lg:text-base">
        <p className="mb-1 font-semibold lg:mb-2 lg:text-lg">Projetos por {ESCALAS[nivel].rotulo}</p>
        {['Nenhum', ...faixas(ESCALAS[nivel].cortes)].map((r, i) => (
          <p key={r} className="flex items-center gap-2 py-0.5 lg:gap-3">
            <span className="h-3.5 w-3.5 rounded border border-slate-300 sm:h-4 sm:w-4 lg:h-5 lg:w-5" style={{ background: i ? CORES[i - 1] : SEM_PROJETO }} />{r}
          </p>
        ))}
      </div>
      {dica && (
        <div className="pointer-events-none absolute z-10 rounded-lg bg-white px-3 py-2 text-sm whitespace-nowrap shadow-lg" style={{ left: dica.x + 12, top: dica.y + 12 }}>
          <p className="text-slate-500">{dica.nome}</p>
          <p className="font-bold tabular-nums">{dica.n} {dica.n === 1 ? 'projeto' : 'projetos'}</p>
          {dica.pos > 0 && <p className="text-xs text-slate-500">{dica.pos}º de {dica.total} com projetos</p>}
        </div>
      )}
    </div>
  )
}
