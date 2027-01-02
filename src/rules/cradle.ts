import {tuning as t} from '../tuning.ts'

// The same timber dimensions drive contact, site testing and drawing.
// Heights are measured from the underside of the sleepers.
export const railEdge=(t.railSpacing+t.railWidth)/2
const rail={base:t.sleeperSize,h:t.blockHeight-t.sleeperSize}
export const timbers=[-1,1].flatMap(sign=>[
  {x:0,z:sign*t.railSpacing/2,w:t.railLength,d:t.railWidth,...rail},
  {x:sign*t.railLength*.34,z:0,w:t.tieWidth,d:t.railSpacing-t.railWidth,...rail},
  // Flush on the drop side so the sleeper cannot catch an offcut.
  {x:sign*t.sleeperOffset,z:railEdge-t.sleeperLength/2,w:t.sleeperSize,d:t.sleeperLength,h:t.sleeperSize,base:0}
])
