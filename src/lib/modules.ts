export type ModuleMeta = {
  number: number
  /** Short name shown on the passport, e.g. "Supermarket Master". */
  title: string
  /** Theme shown on the home summary card, e.g. "At the Supermarket". */
  theme: string
}

const moduleMeta: Record<string, ModuleMeta> = {
  'module-3': {
    number: 3,
    title: 'Supermarket Master',
    theme: 'At the Supermarket',
  },
}

export function getModuleMeta(moduleId: string): ModuleMeta {
  return moduleMeta[moduleId] ?? { number: 0, title: moduleId, theme: moduleId }
}
