import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {along,type Stem,type Tip} from '../rules/limbs.ts'
import {tuning as t} from '../tuning.ts'

// One mesh per plant or fallen piece. A leaf is a folded blade, with
// the same position, colour and midrib on both sides of a cut.
const bark=['#895530','#65513a','#91694a']
const blades=['#8f9842','#798a37','#bab351','#d4b867']
const rose=['#768540','#93a253','#526829','#a7ad64']
const lentisk=['#263e21','#465e22','#375124','#617334']
export type Section={stem:Stem,start:number,end:number,leaves:number,stop:number}
export function foliage(size:number,wood:Stem[],origin:Tip={x:0,y:0,z:0},
  sections?:Section[],notches?:Map<Stem,number>):VertexData{
  const grass=size===t.plants[0].size,tree=size===t.plants[2].size
  const palette=tree?lentisk:rose
  const positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[]
  const local=(p:Tip)=>new Vector3(p.x-origin.x,p.y-origin.y,p.z-origin.z)
  function vertex(p:Vector3,c:Color3,k=1){
    colors.push(k*c.r,k*c.g,k*c.b,1)
    positions.push(p.x,p.y,p.z)
  }
  function leaf(a:Vector3,b:Vector3,width:number,angle:number,c:Color3){
    const middle=Vector3.Lerp(a,b,.49)
    const across=Vector3.Cross(b.subtract(a),new Vector3(Math.cos(angle),.34,Math.sin(angle))).normalize().scale(width)
    const i=positions.length/3
    vertex(a,c,.74);vertex(middle.add(across),c,.89);vertex(b,c,1.18)
    vertex(middle.subtract(across),c,1.04);vertex(middle.add(new Vector3(0,width*.43,0)),c)
    for(let j=0;j<4;j++)indices.push(i+j,i+4,i+(j+1)%4)
  }
  // Use a separate rim of fresh wood so cap normals and colour do
  // not blend into the bark. Both ends can be cut on a short piece.
  function cutFace(p:Vector3,toward:Vector3,r:number,tip=false){
    const axis=toward.subtract(p).normalize()
    const u=Vector3.Cross(axis,Vector3.Right()).normalize(),v=Vector3.Cross(axis,u)
    const i=positions.length/3,fresh=Color3.FromHexString('#ffe3a3')
    for(let j=0;j<5;j++){
      const k=j*Math.PI*2/5
      const edge=p.add(u.scale(Math.cos(k)*r*(tip?-1:1))).add(v.scale(Math.sin(k)*r))
      vertex(edge.subtract(axis.scale(.001)),fresh,1.22)
      vertex(edge.add(axis.scale(Math.min(.014,r*.45))),fresh,.97)
      const lo=i+j*2,hi=i+((j+1)%5)*2
      indices.push(lo,lo+1,hi,hi,lo+1,hi+1)
    }
    for(let j=1;j<4;j++)indices.push(i,i+2*j,i+2*j+2)
  }
  function twig(a:Vector3,b:Vector3,r:number,c:Color3,top=.72){
    const axis=b.subtract(a).normalize()
    const u=Vector3.Cross(axis,Vector3.Right()).normalize(),v=Vector3.Cross(axis,u)
    const i=positions.length/3
    for(let j=0;j<5;j++){
      const k=j*Math.PI*2/5
      const d=u.scale(Math.cos(k)*r).add(v.scale(Math.sin(k)*r))
      vertex(a.add(d),c,.82);vertex(b.add(d.scale(top)),c,1.1)
      const lo=i+j*2,hi=i+((j+1)%5)*2
      indices.push(lo,lo+1,hi,hi,lo+1,hi+1)
    }
    for(let j=1;j<4;j++)indices.push(i+1,i+3+2*j,i+1+2*j)
  }
  for(const s of wood){
    const a=local(s.a),b=local(s.b),seed=s.seed*101
    const source=s.original??s,tipIntact=s.b.y===source.b.y
    const section={stem:s,start:positions.length,end:0,leaves:0,stop:0}
    sections?.push(section)
    if(s.a.y!==source.a.y)cutFace(a,b,s.radius*1.025)
    if(!tipIntact)cutFace(b,a,s.radius*.75,true)
    if(grass){
      const c=Color3.FromHexString(blades[Math.floor(seed)%4])
      twig(a,b,s.radius,c)
      if(tipIntact&&s.b.y>.63&&seed%1<.37)twig(b,b.add(new Vector3(.02,.084,0)),.014,Color3.FromHexString('#d9ba70'))
      section.end=positions.length
      continue
    }
    const nick=notches?.get(s),color=Color3.FromHexString(bark[Math.floor(seed)%3])
    if(nick===undefined)twig(a,b,s.radius,color)
    else{
      // Expose two faces of pale wood in a bite through the bark.
      const h=Math.min(.039,(nick-s.a.y)*.85,(s.b.y-nick)*.85)
      const lo=local(along(s,nick-h)),mid=local(along(s,nick)),hi=local(along(s,nick+h))
      twig(a,lo,s.radius,color,.94)
      twig(lo,mid,s.radius,Color3.FromHexString('#ffcc80'),.56)
      twig(mid,hi,s.radius*.56,Color3.FromHexString('#b77742'),1.65)
      twig(hi,b,s.radius*.92,color,.78)
    }
    section.end=positions.length
    // Place leaves on the original branch, then clip by attachment
    // height. A high sweep must not rearrange either half's foliage.
    if(source.a.y===0 && tree)continue
    const first=local(source.a),last=local(source.b)
    const size=source.leaf||(tree?.128:.059)
    const count=source.leaf?(tree?27:13):(tree?21:10)
    section.leaves=positions.length
    for(let j=0;j<count;j++){
      const f=(j+1)/count,angle=seed+j*2.4
      const dir=new Vector3(Math.sin(angle),.35+.58*Math.sin(j*7+seed),Math.cos(angle))
      const u=source.leaf?.24+f*.76:.48+f*.52
      const h=source.a.y+(source.b.y-source.a.y)*u
      if(h<s.a.y||h>s.b.y||(!tipIntact&&h===s.b.y))continue
      const p=Vector3.Lerp(first,last,u),tip=p.add(dir.scale(size*(.76+.24*Math.cos(angle*7))))
      leaf(p,tip,size*.33,angle+1.2,Color3.FromHexString(palette[(Math.floor(seed)+j)%4]))
    }
    section.end=section.stop=positions.length
    if(tipIntact&&source.leaf&&!tree&&seed%1<.24){
      for(let k=0;k<5;k++){
        const u=k*2*Math.PI/5
        leaf(b,b.add(new Vector3(.046*Math.cos(u),.023,.046*Math.sin(u))),.022,u,Color3.FromHexString('#fae9da'))
      }
      twig(b,b.add(new Vector3(0,.022,0)),.014,Color3.FromHexString('#ffb630'))
    }
    section.end=positions.length
  }
  VertexData.ComputeNormals(positions,indices,normals)
  // Duplicate the reverse faces with opposite normals for slender blades.
  const n=positions.length/3,m=indices.length
  for(let i=0;i<n*3;i++){positions.push(positions[i]);normals.push(-normals[i])}
  for(let i=0;i<n*4;i++)colors.push(colors[i])
  for(let i=0;i<m;i+=3)indices.push(n+indices[i+2],n+indices[i+1],n+indices[i])
  return Object.assign(new VertexData(),{positions,indices,normals,colors,uvs:new Float32Array(positions.length/3*2)})
}
