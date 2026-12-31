// Bake a repeating patch of broken soil in memory. Rounded, irregular
// clods overlap at three scales. Store slopes and local sun occlusion
// so grazing faces and hollows remain visible without a second light pass.
export function clodMap(seed:number) {
  const size=512, pitch=3.2/size
  const field=new Float32Array(size*size)
  const index=(x:number,z:number)=>(z&511)*size+(x&511)
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(const [count,radius] of [[230,0.145],[890,0.073],[2900,0.033]]) {
    const layer=new Float32Array(field.length)
    for(let n=0;n<count;n++){
      const x=random()*size,z=random()*size,r=radius*(0.5+0.5*random())/pitch
      const a=random()*Math.PI, c=Math.cos(a),s=Math.sin(a)
      const aspect=1+0.7*random(), rise=r*pitch*(0.29+0.35*random())
      for(let j=Math.floor(z-r);j<=z+r;j++) for(let i=Math.floor(x-r);i<=x+r;i++){
        const u=((i-x)*c+(j-z)*s)/r,v=(-(i-x)*s+(j-z)*c)*aspect/r
        const d=u*u+v*v
        if(d>=1) continue
        const edge=1-d*(1.12+0.13*Math.sin(6*u+3*v)+0.12*Math.cos(8*v-5*u))
        if(edge<=0) continue
        const k=index(i,j)
        layer[k]=Math.max(layer[k],rise*edge**0.84)
      }
    }
    for(let i=0;i<layer.length;i++) field[i]+=layer[i]
  }
  const pixels=new Uint8ClampedArray(field.length*4)
  for(let z=0;z<size;z++) for(let x=0;x<size;x++){
    const i=index(x,z),h=field[i]
    let shade=0
    for(let k=1;k<=14;k++){
      const obstruction=field[index(x-k,z-Math.round(k*0.7))]-h
      shade=Math.max(shade,obstruction/(k*pitch)-0.6)
    }
    pixels[i*4]=128+36*(field[index(x+1,z)]-field[index(x-1,z)])/pitch
    pixels[i*4+1]=128+36*(field[index(x,z+1)]-field[index(x,z-1)])/pitch
    pixels[i*4+2]=255*Math.min(1,shade*0.67)
    pixels[i*4+3]=255*Math.min(1,h/0.08)
  }
  return {pixels:new Uint8Array(pixels.buffer),size}
}
