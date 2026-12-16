import { useEffect, useState } from 'react'

const PASSOS = [
  { titulo: 'Bem-vindo ao painel da Chamada Nordeste', texto: 'Aqui você vê onde estão os projetos aprovados e os indicadores de cada território. Este guia rápido leva menos de um minuto.' },
  { titulo: 'Leia o mapa pelas cores', texto: 'Quanto mais escura a cor, mais projetos há no território. A legenda, no canto inferior esquerdo, mostra as faixas. Passe o mouse sobre um território para ver o nome, a quantidade de projetos e a posição dele no ranking.' },
  { titulo: 'Clique para aprofundar', texto: 'Clique em um estado para ver seus municípios, e depois em um município para ver os detalhes dele. O caminho no painel à direita (por exemplo, Nordeste › Pernambuco › Caruaru) permite voltar, e a tecla Esc sobe um nível.' },
  { titulo: 'Busque ou mude de recorte', texto: 'A busca encontra estados, municípios e RGIs, e leva direto ao território escolhido. A aba RGI mostra as 154 regiões geográficas imediatas, que agrupam municípios próximos.' },
  { titulo: 'Filtre por orçamento e por eixo', texto: 'Os dois controles no topo definem a faixa de orçamento total dos projetos, e os botões de eixos de atuação no painel (Bioeconomia, Energias renováveis e outros) deixam só os projetos de cada tema. Mapa, contagens, empregos e indicadores se atualizam na hora.' },
  { titulo: 'Veja os detalhes', texto: 'No painel à direita estão os projetos do território, com orçamento, eixos de atuação, empregos estimados e indicadores socioeconômicos. O botão "Ver fichas dos projetos" abre a lista completa, e o botão Metodologia explica as fontes e os cálculos.' },
]

export const CHAVE = 'chamada-nordeste-tutorial-visto'

export default function Tutorial({ aoFechar }: { aoFechar: () => void }) {
  const [i, setI] = useState(0)
  const ultimo = i === PASSOS.length - 1
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar()
      if (e.key === 'ArrowRight' && !ultimo) setI((x) => x + 1)
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [aoFechar, ultimo])
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4" onClick={aoFechar}>
      <div role="dialog" aria-label="Como usar o painel" onClick={(e) => e.stopPropagation()}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <p className="text-xs font-medium text-slate-500">Passo {i + 1} de {PASSOS.length}</p>
        <h2 className="mt-1 text-xl font-bold text-[#0F4C5C]">{PASSOS[i].titulo}</h2>
        <p className="mt-3 text-base leading-relaxed text-slate-700">{PASSOS[i].texto}</p>
        <div className="mt-5 flex justify-center gap-1.5" aria-hidden>
          {PASSOS.map((_, k) => <span key={k} className={`h-2 w-2 rounded-full ${k === i ? 'bg-[#0F4C5C]' : 'bg-slate-300'}`} />)}
        </div>
        <div className="mt-5 flex items-center justify-between">
          <button onClick={aoFechar} className="text-sm text-slate-500 underline">Pular</button>
          <div className="flex gap-2">
            {i > 0 && <button onClick={() => setI(i - 1)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Voltar</button>}
            <button onClick={() => (ultimo ? aoFechar() : setI(i + 1))} className="rounded-lg bg-[#0F4C5C] px-4 py-2 text-sm font-medium text-white">
              {ultimo ? 'Começar' : 'Próximo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
