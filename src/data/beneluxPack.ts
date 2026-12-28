import network from './benelux.json' with {type:'json'}
import boundary from './south.json' with {type:'json'}
import type { RegionPack } from './packs.ts'

const pack: RegionPack = {
  id: 'benelux',
  network: network as unknown as RegionPack['network'],
  boundary
}

export default pack
