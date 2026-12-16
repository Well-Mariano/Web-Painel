// Junta todos os arquivos src/data/indicadores_*.json; o que não existir simplesmente não aparece no painel
type Nivel = 'municipio' | 'uf' | 'rgi' | 'ne'
type Arquivo = { info: Record<string, { fonte: string; ano: number | null }>; valores: Record<Nivel, Record<string, Record<string, any>>> }

const arquivos = import.meta.glob('./data/indicadores_*.json', { eager: true, import: 'default' }) as Record<string, Arquivo>

export const info: Arquivo['info'] = {}
const valores: Record<string, Record<string, Record<string, any>>> = {}
for (const a of Object.values(arquivos)) {
  Object.assign(info, a.info)
  for (const [nivel, porCodigo] of Object.entries(a.valores))
    for (const [cod, v] of Object.entries(porCodigo)) {
      valores[nivel] ??= {}
      valores[nivel][cod] = { ...valores[nivel][cod], ...v }
    }
}
export const obter = (nivel: Nivel, codigo: string): Record<string, any> => valores[nivel]?.[codigo] ?? {}
export const ano = (k: string) => info[k]?.ano ?? 's/d'
export const tem = (k: string) => k in info
