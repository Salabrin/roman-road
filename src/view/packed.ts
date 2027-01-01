// Colour only. A seamless sheet of pressed-in inclusions and sparse
// branching shrinkage cracks, sampled with mipmaps along the trench.
export function packedMap(seed:number) {
  const size=1024, mask=size-1
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const values=new Uint8ClampedArray(size*size).fill(128)
  const at=(x:number,z:number)=>(z&mask)*size+(x&mask)
  for(let n=0;n<1900;n++) {
    const x=random()*size,z=random()*size,r=1.2+5.8*random()**3
    const angle=random()*Math.PI, c=Math.cos(angle), s=Math.sin(angle)
    const aspect=1+1.2*random(), tint=random()<0.62 ? -42-random()*38 : 24+random()*32
    for(let j=Math.floor(z-r);j<=z+r;j++) for(let i=Math.floor(x-r);i<=x+r;i++){
      const u=((i-x)*c+(j-z)*s)/r, v=((i-x)*s-(j-z)*c)*aspect/r
      const d=Math.hypot(u,v)+0.08*Math.sin(7*u-4*v)
      if(d<1) values[at(i,j)]=128+(d>0.81 ? -34 : tint-14*(i-x+j-z)/r)
    }
  }
  function fissure(x:number,z:number,angle:number,length:number,branch:boolean){
    for(let n=0;n<length;n++){
      if(n%5===0) angle+=random()-0.5
      if(branch && n===Math.floor(length*0.48)) fissure(x,z,angle+1.2,length*0.45,false)
      x+=Math.cos(angle)
      z+=Math.sin(angle)
      const weight=0.32+0.68*Math.sin(Math.PI*n/length)
      for(let i=Math.floor(x)-1;i<=x+1;i++) for(let j=Math.floor(z)-1;j<=z+1;j++){
        const d=Math.hypot(x-i,z-j)
        if(d<1.3) values[at(i,j)]=Math.min(values[at(i,j)],128-102*weight*(1-d/1.3))
      }
    }
  }
  for(let n=0;n<17;n++) fissure(random()*size,random()*size,6.28*random(),48+random()*94,true)
  return {size, pixels:new Uint8Array(values.buffer)}
}
