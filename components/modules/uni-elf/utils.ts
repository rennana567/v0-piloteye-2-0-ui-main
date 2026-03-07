export function parseLineList(raw: string): string[] {
  return raw
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function parseJsonObject<T>(raw: string, fallback: T): T {
  if (!raw.trim()) return fallback
  return JSON.parse(raw) as T
}

export interface MoleculeDraft {
  name: string
  smiles: string
  charge?: number
  multiplicity?: number
}

export function parseMoleculeTable(raw: string, includeCharge = false): MoleculeDraft[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const parts = line.split(',').map((item) => item.trim())
      if (includeCharge) {
        return {
          name: parts[0] || `Molecule-${index + 1}`,
          smiles: parts[1] || '',
          charge: Number(parts[2] || 0),
          multiplicity: Number(parts[3] || 1),
        }
      }
      return {
        name: parts[0] || `Molecule-${index + 1}`,
        smiles: parts[1] || '',
      }
    })
}
