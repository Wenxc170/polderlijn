import * as T from 'three'
import { elevation, terrain } from '../core/math.ts'
import { KM, Rng, clamp, mix, smooth } from '../core/math.ts'
import { Weather } from '../core/weather.ts'
import { CameraRig } from '../view/camera.ts'
import type { Network } from '../core/network.ts'
import { Geography, mapDepth, mapWidth, mapX, mapZ } from './geography.ts'
import {benelux,germany} from '../data/region.ts'
import { daylight, nightLight, snowCover, eerie, shared, DETAIL_LAYER } from './kit.ts'
import {printedLandscape} from './cartography.ts'
import {Cutaways} from './cutaways.ts'

const noise=`
float hashField(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hashField(i),hashField(i+vec2(1.,0.)),f.x),mix(hashField(i+vec2(0.,1.)),hashField(i+vec2(1.)),f.x),f.y);
}
float fbm(vec2 p){
  return .55*noise(p)+.27*noise(p*2.2+13.)+.13*noise(p*4.85)+.05*noise(p*10.);
}`
const uvMap=`
uniform sampler2D atlas;
uniform vec2 sizeNL;
vec2 coord(vec2 p){return (p-vec2(${mapX}.,${mapZ}.))/sizeNL+.5;}
`
const cuts=`
uniform sampler2D portals;
uniform vec3 cutArea;
uniform float distant;
bool inCut(vec2 p){
  if(distant>=835.||cutArea.z<=0.)return false;
  vec2 q=(p-cutArea.xy)*cutArea.z;
  if(max(abs(q.x),abs(q.y))>=.5)return false;
  return texture2D(portals,q+.5).r>.49;
}
`
const common=`
uniform float life,daylight,nightLight,snowCover,overcast,wind,fogginess,scaleMix,evening,bolt,diagram;
uniform vec3 sunDir,haze;
`

// The repeating field quilt contains sunlit furrows, reeds and drainage ditches.
// It is generated once in memory and sampled in differently rotated districts.
function makePolders(){
  const image=document.createElement('canvas')
  image.width=image.height=1536
  const g=image.getContext('2d')!,r=new Rng(145)
  const tones=['#8dbf63','#9fca6e','#bbd576','#80b56c','#a6c765','#96b767','#d8cc80','#8ab969','#adcc67','#90ba63','#aecb71','#78b468','#d9c07e','#c1d370','#9bb762','#9eca68']
  g.fillStyle='#609b78';g.fillRect(0,0,1536,1536)
  const fill=(x:number,y:number,w:number,h:number,d=0)=>{
    if(d<1 || Math.max(w,h)>415 || (d<5 && Math.min(w,h)>150 && r.next()<.73)){
      const s=r.range(.3,.68)
      if(w>h*r.range(.8,1.26)) {
        const a=Math.round(w*s)
        fill(x,y,a,h,d+1);fill(x+a,y,w-a,h,d+1)
      }else{
        const a=Math.round(h*s)
        fill(x,y,w,a,d+1);fill(x,y+a,w,h-a,d+1)
      }
      return
    }
    const vertical=w>h
    g.fillStyle=r.pick(tones)
    g.fillRect(x+1,y+1,w-2,h-2)
    g.fillStyle='rgba(252,246,193,.12)'
    const step=r.range(3,11)
    for(let i=2;i<(vertical?h:w)-2;i+=step) {
      if(vertical)g.fillRect(x+1,y+i,w-2,step*.39)
      else g.fillRect(x+i,y+1,step*.39,h-2)
    }
    g.fillStyle=r.chance(.63)?'#65988a':'#c0be88'
    g.fillRect(x,y,1.4,h)
    g.fillStyle='rgba(52,103,69,.36)'
    if(r.chance(.55))for(let i=1;i<w;i+=4)g.fillRect(x+i,y+1,3,3*r.range(.55,1.65))
  }
  fill(0,0,1536,1536)
  const t=new T.CanvasTexture(image)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
export class Landscape {
  uniforms: Record<string,T.IUniform>
  sun=new T.DirectionalLight()
  ambient=new T.HemisphereLight()
  back=new T.DirectionalLight()
  sky:T.Mesh
  sea:T.Mesh
  land:T.Mesh
  plain=new T.PlaneGeometry(2,2,80,80).rotateX(-Math.PI/2)
  relief=new T.PlaneGeometry(2,2,230,230).rotateX(-Math.PI/2)
  groundMat:T.MeshLambertMaterial
  waterMat:T.ShaderMaterial
  canalMat:T.ShaderMaterial
  haze=new T.Color()
  fog=new T.FogExp2(0xbce3ec,.001)
  life=0
  refl=new T.WebGLRenderTarget(560,340,{depthBuffer:true})
  mirror=new T.PerspectiveCamera()
  reflectionOn=false
  private cuts:Cutaways
  constructor(scene:T.Scene,geo:Geography,net:Network){
    scene.fog=this.fog
    // Split survey heights into low and high bytes. Linear filtering of
    // both components and a dot product matches the CPU's bilinear height.
    const {field,w,h}=elevation
    const pixels=new Uint8Array(field.buffer,field.byteOffset,field.byteLength)
    const heights=new T.DataTexture(pixels,w,h,germany?T.RGFormat:T.RedFormat)
    heights.magFilter=heights.minFilter=T.LinearFilter
    heights.needsUpdate=true
    this.uniforms={
      heights:{value:heights},diagram:{value:0},
      atlas:{value:geo.mask},impression:{value:printedLandscape(net)},sizeNL:{value:new T.Vector2(mapWidth,mapDepth)},crop:{value:makePolders()},
      life:{value:0},wind:{value:0},overcast:{value:0},daylight,nightLight,snowCover,eerie,
      sunDir:{value:new T.Vector3()},haze:{value:this.haze},scaleMix:{value:0},evening:{value:0},
      bolt:{value:0},fogginess:{value:0},density:{value:0},eye:{value:new T.Vector2()},lod:{value:1},
      reflection:{value:this.refl.texture},resolution:{value:new T.Vector2()},reflectPower:{value:0},distant:{value:0}
    }
    this.cuts=new Cutaways(net,geo)
    this.uniforms.portals={value:this.cuts.texture}
    this.uniforms.cutArea={value:this.cuts.frame}
    const skyMat=new T.ShaderMaterial({
      uniforms:this.uniforms,side:T.BackSide,depthWrite:false,
      vertexShader:`varying vec3 V;
      void main(){
         V=position;
         gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;
      }`,
      fragmentShader:common+noise+`
      varying vec3 V;
      void main(){
        vec3 ray=normalize(V);
        float sun=max(0.,dot(ray,sunDir));
        float h=max(0.,ray.y);
        vec2 q=ray.xz/(h+.13);
        float zen=smoothstep(0.,.67,h);
        vec3 blue=mix(vec3(.007,.016,.057),vec3(.117,.528,.91),daylight);
        blue=mix(blue,vec3(.46,.52,.56)*(.08+.83*daylight),overcast*.8);
        vec3 col=mix(haze,blue,pow(zen,.54));
        col+=vec3(.77,.31,.078)*pow(sun,6.)*evening;
        col+=vec3(1.,.82,.57)*pow(sun,52.)*1.3*daylight*(1.-overcast);
        col+=vec3(1.,1.,.86)*smoothstep(.998,.999,sun)*daylight*(1.-overcast);
        vec2 uv=q*1.6+vec2(life*.006*(1.+wind),.4);
        float cloud=fbm(uv)+.13*fbm(uv*3.);
        float c=smoothstep(.60-.31*overcast,.81-.3*overcast,cloud);
        vec3 milk=mix(haze,vec3(1.04,1.01,.96),.8*daylight);
        milk=mix(milk,vec3(.35,.43,.54)*(.16+.8*daylight),overcast*clamp(1.15-cloud*.6,.0,1.));
        col=mix(col,milk,c*smoothstep(.0,.12,h)*.94);
        vec2 stars=q*175.;
        float glint=step(.997,hashField(floor(stars)))*smoothstep(.165,.0,length(fract(stars)-.5));
        col+=glint*vec3(.93,.94,1.)*nightLight*zen*(1.-c);
        float moon=dot(ray,normalize(vec3(-.52,.38,-.72)));
        col+=vec3(.78,.88,1.)*(smoothstep(.999,.99932,moon)+.14*pow(max(0.,moon),185.))*nightLight*(1.-.84*c);
        col=mix(col,haze,.88*fogginess)+bolt*vec3(.5,.59,.7);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
    })
    this.sky=new T.Mesh(new T.SphereGeometry(4200,40,16),skyMat)
    this.sky.frustumCulled=false
    this.sky.renderOrder=-1000
    this.groundMat=this.ground()
    this.land=new T.Mesh(this.plain,this.groundMat)
    this.land.receiveShadow=true;this.land.frustumCulled=false
    this.waterMat=this.water(false);this.canalMat=this.water(true)
    shared.add(this.canalMat);shared.add(this.waterMat)
    const sea=new T.PlaneGeometry(620000,620000)
    sea.rotateX(-Math.PI/2)
    this.sea=new T.Mesh(sea,this.waterMat);this.sea.position.y=-.42
    this.sun.castShadow=true
    this.sun.shadow.mapSize.set(2048,2048)
    this.sun.shadow.bias=-.00021
    this.sun.shadow.normalBias=.085
    this.sun.shadow.radius=2
    this.sun.shadow.camera.near=10;this.sun.shadow.camera.far=1900
    this.back.position.set(240,90,-320)
    scene.add(this.sun,this.ambient,this.sun.target,this.back,this.sky,this.sea,this.land)
  }
  ground(){
    const mat=new T.MeshLambertMaterial({color:0xffffff})
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.uniforms)
      const heightGLSL=`
        uniform sampler2D heights;
        float height(vec2 p){
          vec2 uv=((p-vec2(${elevation.x0}.,${elevation.z0}.))/32.+.5)/vec2(${elevation.w}.,${elevation.h}.);
          if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)return 0.;
          return ${germany?'dot(texture2D(heights,uv).rg,vec2(63.75,16320.))':'texture2D(heights,uv).r*63.75'};
        }
        `
      shader.vertexShader=heightGLSL+uvMap+`uniform vec2 eye;uniform float lod;varying vec3 field;\n`+shader.vertexShader.replace('#include <begin_vertex>',`
          vec2 v=position.xz;
          vec2 scaled=v*(min(${germany?128000:70000}.,lod*2.6)+840.)+v*pow(abs(v),vec2(4.))*76000.;
          vec2 ground=scaled+eye;
          vec3 transformed=vec3(ground.x,height(ground),ground.y);
          ${germany?`// Fold the model's rim down to the sea. Include inland water
          // in the footprint so a mountain lake is never cut down to zero.
          if(transformed.y>.01&&lod<8500.){
            vec4 border=textureLod(atlas,coord(ground),1.71);
            float support=smoothstep(.014,.284,border.r+border.a);
            transformed.y*=mix(support,1.,smoothstep(4000.,8500.,lod));
          }`:''}
          field=transformed;
        `)
      shader.fragmentShader=uvMap+common+noise+cuts+heightGLSL+`uniform sampler2D crop,impression; varying vec3 field;
        vec3 greens(vec2 p,float de){
          vec2 block=floor((p+70.*noise(p*.0023))/1230.);
          float angle=floor(hashField(block)*6.)*.235;
          vec2 uv=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
          vec3 color=texture2D(crop,uv/vec2(1160.,727.)+block*.23).rgb;
          vec2 ll=vec2(5.35,52.15)+p/vec2(13161.6,-21346.56);
          float dune=1.-smoothstep(.017,.055,abs(ll.x-4.476-(ll.y-52.31)*.39));
          dune*=smoothstep(52.13,52.45,ll.y)*(1.-smoothstep(52.78,53.16,ll.y));
          float forest=1.-smoothstep(.42,1.13,length((ll-vec2(5.803,52.234))*vec2(3.3,4.)));
          ${benelux?`float woods=(1.-smoothstep(50.3,50.826,ll.y))*smoothstep(3.92,5.18,ll.x);
          forest+=woods*(.79+.12*sin(p.x*.0008-p.y*.0018));
          color=mix(color,color*vec3(.925,.933,.89),woods);
          dune+=.86*(1.-smoothstep(.014,.043,abs(ll.y-51.087-(ll.x-2.51)*.392)))*(1.-smoothstep(2.98,3.333,ll.x));`:''}
          float high=fbm(p*.0015);
          color=mix(color,vec3(.28,.55,.32)+high*.16,smoothstep(.31,.9,high*forest)*.91);
          color=mix(color,vec3(.88,.81,.59),dune*.7);
          float bulbs=smoothstep(52.1,52.2,ll.y)*(1.-smoothstep(52.36,52.47,ll.y))*(1.-smoothstep(4.61,4.73,ll.x))*(1.-dune);
          float plot=hashField(floor(uv/vec2(131.,72.)));
          float f=hashField(floor(uv/vec2(131.,8.)));
          vec3 flowers=mix(vec3(.85,.21,.34),vec3(1.,.76,.19),step(.39,f));
          flowers=mix(flowers,vec3(.92,.42,.67),step(.67,f));
          float stripe=smoothstep(.0,.17,fract(uv.y/8.));
          color=mix(color,flowers,bulbs*step(.54,plot)*step(.14,f)*(.32+.29*stripe));
          float garden=1.-smoothstep(138.,222.,distance(p,vec2(-10324.5,-3255.4)));
          color=mix(color,mix(vec3(.48,.59,.264),vec3(.694,.786,.356),high),garden*.97);
          float strand=1.-smoothstep(215.,390.,distance(p,vec2(-10756.,-4809.)));
          color=mix(color,mix(vec3(.73,.71,.42),vec3(.92,.84,.65),high),strand*.964);
          color=mix(color,texture2D(crop,uv/vec2(4330.,2370.)).rgb,.55*scaleMix);
          ${germany?`if(de>.0){
            // Broad strips, irregular headlands and hedges. Crop rows
            // follow the parcel's long side, not the global compass.
            vec2 land=mat2(.889,.458,-.458,.889)*p;
            vec2 warped=land+vec2(31.,46.)*smoothstep(.08,.97,noise(land*.00177));
            float row=floor(warped.y/119.);
            float width=174.+102.*hashField(vec2(row,11.));
            vec2 plot=vec2(warped.x/width+hashField(vec2(row,8.)),warped.y/119.);
            float seed=hashField(floor(plot));
            vec2 side=(.5-abs(fract(plot)-.5))*vec2(width,119.);
            float edge=min(side.x,side.y);
            float grove=smoothstep(.48,.80,high+.135*smoothstep(2.,28.,field.y));
            vec3 meadow=mix(vec3(.415,.622,.297),vec3(.678,.782,.389),seed);
            meadow=mix(meadow,vec3(.843,.705,.407),smoothstep(.73,.87,seed)*.887);
            meadow=mix(meadow,vec3(.833,.809,.267),step(.944,seed)*.898);
            float rowShade=cos((land.y+.036*land.x)*2.31)*.023+cos(land.y*.736)*.021;
            meadow+=rowShade*(1.-smoothstep(112.,431.,distant));
            meadow=mix(meadow,vec3(.353,.475,.212),.69*(1.-smoothstep(.28,1.927,edge)));
            meadow=mix(meadow,vec3(.287,.467,.27),grove*.866);
            color=mix(color,meadow,de);
          }`:''}
          float grain=noise(p*1.54)*.045+noise(p*.21)*.052+high*.11-.09;
          color+=grain*(1.-.77*scaleMix);
          return mix(color,vec3(.94,.966,.99),snowCover*(.81+grain));
        }
        `+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        `).replace('#include <map_fragment>',`
          vec2 p=field.xz;
          if(inCut(p))discard;
          vec2 uvNL=coord(p);
          vec4 channels=texture2D(atlas,uvNL);
          vec3 mask=channels.rgb;
          float coast=mix(mask.r,textureLod(atlas,uvNL,1.).r,scaleMix);
          // A narrow channel may be high in the hills. Require land on
          // both sides before drawing elevated water. The relief grid
          // itself is rectangular and extends beyond the exhibition edge.
          bool inland=field.y>.1&&diagram<.5&&(${germany?'channels.a>.16||':''}textureLod(atlas,uvNL,3.21).r>.57);
          bool lip=coast<.46&&!inland;
          if(lip&&(field.y<.11||distant>5340.||diagram>.25))discard;
          float de=smoothstep(.88,.967,mask.g/max(.3,mask.r));
          vec3 grass=greens(p,de);
          float bank=textureLod(atlas,uvNL,1.8+scaleMix*.65).r;
          grass=mix(grass,vec3(.91,.838,.644),.66*(1.-smoothstep(.53,.83,bank))*(1.-snowCover));
          grass=mix(grass,vec3(.70,.758,.589),.26*(1.-smoothstep(.31,.49,mask.g)));
          grass=mix(grass,vec3(.845,.8,.64),smoothstep(.6,.81,mask.g)*(1.-de));
          if(mask.b>.02&&distant<8200.){
            // Coarser density keeps isolated rural halts in fields. Stone,
            // planted courtyards and narrow lanes fill spaces in larger towns.
            float wide=textureLod(atlas,uvNL,4.72).b;
            float centre=smoothstep(.417,.829,wide)*smoothstep(.142,.777,mask.b);
            // Actual streets and courtyards replace the stylised city
            // hatching near the camera. Keep its blocks on the parcel grid.
            vec2 lot=p/56.;
            vec2 edge=abs(fract(lot)-.5)*56.;
            float street=1.-smoothstep(1.1,2.8,28.-max(edge.x,edge.y));
            float park=smoothstep(.74,.89,hashField(floor(lot)));
            vec3 paving=mix(vec3(.623,.58,.515),vec3(.76,.71,.617),noise(p*.07));
            paving=mix(paving,vec3(.69,.682,.617),de*.66);
            float built=smoothstep(540.,1330.,distant);
            paving=mix(paving,vec3(.383,.425,.424),street*mix(.79,.36*built,de));
            float fade=1.-smoothstep(1680.,8030.,distant);
            grass=mix(grass,mix(paving,vec3(.91,.945,.916),snowCover*.879),centre*(.905-.58*park)*fade*(1.-de*.48*(1.-built)));
          }
          if(mask.b>.01&&distant>720.){
            float district=smoothstep(972.,1930.,distant)*(1.-smoothstep(9000.,21200.,distant));
            vec2 a=mat2(.943,.332,-.332,.943)*p/vec2(87.,57.);
            float code=hashField(floor(a));
            vec2 q=fract(a);
            float edge=min(abs(q.y-.5),abs(q.x-.5));
            float built=smoothstep(.12,.77,mask.b+.36*code-.18)*district;
            vec3 asp=mix(vec3(.68,.63,.54),vec3(.58,.64,.55),code);
            vec3 roof=mix(vec3(.51,.39,.321),vec3(.72,.43,.322),code);
            if(code>.91)roof=vec3(.38,.56,.39);
            float block=smoothstep(.04,.125,edge);
            vec3 town=mix(asp,roof,block);
            town=mix(town,vec3(.62,.57,.47),smoothstep(4600.,10200.,distant)*.52);
            grass=mix(grass,mix(town,vec3(.93,.94,.94),snowCover*.79),built*.635);
          }
          if(scaleMix>.001){
            vec3 ink=texture2D(impression,uvNL).rgb;
            ink=mix(ink,vec3(.91,.956,.981),snowCover*.77*smoothstep(.02,.5,ink.r-ink.b+.22));
            float rim=(1.-smoothstep(.54,.861,textureLod(atlas,uvNL,3.8).r))*smoothstep(.56,.79,ink.r);
            ink=mix(ink,vec3(.99,.878,.61),rim*.83);
            grass=mix(grass,ink,scaleMix*.96);
          }
          ${germany?`// Broad hillshade reads even on the whole-country board. Close to
          // the ground the sun lights the actual facets and scree takes
          // over only on the steeper slopes beyond the railway terraces.
          if(field.y>1.&&diagram<.98){
            float radius=clamp(distant*.00153,64.,351.);
            vec2 de=vec2(radius,0.);
            vec2 grad=vec2(height(p+de)-height(p-de),height(p+de.yx)-height(p-de.yx))/(2.*radius);
            float grade=length(grad);
            float shade=clamp(dot(grad,vec2(.73,.69))*1.92,-.26,.245);
            float ridge=noise(p*.0157)*.57+noise(p*.047)*.21+noise(p*.0039)*.22;
            float slope=grade+.055*(ridge-.46);
            float cliff=smoothstep(.211,.583,slope)*smoothstep(21.,132.,field.y);
            float alpine=smoothstep(276.,381.,field.y+ridge*39.);
            float pine=smoothstep(.055,.285,slope)*smoothstep(22.,78.,field.y)*(1.-alpine);
            grass=mix(grass,vec3(.135,.299,.228)+ridge*.151,pine*(.694-.35*mask.b));
            if(cliff+alpine>.014){
              // A tilted bedding plane follows the contours. Bare stone
              // shows through on windward faces, snow settles in hollows.
              float near=1.-smoothstep(1250.,5790.,distant);
              vec2 uv=vec2(dot(p,vec2(.84,.54)),field.y+dot(p,vec2(.19,-.081)));
              float beds=noise(uv*vec2(.040,.159)+6.55*ridge);
              float frost=noise(p*.051+ridge*4.81);
              float split=noise(uv*vec2(.217,.071)+4.14*frost);
              float face=mix(ridge,.36*ridge+.33*beds+.31*split,near);
              float ledge=near*(.5-smoothstep(.23,.66,beds+.3*(split-.5)));
              vec3 rock=mix(vec3(.276,.309,.346),vec3(.752,.726,.682),face)+.084*ledge;
              float cover=clamp(cliff*(.7+ridge*.53)+alpine*.849,0.,1.);
              grass=mix(grass,rock,cover);
              float exposed=smoothstep(.42,.75,grade+near*(.35*beds+.32*frost-.266));
              float cap=smoothstep(354.,439.,field.y+29.*ridge-64.*grade+near*42.*(frost-.5));
              vec3 snow=mix(vec3(.716,.813,.881),vec3(.964,.969,.985),.26+face*.714);
              grass=mix(grass,snow,max(cap,snowCover*.91)*max(alpine,cliff)*(1.-.923*exposed));
            }
            grass*=1.+shade*mix(.51,1.,scaleMix)*(.42+.58*daylight);
          }`:''}
          if(inland&&coast<.485){
            float wave=noise(vec2(field.x*.057+life*.27,field.z*.425+life*.43));
            vec3 stream=mix(vec3(.159,.369,.40),vec3(.319,.626,.655),.32*wave+bank*.56);
            stream+=vec3(.3,.37,.4)*smoothstep(.75,.938,wave);
            float edge=1.-smoothstep(.4,.485,coast);
            vec3 lake=mix(vec3(.267,.515,.63),vec3(.57,.788,.78),bank*.77+.43*wave);
            lake+=vec3(.43,.49,.42)*smoothstep(.87,.982,wave);
            grass=mix(grass,mix(stream,lake,1.-smoothstep(.13,.49,bank)),edge);
          }else if(lip){
            // Stacked strata along the oblique cut of the exhibition base.
            float h=field.y+1.4*noise(p*.011);
            float band=.085*noise(vec2(.027*h,.022*p.x+.005*p.y))+.031*cos(h*.81);
            grass=mix(vec3(.446,.341,.243)+band,vec3(.697,.624,.491),smoothstep(.28,.463,coast));
          }
          diffuseColor.rgb=pow(max(grass,vec3(.001)),vec3(2.13));
        `).replace('#include <opaque_fragment>',`
          if(diagram>.001){
            vec3 paper=mix(vec3(.876,.866,.781),vec3(.506,.716,.581),clamp((grass.g-grass.r+.03)*1.71,0.,1.));
            paper=mix(paper,vec3(.814,.767,.681),smoothstep(.1,.79,mask.b)*.56);
            paper=mix(vec3(.491,.721,.68),paper,smoothstep(.46,.7,coast));
            vec3 ink=vec3(.024,.081,.147)+vec3(.051,.046,.027)*mask.b+.033*(1.-smoothstep(.46,.73,coast));
            paper=mix(ink,paper*.916,smoothstep(.276,.41,daylight));
            outgoingLight=mix(outgoingLight,paper,diagram);
          }
          #include <opaque_fragment>
        `)
    }
    return mat
  }
  water(local:boolean){
    return new T.ShaderMaterial({
      uniforms:this.uniforms,defines:local?{CANAL:1}:{},
      vertexShader:`varying vec3 W;void main(){
        vec4 wp=modelMatrix*vec4(position,1.);W=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
      fragmentShader:uvMap+common+noise+cuts+`
        uniform sampler2D reflection;
        uniform vec2 resolution;
        uniform float reflectPower,density;
        varying vec3 W;
        void main(){
          vec3 view=cameraPosition-W;
          float d=length(view);
          vec3 eye=normalize(view);
          vec2 world=W.xz;
          float t=life*(.34+.32*wind);
          float k=mix(1.,.005,smoothstep(450.,26000.,d));
          vec2 p=world*k;
          float n=noise(vec2(p.x*.35+t,p.y*1.17-t));
          float rip=noise(vec2(p.x*.47-t*.4,p.y*2.7+t*.54));
          float sw=noise(p*.13+t*.28);
          vec3 normal=normalize(vec3((rip-.5)*.19,1.,(n-.5)*(.23+.2*wind)));
          float spec=pow(max(dot(reflect(-sunDir,normal),eye),0.),175.);
          float fres=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
          vec3 deep=vec3(.044,.271,.341);
          vec3 shallow=vec3(.155,.542,.56);
          #ifdef CANAL
            vec3 col=mix(vec3(.032,.229,.238),vec3(.135,.471,.435),sw*.68+n*.18);
          #else
            vec2 st=coord(world);
            if(scaleMix<.01&&(textureLod(atlas,st,1.).r>.955||inCut(world)))discard;
            float shoal=textureLod(atlas,st,mix(1.8,4.5,scaleMix)).r;
            float shore=textureLod(atlas,st,mix(.8,3.,scaleMix)).r;
            float f=clamp(1.85*shoal+sw*.24,0.,1.);
            vec3 col=mix(deep,shallow,f);
            col+=smoothstep(.13,.55,shore)*vec3(.117,.167,.14);
            if(scaleMix>.005){
              // The sea lies under the model. March up through the shoreline
              // mask to find the visible edge of the cut, even as the viewer orbits.
              vec2 climb=eye.xz*max(.01,-W.y)/(max(.12,eye.y)*sizeNL);
              float rim=0.;
              for(int i=0;i<14;i++){
                float a=(float(i)+.5)/14.;
                if(textureLod(atlas,st+climb*a,1.08).r>.468)rim=a;
              }
              float shallows=textureLod(atlas,st,6.5).r;
              float deepSea=fbm(world*.000058+vec2(life*.002,.0));
              vec3 farSea=mix(vec3(.029,.175,.254),vec3(.077,.318,.434),deepSea);
              farSea=mix(farSea,vec3(.132,.495,.553),smoothstep(.0,.77,shallows)*.91);
              float ripple=noise(vec2(world.x*.00141,world.y*.0061+life*.15));
              farSea+=vec3(.022,.046,.05)*(ripple-.51)+vec3(.02,.024,.022)*(sw-.5);
              farSea+=vec3(.125,.19,.19)*smoothstep(.87,.98,ripple)*smoothstep(.5,.89,sw);
              float shadow=textureLod(atlas,st+vec2(.0,-.0081),4.99).r;
              farSea*=1.-smoothstep(.04,.76,shadow)*.53;
              float froth=textureLod(atlas,st,3.22).r;
              farSea+=vec3(.142,.158,.134)*smoothstep(.21,.59,froth)*(1.-smoothstep(.57,.81,froth));
              if(rim>0.){
                vec3 bevel=mix(vec3(.087,.142,.11),vec3(.465,.287,.139),rim);
                bevel=mix(bevel,vec3(.778,.591,.30),smoothstep(.779,.958,rim));
                bevel*=.74+smoothstep(.07,.15,rim)*.24;
                float river=smoothstep(.5,.99,shallows);
                farSea=mix(bevel,vec3(.036,.211,.318),river);
              }
              col=mix(col,farSea,scaleMix);
            }
          #endif
          col*=.076+.91*daylight;
          col=mix(col,haze,clamp(.06+fres*.64,0.,.9));
          vec2 screen=gl_FragCoord.xy/resolution;
          vec2 bend=vec2(rip-.5,n-.5)*(.009+wind*.01)+vec2(sw-.5,rip-.5)*.008;
          if(reflectPower>.001) {
            vec3 reflected=texture2D(reflection,clamp(vec2(screen.x,1.-screen.y)+bend,0.,1.)).rgb;
            col=mix(col,reflected,(.38+fres*.5)*reflectPower);
          }
          float sparkle=smoothstep(.887,.98,rip)*smoothstep(.42,.85,n);
          col+=vec3(1.,.86,.64)*(spec*1.25+sparkle*.62)*(.04+daylight)*(1.-overcast*.83)*(1.-.89*scaleMix);
          col+=vec3(.065,.12,.13)*(n-.46)*(.076+daylight)*(1.-.81*scaleMix);
          float mist=1.-exp(-density*density*d*d);
          col=mix(col,haze,mist);
          vec3 chartSea=mix(vec3(.004,.019,.054),vec3(.264,.484,.601),smoothstep(.276,.41,daylight));
          col=mix(col,chartSea+vec3(.017,.018,.019)*n,diagram);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`
    })
  }
  update(rig:CameraRig,w:Weather,dt:number,quality:number) {
    const c=rig.camera,center=rig.center,d=rig.distance,day=w.day,night=1-day
    const hour=w.hour, time=clamp((hour-5.1)/16.1)*Math.PI
    const sunDir=this.uniforms.sunDir.value as T.Vector3
    sunDir.set(Math.cos(time)*.9,Math.sin(time)*.83+.28,.64).normalize()
    if(day<.1)sunDir.set(-.46,.69,.42).normalize()
    const rise=w.golden
    this.haze.setHex(0xc6e6f1).lerp(new T.Color(0xffc690),rise*.8)
    this.haze.lerp(new T.Color(0xbfc9ce),w.cloud*.72)
    this.haze.lerp(new T.Color(0x10233c).lerp(new T.Color(0x476889),w.fog*.78),night)
    this.haze.lerp(new T.Color(0xaabfdf),w.flash*.65)
    this.fog.color.copy(this.haze)
    this.fog.density=(.000765+.00069*w.cloud+.00384*w.fog+.0011*w.rain)/Math.max(1,d/255)
    this.fog.density*=1-.84*rig.mapMix
    const m=rig.mapMix
    this.sea.position.set(center.x,-.41-m*Math.min(1071,d*.0112),center.z)
    this.sea.scale.setScalar(Math.max(.015,d*.000012))
    const u=this.uniforms
    if(d<835)this.cuts.update(center)
    u.sunDir.value=sunDir
    this.life+=dt
    u.life.value=this.life;u.wind.value=w.wind;u.overcast.value=w.cloud
    u.evening.value=rise;u.bolt.value=w.flash;u.density.value=this.fog.density
    u.fogginess.value=w.fog;u.scaleMix.value=m;u.distant.value=d
    daylight.value=day
    nightLight.value=clamp(night*1.18+rise*.13+w.cloud*.1)
    eerie.value=w.odd?.5+.5*Math.sin(this.life*3):0
    snowCover.value=w.snow
    u.eye.value.set(Math.round(center.x/20)*20,Math.round(center.z/20)*20)
    u.lod.value=d
    this.land.geometry=d<(germany?6550:2100)&&(germany||benelux&&center.z>20200||center.x>1020&&center.z>18600||center.x> -510&&center.x<13900&&Math.abs(center.z)<7412)?this.relief:this.plain
    this.ambient.color.setHex(0xdcefff).lerp(new T.Color(0x738ccf),night)
    this.ambient.groundColor.setHex(0xffdbb0).lerp(new T.Color(0x71588c),night)
    this.ambient.intensity=mix(.46,1.29+w.cloud*.6+m*.16,day)+w.flash*2.2
    this.sun.color.setHex(0xfff4dc).lerp(new T.Color(0xffbc76),rise).lerp(new T.Color(0x8eafe7),night)
    this.sun.intensity=mix(.47,2.91*(1-.76*w.cloud),day)+w.flash*2.8
    this.back.color.setHex(0xd9ebff)
    this.back.intensity=.12+.38*day
    const range=clamp(d*.82,107,408)
    const step=range/900
    const tx=Math.round(center.x/step)*step,tz=Math.round(center.z/step)*step
    this.sun.target.position.set(tx,terrain(tx,tz),tz)
    this.sun.position.copy(this.sun.target.position).addScaledVector(sunDir,842)
    const cam=this.sun.shadow.camera
    cam.left=cam.bottom=-range;cam.right=cam.top=range
    cam.updateProjectionMatrix()
    this.sun.shadow.normalBias=clamp(range*.00069,.048,.31)
    this.sun.shadow.intensity=(1-smooth(440,1150,d))*(1-.45*w.cloud)*(quality>0?1:0)
    this.reflectionOn=quality>0&&d<460&&c.position.y>0
    u.reflectPower.value=this.reflectionOn ? 1-smooth(220,460,d) : 0
  }
  reflect(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,level=.1){
    if(!this.reflectionOn)return
    const mirror=this.mirror
    mirror.copy(camera)
    mirror.layers.disable(DETAIL_LAYER)
    mirror.far=Math.max(438,Math.min(740,camera.position.y*2.43+174))
    mirror.updateProjectionMatrix()
    mirror.position.y=2*level-camera.position.y
    const vec=camera.getWorldDirection(new T.Vector3())
    vec.y=-vec.y
    mirror.up.set(0,1,0);mirror.lookAt(vec.add(mirror.position));mirror.updateMatrixWorld()
    this.waterMat.visible=this.canalMat.visible=false
    renderer.shadowMap.autoUpdate=false
    renderer.setRenderTarget(this.refl)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    renderer.shadowMap.autoUpdate=true
    this.waterMat.visible=this.canalMat.visible=true
  }
  resize(width:number,height:number){
    this.uniforms.resolution.value.set(width,height)
    const k=Math.min(.52,780/width)
    this.refl.setSize(Math.ceil(width*k),Math.ceil(height*k))
  }
}

