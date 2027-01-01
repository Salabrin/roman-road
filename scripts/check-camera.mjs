// Run node scripts/check-paving.mjs --camera to record inputs and check aim.
// After npm run build, replay with node scripts/check-paving.mjs --static --camera.
// Set WIDTH=1024 for the 4:3 version of both runs.
import assert from 'node:assert/strict'
import { tuning } from '../src/tuning.ts'

export function recordView() {
  // Watch the actual WebGL2 scene buffer, even when the road is offscreen.
  // Babylon packs viewProjection, view, projection, eye and inverseProjection.
  window.maxRoll=0
  const gl=WebGL2RenderingContext.prototype
  const upload=gl.bufferSubData
  gl.bufferSubData=function(target,offset,data){
    if(target===this.UNIFORM_BUFFER && offset===0 && data.length===68 &&
       data[31]===1 && data[43]===1 && data[47]===0){
      const m=data.subarray(16,32)
      const yaw=Math.atan2(m[2],m[10])
      const pitch=Math.asin(Math.max(-1,Math.min(1,-m[6])))
      const roll=Math.atan2(m[4],m[5])
      window.maxRoll=Math.max(window.maxRoll,Math.abs(roll))
      window.view={yaw,pitch,roll,x:data[48],y:data[49],z:data[50]}
    }
    return upload.apply(this,arguments)
  }
}

// These assertions also run against the production bundle, using the
// same mouse and keyboard tape. Euler angles alone missed the bug.
export async function checkView(page,name,yaw,pitch,previous,walk){
  const {view,maxRoll,locked}=await page.evaluate(()=>({
    view:window.view,maxRoll:window.maxRoll,locked:!!document.pointerLockElement
  }))
  assert.ok(locked && view,name+' requires pointer lock and a rendered scene matrix')
  const deg=n=>(n*180/Math.PI).toFixed(4)
  console.log(name,'heading',deg(view.yaw),'pitch',deg(view.pitch),'roll',deg(view.roll),'peak',deg(maxRoll))
  // The mouse sends integer pixels. Allow half a pixel of rounding.
  const tolerance=tuning.sensitivity/2+1e-5
  assert.ok(Math.abs(view.yaw-yaw)<tolerance,name+' heading')
  assert.ok(Math.abs(view.pitch-pitch)<tolerance,name+' pitch')
  assert.ok(Math.abs(view.roll)<1e-5 && maxRoll<1e-5,name+' tilted horizon')
  if(walk){
    const dx=view.x-previous.x,dz=view.z-previous.z
    assert.ok(Math.abs(dx-Math.sin(yaw)*walk)<0.01 && Math.abs(dz-Math.cos(yaw)*walk)<0.01,name+' walking direction')
  }
  return view
}
