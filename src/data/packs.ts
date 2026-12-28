export interface RegionBoundary {
  belgium: string
  luxembourg: string
  northern: string
  shared: string
  Maas: string
  Schelde: string
  Mosel: string
  Sûre: string
}

export interface RegionNetworkPack {
  stations: Record<string, (number | string)[]>
  aliases: Record<string, string[]>
  adjust: Record<string, number[]>
  services: unknown[][]
  links: Record<string, [boolean, number[][]]>
}

export interface RegionPack {
  id: string
  network: RegionNetworkPack
  boundary: RegionBoundary
}

type InlinePackLoader = (id: string) => Promise<RegionPack>

const registry: Record<string, () => Promise<RegionPack>> = {
  benelux: () => import('./beneluxPack.ts').then(m => m.default)
}

export async function loadRegionPack(id: string): Promise<RegionPack> {
  const inline = (globalThis as { __polderPack?: InlinePackLoader }).__polderPack
  if (inline) return inline(id)
  const loader = registry[id]
  if (!loader) throw new Error('Unknown region pack: ' + id)
  return loader()
}
