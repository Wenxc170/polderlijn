import * as T from 'three'
import type { CameraRig } from './camera.ts'
import { steam } from '../world/heritage.ts'
import { Batch } from '../world/kit.ts'

// Render the museum engine in the window's reflection, in carriage space.
// Its own depth buffer keeps the wheels and windows on the right side.
// There is no extra physical train or exception to the signal interlocking.
export class Memory {
  scene=new T.Scene()
  target=new T.WebGLRenderTarget(860,480)
  camera=new T.PerspectiveCamera(61,1,.25,190)
  coach:T.Mesh
  constructor(){
    const b=new Batch()
    steam(b,0,0,0)
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,
      vertexShader:`
        attribute float lamp;
        attribute vec3 color;
        varying vec3 tint;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          vec3 n=normalMatrix*normal;
          float edge=pow(1.-abs(dot(normalize(p.xyz),n)),2.);
          float l=dot(color,vec3(.24,.62,.14));
          tint=vec3(.06,.21,.23)*(.46+2.*l+.72*abs(n.y)+edge);
          tint+=vec3(.35,.51,.52)*(edge*.19+.52*l);
          if(lamp>0.)tint=vec3(.95,.70,.31);
          if(lamp<0.)tint=vec3(1.,.94,.69);
        }
      `,
      fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`
    })
    this.coach=b.mesh(material,false,false)
    this.scene.add(this.coach)
  }
  draw(renderer:T.WebGLRenderer,rig:CameraRig,seconds:number){
    const seat=rig.mode==='seat',c=this.camera
    const z=seat?rig.side*12.6:-6.3
    const d=seat?21.7-1.28*seconds:74-2.34*seconds
    this.coach.position.set(d,-.19,z)
    c.fov=rig.camera.fov
    c.aspect=rig.camera.aspect
    c.updateProjectionMatrix()
    const a=rig.face+(seat?rig.side*1.14:0)
    const h=seat?(rig.upper&&rig.train.stock.deck?3.52:1.88):2.86
    c.position.set(0,h,0)
    c.lookAt(Math.cos(a),h+rig.tilt-(seat?.052:.025),Math.sin(a))
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene,c)
    return this.target.texture
  }
}
