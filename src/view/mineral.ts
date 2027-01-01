import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Constants } from '@babylonjs/core/Engines/constants'
import type { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { shape } from './shapes.ts'

// Project each face along its strongest axis. The grain stays fixed to
// the block when turned in the hands or rolling down the bank.
let mineral:StandardMaterial
export function stoneMesh(material:StandardMaterial,...parts:VertexData[]){
  if(!mineral){
    const scene=material.getScene()
    mineral=new StandardMaterial('mineral',scene)
    mineral.specularColor=material.specularColor
    const n=512,pixels=new Uint8Array(n*n*4)
    let seed=2719
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const field=Float32Array.from({length:n*n},()=>rand()-0.5)
    for(let z=0;z<n;z++) for(let x=0;x<n;x++){
      const k=z*n+x
      function noise(step:number){
        const a=Math.floor(x/step),b=Math.floor(z/step)
        const at=(u:number,v:number)=>field[(v%(n/step))*n+u%(n/step)]
        const u=x/step-a,v=z/step-b
        return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v
      }
      const vein=Math.sin((x+z*2)*Math.PI/64+noise(32)*2+noise(8)*0.4)
      const grain=201+noise(64)*43+noise(8)*45+field[k]*74+(vein>0.96?14:0)
      pixels.fill(Math.max(0,Math.min(255,grain)),k*4,k*4+3)
      pixels[k*4+3]=255
    }
    for(let k=0;k<2150;k++){
      const x=rand()*n|0,z=rand()*n|0,length=k<50?10+rand()*22:1+rand()*3
      const tone=rand()<0.45?255:65+rand()*59
      for(let j=0;j<length;j++){
        const i=4*(((z+Math.floor(j*0.41))%n)*n+(x+j)%n)
        pixels.fill(tone,i,i+3)
        if(j<2 || length>6) pixels.fill(length>6?249:tone,i+4*n,i+4*n+3)
      }
    }
    const texture=RawTexture.CreateRGBATexture(pixels,n,n,scene,true,false,Constants.TEXTURE_TRILINEAR_SAMPLINGMODE)
    texture.wrapU=texture.wrapV=Constants.TEXTURE_WRAP_ADDRESSMODE
    texture.level=1.18
    mineral.diffuseTexture=texture
  }
  for(const data of parts){
    const p=data.positions!,norm=data.normals!,uv=[]
    for(let i=0;i<p.length;i+=3){
      const x=Math.abs(norm[i]),y=Math.abs(norm[i+1]),z=Math.abs(norm[i+2])
      uv.push((x>y&&x>z?p[i+2]:p[i])*1.18,(y>=x&&y>=z?p[i+2]:p[i+1])*1.18)
    }
    data.uvs=uv
  }
  return shape(mineral,...parts)
}
