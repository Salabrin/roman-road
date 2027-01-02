import {tuning as t} from '../tuning.ts'

// The same timber dimensions drive contact, site testing and drawing.
// The two ties are mortised flush between the rails.
export const timbers=[-1,1].flatMap(sign=>[
  {x:0,z:sign*t.railSpacing/2,w:t.railLength,d:t.railWidth,h:t.blockHeight},
  {x:sign*t.railLength*.34,z:0,w:t.tieWidth,d:t.railSpacing-t.railWidth,h:t.blockHeight}
])
export const railEdge=(t.railSpacing+t.railWidth)/2
