import * as T from 'three'
import type { CameraRig } from './camera.ts'
import type { Weather } from '../core/weather.ts'
import { smooth } from '../core/math.ts'
import { Memory } from './memory.ts'

// One depth-aware pass handles contact shadows, optical softness, window
// weather and a small highlight halo. The whole scene remains geometry.
export class LensPass {
  scene=new T.Scene()
  camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  target=new T.WebGLRenderTarget(1,1,{samples:2})
  pass:T.ShaderMaterial
  memory?:Memory
  constructor(){
    const target=this.target
    target.texture.colorSpace=T.SRGBColorSpace
    target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
    this.pass=new T.ShaderMaterial({
      depthTest:false,depthWrite:false,
      uniforms:{
        photo:{value:target.texture},depth:{value:target.depthTexture},size:{value:new T.Vector2()},
        mirror:{value:null},presence:{value:0},
        clip:{value:new T.Vector2()},focus:{value:100},dof:{value:1},ao:{value:1},life:{value:0},
        rain:{value:0},snow:{value:0},wind:{value:0},night:{value:0},odd:{value:0},inside:{value:0},tunnel:{value:0}
      },
      vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
      uniform sampler2D photo,depth,mirror;
      uniform float presence;
      uniform vec2 size,clip;
      uniform float focus,dof,ao,life,rain,snow,wind,night,odd,inside,tunnel;
      varying vec2 tc;
      float random(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float zView(vec2 p){
        float z=texture2D(depth,p).x;
        return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
      }
      float rainLayer(vec2 p,float n){
        p=vec2(p.x*size.x/size.y,p.y);
        p.x+=p.y*(.09+.31*wind);
        p*=vec2(112.,4.8)*n;
        p.y+=life*(6.+3.*n);
        vec2 id=floor(p);
        float r=random(id);
        vec2 q=fract(p)-vec2(.18+.6*r,.5);
        q.x+=.09*sin(r*19.+life);
        return smoothstep(.095,0.,abs(q.x))*smoothstep(.29,.02,abs(q.y))*step(.73,r);
      }
      float flake(vec2 p,float n){
        p.x*=size.x/size.y;
        p*=n;
        p+=vec2(life*(.21+n*.016)*wind,life*(.63+n*.019));
        vec2 id=floor(p);float r=random(id);
        vec2 q=fract(p)-vec2(.5+.37*sin(life+r*46.),.17+r*.65);
        return smoothstep(.014+n*.0019,0.,length(q))*step(.63,r);
      }
      void main(){
        vec2 pixel=1./size;
        vec2 uv=tc;
        float glitch=0.;
        if(odd>.0){
          glitch=step(.94,sin(life*2.4))*step(.87,random(vec2(floor(uv.y*50.),floor(life*12.))));
          uv.x+=glitch*.006*sin(80.*life);
        }
        vec3 col=texture2D(photo,uv).rgb;
        // A uniform branch keeps the whole quad on one path. Beyond 13 m
        // the halo is at full strength, and blur is at most 1.13 * dof.
        float z=13.;
        vec3 halo=vec3(0.);
        if(ao>.01||dof>.012||night>.035||clip.x<13.){
          z=zView(uv);
          float dist=abs(z-focus)/max(focus,z);
          float blur=smoothstep(.155,.69,dist)*dof*(.64+.47*abs(uv.y-.52)*2.);
          float radius=(5.9*blur+.19)*clamp(size.y/900.,.7,1.75);
          float contact=0.;
          vec2 dir=vec2(.992,.121);
          mat2 turn=mat2(-.7374,.6755,-.6755,-.7374);
          vec3 acc=col*1.5;
          float weight=1.5;
          float scale=clamp(1.4*size.y/max(1.,z),3.,16.);
          for(int i=0;i<12;i++){
            dir=turn*dir;
            float f=sqrt((float(i)+1.)/12.);
            vec2 delta=dir*f*pixel;
            if(ao>.01){
              float dv=z-zView(uv+delta*scale);
              float thickness=clamp(z*.002,.035,.95);
              contact+=smoothstep(thickness,thickness*3.4,dv)*(1.-smoothstep(thickness*4.,thickness*11.,dv));
            }
            if(blur>.014){
              vec2 s=uv+delta*radius;
              vec3 tap=texture2D(photo,s).rgb;
              float k=.82+smoothstep(.64,1.,dot(tap,vec3(.33)));
              acc+=tap*k;
              weight+=k;
            }
            if(night>.035||i<5){
              vec3 lit=texture2D(photo,uv+delta*(night>.035?16.:7.)).rgb;
              float h=max(lit.r,max(lit.g,lit.b));
              halo+=lit*smoothstep(.59,.96,h)*(1.1-f);
            }
          }
          col=acc/weight;
          col*=1.-min(.44,contact*.043)*ao;
        }else{
          // Daylight on flat atlas colours: the five original halo weights
          // sum to 3.08023. Reuse the centre sample and preserve exposure.
          float h=max(col.r,max(col.g,col.b));
          halo=col*(3.08023*smoothstep(.59,.96,h));
        }
        col+=halo*(.021+.073*night)*smoothstep(4.,13.,z);
        float glass=0.;
        if(rain>.02){
          float r=rainLayer(uv,.89)+rainLayer(uv*1.16+5.,1.65);
          col+=vec3(.55,.75,.94)*r*rain*.42*(1.-.68*night);
          if(inside>.01){
            vec2 p=uv*vec2(65.,37.);
            p.y+=life*.12;
            vec2 id=floor(p);
            float h=random(id);
            vec2 q=fract(p)-vec2(.4+.23*h,.37+.21*sin(h*21.));
            float len=length(q*vec2(1.,.76));
            float drop=smoothstep(.146,.105,len)*step(.76,h);
            col=mix(col,texture2D(photo,uv+q*.22).rgb*.74+vec3(.135*smoothstep(.14,.08,len)),drop*rain);
            glass=drop*smoothstep(.02,.125,len)*max(0.,q.y*9.);
            col+=glass*rain*.31;
          }
        }
        if(snow>.02){
          col+=snow*(.65*flake(uv,13.)+.54*flake(uv+1.,25.)+.39*flake(uv+3.,38.))*vec3(.85,.9,1.);
        }
        if(presence>.0){
          vec2 q=uv+vec2(.00062*sin(uv.y*47.+life*1.6),0.);
          vec3 film=texture2D(mirror,q).rgb;
          vec3 trace=texture2D(mirror,q+vec2(.0037,.0013)).rgb;
          float opacity=smoothstep(.02,.19,length(film));
          float lamp=smoothstep(.76,1.15,length(film));
          col=mix(col*.82,film,presence*.51*opacity);
          col+=presence*(trace*.073+lamp*vec3(.19,.11,.04));
        }
        vec2 centre=2.*uv-1.;
        float vign=1.-.168*smoothstep(.49,1.9,dot(centre,centre));
        float grain=random(gl_FragCoord.xy)-.5;
        float lum=dot(col,vec3(.25,.65,.1));
        col=mix(vec3(lum),col,1.055);
        col=mix(col,col*vec3(.62,.73,.86),tunnel);
        col*=vign;
        col+=vec3(.005,.006,.01)*(.72+.28*night);
        col+=grain*.011*sqrt(max(.02,lum));
        col.r+=glitch*.12;
        gl_FragColor=vec4(max(col,vec3(0.)),1.);
        #include <colorspace_fragment>
      }`
    })
    const m=new T.Mesh(new T.PlaneGeometry(2,2),this.pass)
    m.frustumCulled=false
    this.scene.add(m)
  }
  resize(w:number,h:number,quality:number){
    const samples=quality===0?0:quality===1?2:4
    if(this.target.samples!==samples){
      this.target.dispose()
      this.target.samples=samples
    }
    this.target.setSize(w,h)
    this.pass.uniforms.size.value.set(w,h)
  }
  render(r:T.WebGLRenderer,scene:T.Scene,rig:CameraRig,w:Weather,motion:number,quality:number,strength:number,chart=false){
    const u=this.pass.uniforms,c=rig.camera
    u.clip.value.set(c.near,c.far)
    u.focus.value=rig.distance
    u.dof.value=rig.eyeLevel?0:(1-smooth(750,4400,rig.distance))*strength
    u.ao.value=quality===0?0:1-smooth(380,1620,rig.distance)
    u.life.value=motion
    u.inside.value=rig.inside?1:0
    u.tunnel.value=rig.nightCab?1:0
    u.odd.value=w.odd&&!chart?1:0
    const sec=w.midnightPass
    const amount=rig.inside?smooth(-16,4,sec)*(1-smooth(39,57,sec)):0
    u.presence.value=amount
    if(amount>0){
      this.memory??=new Memory()
      u.mirror.value=this.memory.draw(r,rig,sec)
    }
    u.wind.value=w.wind
    u.rain.value=rig.nightCab||chart?0:w.rain
    u.snow.value=rig.nightCab||chart?0:w.snow
    u.night.value=1-w.day
    r.setRenderTarget(this.target)
    r.render(scene,c)
    r.setRenderTarget(null)
    r.render(this.scene,this.camera)
  }
}
