import { useEffect } from 'react'
import { PROJETOS } from './dados'
import { ano, tem } from './fontesIndicadores'

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 font-semibold text-[#0F4C5C]">{titulo}</h3>
      <div className="space-y-2 text-sm leading-relaxed text-slate-700">{children}</div>
    </section>
  )
}

export default function Metodologia({ aoFechar }: { aoFechar: () => void }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [aoFechar])
  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-slate-900/30" onClick={aoFechar}>
      <aside role="dialog" aria-label="Metodologia" onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-bold text-[#0F4C5C]">Metodologia e fontes</h2>
          <button onClick={aoFechar} aria-label="Fechar" className="rounded-md px-2 py-1 text-xl leading-none hover:bg-slate-100">×</button>
        </div>

        <Secao titulo="O que o painel mostra">
          <p>O painel distribui no território {PROJETOS.length} projetos aprovados na Chamada Nordeste e os relaciona a indicadores
            socioeconômicos de estados, municípios e Regiões Geográficas Imediatas (RGI). Ele serve para apoiar a leitura da presença
            dos projetos no território e não substitui a análise individual de cada proposta.</p>
        </Secao>

        <Secao titulo="Projetos">
          <p>Cada projeto é contado uma única vez em cada território, mesmo que atue em vários municípios do mesmo estado ou da mesma RGI.</p>
          <p>Nos projetos com mais de um município de execução, o orçamento é dividido em partes iguais entre eles, porque a base não
            informa a distribuição real. O mesmo vale para os empregos. Já o filtro de orçamento considera o valor total do projeto, e não a parte rateada.</p>
          <p>O filtro de eixos mostra os projetos que tenham qualquer um dos eixos marcados; como um projeto pode ter mais de um eixo, a soma por eixo pode superar o total. Os eixos foram classificados a partir do campo de subtemas da proposta.</p>
          <p>As cores do mapa indicam a quantidade de projetos, com faixas ajustadas à distribuição de cada recorte (estado, município ou RGI).</p>
        </Secao>

        <Secao titulo="Empregos estimados">
          <p>Os números foram lidos do campo de impactos esperados da proposta, que é texto livre escrito pelas empresas. São estimativas
            declaradas, sem verificação independente.</p>
          <p>Quando o texto traz uma faixa, usamos o menor valor. Consideramos apenas os empregos que o projeto promete gerar, sem
            números do setor nem empregos já existentes. Quando o texto não informa a fase, os empregos aparecem separados, como
            "fase não informada". "Não informado" significa que a proposta não trouxe um número, e não que o projeto não gere emprego.</p>
        </Secao>

        <Secao titulo="Indicadores socioeconômicos">
          <ul className="list-disc space-y-1 pl-5">
            <li>População: IBGE, Censo Demográfico {ano('populacao')}.</li>
            <li>PIB: IBGE, PIB dos Municípios, {ano('pib')}, a preços correntes. O PIB per capita é calculado dividindo o PIB pela população do Censo {ano('populacao')}.</li>
            <li>Composição do valor adicionado: IBGE, PIB dos Municípios, {ano('vab_agro')}. A edição mais recente do PIB foi divulgada sem a divisão por setor, por isso este cartão pode ter ano anterior ao do PIB.</li>
            <li>Produção agrícola: IBGE, Produção Agrícola Municipal, {ano('agricola')}, valor da produção das lavouras.</li>
            <li>Extração vegetal e silvicultura: IBGE, Produção da Extração Vegetal e da Silvicultura, {ano('extrativismo')}, valor da produção.</li>
            {tem('exportacoes') && <li>Exportações: MDIC, Comex Stat, {ano('exportacoes')}, valor FOB em dólares. O valor é atribuído ao município do domicílio fiscal da empresa exportadora, que nem sempre é o da produção, e tende a concentrar valores em municípios com portos.</li>}
            {tem('energia') && <li>Energia eólica e solar: Aneel, Sistema de Informações de Geração (SIGA), consulta de {ano('energia')}. Considera usinas centralizadas em operação (potência fiscalizada), em construção e outorgadas com obra ainda não iniciada (potência outorgada, que indica intenção e não garante a construção); não inclui a micro e minigeração distribuída. Em usinas que atendem a mais de um município, a potência é dividida igualmente.</li>}
          </ul>
          <p>Nos estados, nas RGIs e no total do Nordeste, os valores são a soma dos municípios; percentuais e valores per capita são
            recalculados a partir dessas somas. "Sem registro" indica que a pesquisa não registrou produção no município.</p>
        </Secao>

        <Secao titulo="Mapas">
          <p>Os limites territoriais são do IBGE (malhas municipais de 2020 e RGIs de 2019), distribuídos pelo pacote geobr, do Ipea, e
            simplificados para o site carregar rápido. Por isso as divisas são aproximadas e não servem para medições. O fundo do mapa é
            do OpenStreetMap (© colaboradores do OpenStreetMap) e, na opção satélite, da Esri.</p>
        </Secao>

        <Secao titulo="Limitações">
          <p>Os indicadores têm anos de referência diferentes entre si e em relação aos projetos. O PIB e a produção agrícola são valores
            correntes, não corrigidos pela inflação, e não devem ser comparados entre anos. Valores atribuídos a um município podem não
            refletir onde a atividade ocorre, como no caso de empresas com sede em um município e produção em outro.</p>
        </Secao>
      </aside>
    </div>
  )
}
