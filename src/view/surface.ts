import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Constants } from '@babylonjs/core/Engines/constants'
import { Vector2 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { packedMap } from './packed.ts'
import { clodMap } from './clods.ts'
import { cells, patch, rows, step, stride } from '../rules/bed.ts'
import type { Road } from '../rules/road.ts'
import { distance } from '../rules/polygon.ts'
import { sandAt } from '../rules/joints.ts'
import { pavedAt } from '../rules/paving.ts'
import { columns, extent, apronRows, soilRows, ground, soilIndex } from '../rules/soil.ts'
import { tuning as t } from '../tuning.ts'

// A uniform cubic B-spline across cache boundaries. Use the same basis
// for contact marks, the finer silhouette and the per-pixel derivatives.
function weights(x: number) {
  return [(1-x)**3/6, (4-6*x*x+3*x**3)/6, (1+3*x+3*x*x-3*x**3)/6, x**3/6]
}
const bound = (x: number, last: number) => Math.max(0,Math.min(last,x))
// Amplify loose relief in the drawn mesh only. Contact marks, picking
// and the shader use the same samples. Keep the structural floor intact.
function bedHeight(road:Road,i:number) {
  const b=road.bed
  if(b.depth[i]<t.firmDepth || b.firmness[i]===1) return b.heights[i]
  if(b.skimmed[i] && !b.clods[i]) return b.heights[i]
  return b.heights[i]+1.55*b.relief[i]-0.031
}
function height(road: Road, col: number, row: number, wx: number[], wz: number[]) {
  let h = 0
  for (let j=0;j<4;j++) {
    const base = bound(row+j-1,soilRows)*stride
    for (let k=0;k<4;k++) h += bedHeight(road,base+bound(col+k-1,stride-1)) * wx[k] * wz[j]
  }
  return h
}

export function surfaceHeight(road: Road, x: number, z: number) {
  if (Math.abs(x)>extent || z< -t.apron || z>t.length+t.apron) return 0
  const i=soilIndex({x,z})
  if (road.soil.depth[i]) return road.soil.base[i]+road.soil.depth[i]
  if (pavedAt(road,{x,z}) || sandAt(road,{x,z})) return -t.firmDepth+t.bedRise
  const u = (x+extent)/step, v = z/step+apronRows
  const a = Math.floor(u), b = Math.floor(v)
  return height(road,a,b,weights(u-a),weights(v-b))
}

const vertexSource = `
  precision highp float;
  attribute vec3 position;
  uniform mat4 worldViewProjection;
  varying vec2 ground;
  void main() {
    ground = position.xz;
    gl_Position = worldViewProjection * vec4(position,1.);
  }`

const fragmentSource = `
  precision highp float;
  varying vec2 ground;
  uniform highp sampler2D soil;
  uniform sampler2D grain;
  uniform sampler2D clods;
  uniform sampler2D packedEarth;
  uniform vec2 size;
  uniform float pitch;
  uniform float rowOffset;
  uniform float colOffset;
  uniform float floorDepth;

  vec4 basis(float x) {
    float q=x*x, c=q*x;
    return vec4(1.-3.*x+3.*q-c,4.-6.*q+3.*c,1.+3.*x+3.*q-3.*c,c)/6.;
  }
  vec4 slope(float x) {
    float q=x*x;
    return vec4(-1.+2.*x-q, -4.*x+3.*q, 1.+2.*x-3.*q, q)*.5;
  }

  vec3 noiseAt(vec3 p, vec3 blend, float scale) {
    return texture2D(grain,p.yz*scale).rgb*blend.x
         + texture2D(grain,p.xz*scale).rgb*blend.y
         + texture2D(grain,p.xy*scale).rgb*blend.z - .5;
  }
  void main() {
    vec2 uv = ground/pitch + vec2((size.x-1.)*.5+colOffset,rowOffset);
    vec3 grass=vec3(.49,.65,.32)+texture2D(grain,ground*.04).r*.062+texture2D(grain,ground*.72).r*.03;
    if(floorDepth<0.){gl_FragColor=vec4(grass,1.);return;}
    vec2 origin = floor(uv)-.5;
    vec2 f = fract(uv);
    vec4 wx=basis(f.x), wz=basis(f.y), dx=slope(f.x), dz=slope(f.y);
    vec4 field=vec4(0.);
    vec2 grad=vec2(0.);
    for(int j=0;j<4;j++) {
      for(int i=0;i<4;i++) {
        vec4 s=texture2D(soil,(origin+vec2(float(i),float(j)))/size);
        field+=s*wx[i]*wz[j];
        grad+=s.r*vec2(dx[i]*wz[j],wx[i]*dz[j]);
      }
    }
    grad/=pitch;
    vec3 normal=normalize(vec3(-grad.x,1.,-grad.y));
    float steep = smoothstep(.30,.88,length(grad));
    float compact = min(1.,field.b);
    float shade = smoothstep(1.02,1.95,field.b);
    float h = field.r;
    // Noise follows the vertical cut too. Mip filtering keeps distant
    // grains from sparkling as the player walks.
    vec3 p=vec3(ground.x,h,ground.y);
    vec3 blend=normal*normal;
    vec3 crumbs=noiseAt(p,blend,.34);
    vec3 grit=noiseAt(p,blend,1.31);
    vec3 broad=noiseAt(p,blend,.047);
    float layer=clamp((.032*(1.-compact)-h)/floorDepth+.04*broad.x+.023*crumbs.y,0.,1.);
    bool thrown=field.a<0.;
    if(thrown) layer=0.18;
    float rock=smoothstep(.37,.65,field.g+.17*crumbs.x+.23*broad.z);
    float pale=max(rock,steep*smoothstep(.84,1.,layer)*.65);
    vec3 earth=mix(vec3(.405,.218,.132),vec3(.77,.48,.264),layer);
    if(thrown) earth+=.115*broad.z+.055*crumbs.y;
    else earth+=steep*(.048*sin(41.*h+1.7*broad.y)+.045*smoothstep(.57,.61,layer));
    vec3 base=mix(earth,vec3(.975,.845,.625),pale);
    float firm=smoothstep(.82,.96,compact)*smoothstep(.44,.75,field.g);
    float rough=thrown ? (1.-compact)*(1.+field.g*.7) : smoothstep(.46,.73,field.g)*(1.-firm);
    if(!thrown && field.g>1.) rough*=1.-.66*smoothstep(1.,1.95,field.g);
    if(!thrown && field.g<0.) rough+=.72*smoothstep(1.,1.9,-field.g);
    vec4 lumps=texture2D(clods,ground/3.2);
    vec2 slopes=(lumps.rg-vec2(.502))*3.54;
    normal=normalize(vec3(-grad.x-rough*slopes.x,1.,-grad.y-rough*slopes.y));
    if(!thrown && field.g<0.) base=mix(base,vec3(.39,.207,.118),min(1.,-field.g*1.6));
    base*=1.-.085*firm;
    float sand=.16*crumbs.x+.085*grit.x+.09*broad.y-.12*smoothstep(.23,.46,crumbs.y);
    float mineral=.14*grit.y+.07*broad.x-.22*smoothstep(.24,.47,grit.z);
    // Fine sand, broad patches of moisture and mineral flecks stay
    // flush. The faint light/dark pair follows actual print edges.
    float chips=texture2D(packedEarth,ground/3.1).r-.502;
    float damp=texture2D(grain,ground*.012).x-.5;
    float packedLight=.17*grit.y+.13*crumbs.z+.105*broad.x+.13*damp+chips;
    float textureLight=mix(mix(sand,mineral,pale),packedLight,firm);
    float diffuse=dot(normal,normalize(vec3(-.62,.78,-.43)));
    float light=.56+.55*diffuse;
    // A raised lip on the sunward side shades the trench floor.
    vec2 sun=origin-vec2(3.,2.);
    float wall=mix(
      mix(texture2D(soil,sun/size).r,texture2D(soil,(sun+vec2(1.,0.))/size).r,f.x),
      mix(texture2D(soil,(sun+vec2(0.,1.))/size).r,texture2D(soil,(sun+1.)/size).r,f.x),f.y)-h;
    light*=1.-.28*smoothstep(.14,.35,wall);
    light*=mix(1.,.92+.17*lumps.a-.36*lumps.b,rough);
    float rim=1.-smoothstep(.032,.055,field.a);
    float crease=1.-smoothstep(.009,.029,abs(field.a-.066));
    light+=firm*(.108*rim-.078*crease);
    if(!thrown && field.g<0.) light+=compact*(-.135+.14*rim-.12*crease);
    vec3 colour=base*(light+textureLight)*(1.-.49*shade);
    gl_FragColor=vec4(mix(colour,grass,smoothstep(.16,.246,field.a)),1.);
  }`

// Use the same spline and procedural grain for a sparse second surface.
// Empty samples tuck underneath the exposed bed, paving or grass.
function deposits(scene:Scene,road:Road,grain:RawTexture,clods:RawTexture,pressed:RawTexture) {
  const layer=road.soil
  const data=new Float32Array(layer.depth.length*4)
  const half=weights(0.5)
  const wide=2*columns-1
  const strips=Array.from(layer.revisions,(_,id)=>{
    // Upload only the dirty strip plus a two-sample spline border.
    const offset=id*rows
    const pixels=new Float32Array(columns*(rows+5)*4)
    const image=RawTexture.CreateRGBATexture(pixels,columns,rows+5,scene,false,false,
      Constants.TEXTURE_NEAREST_SAMPLINGMODE,Constants.TEXTURETYPE_FLOAT)
    image.wrapU=image.wrapV=Constants.TEXTURE_CLAMP_ADDRESSMODE
    const mat=new ShaderMaterial('deposits',scene,{vertexSource,fragmentSource},{
      attributes:['position'], uniforms:['worldViewProjection','size','pitch','floorDepth','rowOffset'], samplers:['soil','grain','clods','packedEarth']
    })
    mat.setTexture('packedEarth',pressed).setTexture('clods',clods).setTexture('soil',image).setTexture('grain',grain).setVector2('size',new Vector2(columns,rows+5))
      .setFloat('rowOffset',apronRows-offset+2).setFloat('pitch',step).setFloat('floorDepth',t.firmDepth)
    const mesh=new Mesh('spoil',scene)
    mesh.metadata={kind:'ground',index:id}
    mesh.material=mat
    mesh.setEnabled(false)
    const xyz=new Float32Array(wide*(rows*2+1)*3)
    const line=new Float32Array(columns)
    let version=0,bedVersion=0
    return () => {
      if (!layer.revisions[id] || (version===layer.revisions[id] && bedVersion===(road.bed.revisions[id]??0))) return false
      const faces:number[]=[]
      for(let row=Math.max(0,offset-2);row<=Math.min(soilRows,offset+rows+2);row++) {
        for(let c=0;c<columns;c++) {
          const i=row*columns+c, depth=layer.depth[i]
          const x=c*step-extent
          data[i*4]=depth ? layer.base[i]+depth+0.009 :
            ground(road,{x,z:(row-apronRows)*step})-0.018
          data[i*4+1]=layer.churn[i]
          data[i*4+2]=layer.packed[i]
          data[i*4+3]=-1
        }
      }
      for(let r=0;r<=rows*2;r++){
        const row=offset+Math.floor(r/2)
        const wz=r%2 ? half : basis[0]
        line.fill(0)
        for(let k=0;k<4;k++){
          const start=bound(row+k-1,soilRows)*columns
          for(let c=0;c<columns;c++)line[c]+=wz[k]*data[(start+c)*4]
        }
        for(let c=0;c<wide;c++){
          const j=r*wide+c, a=Math.floor(c/2), w=c%2?half:basis[0]
          if(!version){
            xyz[3*j]=c*step/2-extent
            xyz[3*j+2]=(offset-apronRows+r/2)*step
          }
          xyz[3*j+1]=w[0]*line[Math.max(0,a-1)]+w[1]*line[a]+
            w[2]*line[Math.min(columns-1,a+1)]+w[3]*line[Math.min(columns-1,a+2)]
          if(c===wide-1 || r===rows*2) continue
          const i=row*columns+a
          if(layer.depth[i] || layer.depth[i+1] || layer.depth[i+columns] || layer.depth[i+columns+1])
            faces.push(j,j+1,j+wide,j+1,j+wide+1,j+wide)
        }
      }
      const lineSize=columns*4
      const start=Math.max(0,offset-2)
      pixels.set(data.subarray(start*lineSize,(offset+rows+3)*lineSize),(start-offset+2)*lineSize)
      image.update(pixels)
      if(!version) mesh.setVerticesData('position',xyz,true)
      else mesh.updateVerticesData('position',xyz,true)
      mesh.setEnabled(faces.length>0)
      if(faces.length) mesh.setIndices(faces)
      version=layer.revisions[id]
      bedVersion=(road.bed.revisions[id]??0)
      return true
    }
  })
  return ()=>{
    for(const refresh of strips) refresh()
  }
}

const subdivisions = 3
const basis = Array.from({length:subdivisions},(_,i)=>weights(i/subdivisions))
const width = t.across*subdivisions+1
const indices: number[] = []
for (let r=0;r<rows*subdivisions;r++) for (let c=0;c<width-1;c++) {
  const i = r*width+c
  indices.push(i,i+1,i+width,i+1,i+width+1,i+width)
}

export function surface(scene: Scene, road: Road) {
  let seed = road.seed
  const texels = Uint8Array.from({length:256*256*4},()=>{
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return seed >>> 24
  })
  const grain = RawTexture.CreateRGBATexture(texels,256,256,scene,true,false,Constants.TEXTURE_TRILINEAR_SAMPLINGMODE)
  grain.wrapU = grain.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE
  const relief=clodMap(seed)
  const clods=RawTexture.CreateRGBATexture(relief.pixels,relief.size,relief.size,scene,true,false,Constants.TEXTURE_TRILINEAR_SAMPLINGMODE)
  clods.wrapU=clods.wrapV=Constants.TEXTURE_WRAP_ADDRESSMODE
  const inclusions=packedMap(road.seed)
  const pressed=RawTexture.CreateRTexture(inclusions.pixels,inclusions.size,inclusions.size,scene,true,false,Constants.TEXTURE_TRILINEAR_SAMPLINGMODE,Constants.TEXTURETYPE_UNSIGNED_BYTE)
  pressed.wrapU=pressed.wrapV=Constants.TEXTURE_WRAP_ADDRESSMODE
  const overlay=deposits(scene,road,grain,clods,pressed)
  const {bed} = road
  const columnsPerChunk=t.across
  const cw=columnsPerChunk+7,ch=rows+7
  function shader(x:number,z:number,soil:RawTexture){
    const mat=new ShaderMaterial('soil',scene,{vertexSource,fragmentSource},{
      attributes:['position'], uniforms:['worldViewProjection','size','pitch','floorDepth','rowOffset','colOffset'],
      samplers:['soil','grain','clods','packedEarth'],
    })
    return mat.setTexture('packedEarth',pressed).setTexture('clods',clods).setTexture('grain',grain).setTexture('soil',soil)
      .setVector2('size',new Vector2(cw,ch)).setFloat('rowOffset',apronRows-z+3).setFloat('colOffset',(stride-cw)/2-x+3)
      .setFloat('pitch',step).setFloat('floorDepth',t.firmDepth)
  }
  // One grass draw. Replace only worked rectangles with the full spline,
  // sharing three samples on every side for slopes and contact shading.
  const grass=new Mesh('grass',scene)
  grass.metadata={kind:'ground',index:0}
  grass.material=shader(0,0,grain).setFloat('floorDepth',-1)
  const positions:number[]=[], ids:number[]=[]
  const chunks=new Map<number,()=>void>()
  function grassIndices(){
    const faces:number[]=[]
    ids.forEach((id,k)=>{
      const i=k*4
      if(!chunks.has(id)) faces.push(i,i+1,i+2,i+1,i+3,i+2)
    })
    grass.setIndices(faces)
  }
  for(let z=0;z<soilRows;z+=rows) for(let x=0;x<stride-1;x+=columnsPerChunk){
    ids.push(ids.length)
    for(const b of [z,z+rows]) for(const a of [x,x+columnsPerChunk]) positions.push(a*step-extent,0,(b-apronRows)*step)
  }
  grass.setVerticesData('position',positions)
  grassIndices()
  function create(id:number){
    const perRow=(stride-1)/columnsPerChunk,x=id%perRow*columnsPerChunk,z=Math.floor(id/perRow)*rows
    const mesh=new Mesh('bed',scene)
    mesh.metadata={kind:'ground',index:id}
    const data=new Float32Array(cw*ch*4)
    const texture=RawTexture.CreateRGBATexture(data,cw,ch,scene,false,false,
      Constants.TEXTURE_NEAREST_SAMPLINGMODE,Constants.TEXTURETYPE_FLOAT)
    texture.wrapU=texture.wrapV=Constants.TEXTURE_CLAMP_ADDRESSMODE
    mesh.material=shader(x,z,texture)
    const xyz=new Float32Array(width*(rows*subdivisions+1)*3)
    const scan=new Float32Array(cw)
    let fresh=true
    return ()=>{
      let moved=fresh
      for(let r=0;r<ch;r++)for(let c=0;c<cw;c++){
        const i=bound(z+r-3,soilRows)*stride+bound(x+c-3,stride-1),j=4*(r*cw+c)
        const y=Math.fround(bedHeight(road,i))
        if(y!==data[j])moved=true
        data[j]=y
        data[j+1]=bed.depth[i]>=t.firmDepth?(bed.skimmed[i]&&!bed.clods[i]?2:1):bed.packed[i]?-1:bed.clods[i]?-2:0
        data[j+2]=bed.firmness[i]*(1+shade[i])
        data[j+3]=!bed.heights[i]&&!bed.depth[i]&&!bed.firmness[i]?0.25:bed.impression[i]
      }
      texture.update(data)
      if(!moved)return
      for(let r=0;r<=rows*subdivisions;r++){
        const wz=basis[r%subdivisions]
        scan.fill(0)
        for(let k=0;k<4;k++){
          const start=(Math.floor(r/subdivisions)+2+k)*cw
          for(let c=0;c<cw;c++) scan[c]+=wz[k]*data[4*(start+c)]
        }
        for(let c=0;c<width;c++){
          const i=3*(r*width+c),a=Math.floor(c/subdivisions)+2,wx=basis[c%subdivisions]
          if(fresh){
            xyz[i]=(x+c/subdivisions)*step-extent
            xyz[i+2]=(z-apronRows+r/subdivisions)*step
          }
          xyz[i+1]=wx[0]*scan[a]+wx[1]*scan[a+1]+wx[2]*scan[a+2]+wx[3]*scan[a+3]
        }
      }
      if(fresh){
        mesh.setVerticesData('position',xyz,true)
        mesh.setIndices(indices)
        mesh.subdivide(12)
        fresh=false
      }else mesh.updateVerticesData('position',xyz,true)
    }
  }
  const shade=new Float32Array(cells.length)
  const versions=bed.chunks.slice().fill(0)
  // Contact shade is local. Keep the contribution of each neighbour so
  // lifting one stone exposes the next darkest edge without a site pass.
  const shadows=new Map<Road['paving'][number],number[]>()
  const contributors=new Map<number,Map<number,number>>()
  function repaint(i:number){
    shade[i]=Math.max(0,...contributors.get(i)!.values())
    const row=Math.floor(i/stride),col=i%stride,perRow=(stride-1)/columnsPerChunk
    for(let z=Math.floor((row-3)/rows);z<=Math.floor((row+3)/rows);z++)
      for(let x=Math.floor((col-3)/columnsPerChunk);x<=Math.floor((col+3)/columnsPerChunk);x++)
        versions[z*perRow+x]=-1
  }
  let revision=0
  return ()=>{
    if(revision!==road.joints.revision){
      revision=road.joints.revision
      const current=new Set(road.paving)
      for(const [slab,indices] of shadows)if(!current.has(slab)){
        for(const i of indices){
          const map=contributors.get(i)!
          map.delete(slab.id)
          repaint(i)
          if(!map.size)contributors.delete(i)
        }
        shadows.delete(slab)
      }
      for(const slab of current)if(!shadows.has(slab)){
        const indices:number[]=[]
        shadows.set(slab,indices)
        patch(slab,t.slabMax,t.slabMax,(i,p)=>{
          const value=1-distance(slab.vertices,p)/.22
          if(value<=0)return
          indices.push(i)
          if(!contributors.has(i))contributors.set(i,new Map())
          contributors.get(i)!.set(slab.id,value)
          repaint(i)
        })
      }
    }
    const size=chunks.size
    for(const id of ids){
      if(versions[id]===bed.chunks[id]) continue
      versions[id]=bed.chunks[id]
      if(!chunks.has(id)) chunks.set(id,create(id))
      chunks.get(id)!()
    }
    if(size!==chunks.size) grassIndices()
    overlay()
  }
}
