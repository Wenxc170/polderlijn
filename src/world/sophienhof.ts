import {type Batch,labelTexture,placard} from './kit.ts'
import type {Props} from './props.ts'

// Kiel: keep a genuine recess on the upper floor where the enclosed
// footbridge over Sophienblatt enters the glazed shopping arcade.
export function sophienhof(b:Batch,p:Props,y:number,light:boolean){
  const stone=0xc8b9a4,brick=0x9f5139,frame=0xcacbc1,metal=0x4a595c,pane=0x426a7b
  const glass=0x6a939f,cream=0xfaf2de,z=-43.6,x=17,r=5.87
  b.box(15.624,y-.422,-60.559,69.56,1.084,38.991,stone,0,false)
  for(const side of [-1,1]){
    const width=side>0?28.037:30.735,u=x+side*(2.428+width/2)
    b.box(u,y+6.225,z-16.973,width,12.491,33.876,brick,0,false)
    b.box(u,y+12.462,z-16.973,width+.213,.437,34.063,metal)
    for(let j=0;j<7;j++){
      const v=u+width*(j-3)/7
      b.box(v,y+5.893,z+.153,.299,11.788,.436,stone)
      for(const h of [2.463,7.574]){
        b.panel(v,y+h,z+.029,width/7-.496,3.191,pane,(j+h)%3<1?.483:.245)
        if(!light)b.box(v,y+h,z+.078,.093,3.198,.182,frame)
      }
    }
    b.box(u,y+4.606,z+.353,width,.31,.992,stone)
    b.box(u,y+10.558,z+.176,width,.48,.668,stone)
    b.box(u,y+11.063,z+.174,width,.085,.637,cream,-.448)
    b.box(u,y+13.383,z-24.62,7.819,1.403,4.267,frame)
    b.box(u,y+14.119,z-24.62,7.932,.13,4.41,metal)
  }
  b.box(x,y+3.322,z-16.972,4.872,6.676,33.754,pane,.178)
  b.box(x,y+11.431,z-16.98,4.875,2.286,33.88,brick)
  b.box(x,y+8.392,z-19.349,4.882,3.961,29.28,pane,.245)
  b.box(x,y+6.59,z-2.297,4.88,.171,4.876,stone)
  b.panel(x,y+8.377,z-4.62,4.848,3.343,0x314c59,.324)
  b.box(x,y+10.247,z-2.347,4.87,.113,5.048,cream,-.67)
  b.box(x,y+11.577,z+.417,12.768,2.076,.552,0x354843)
  if(!light){
    const v=z-4.512
    for(let j=0;j<4;j++){
      const u=x+(j-1.5)*1.148
      b.box(u,y+8.164,v,1.092,2.963,.102,0x6a98a3,.382)
      b.panel(u,y+8.517,v+.057,.955,1.784,0x81bdc3,-.231)
      b.panel(u,y+7.816,v+.072,1.073,.124,cream,-.335)
      b.panel(u,y+7.628,v+.073,1.073,.054,cream,-.272)
      b.box(u+.451*(j%2?-1:1),y+7.773,v+.113,.043,.83,.053,metal)
      b.box(u-.575,y+8.151,v+.101,.065,2.944,.093,frame)
    }
    b.box(x,y+9.832,v+.054,4.611,.307,.208,metal)
    b.box(x,y+9.855,v+.161,4.324,.135,.06,cream,-.787)
    b.box(x,y+6.711,v+.178,4.828,.046,.417,frame)
    const name=labelTexture(512,78,g=>{
      g.font='bold 62px Arial';g.fillStyle='#fff5df';g.textAlign='center'
      g.fillText('SOPHIENHOF',256,61,492)
    })
    placard(p.root,name,x,y+11.585,z+.719,11.323,1.766)
  }
  for(let i=0;i<10;i++){
    const point=(j:number,d:number):[number,number,number]=>[
      x+r*Math.cos(Math.PI*j/10),y+12.532+4.964*Math.sin(Math.PI*j/10),z-d]
    const a=point(i,.29),c=point(i+1,.29),d=point(i+1,33.89),e=point(i,33.89)
    b.face(a,c,d,e,glass,.155)
    b.beam(a,e,.137,frame)
    for(const j of [.29,33.89]){
      b.face(point(i,j),point(i+1,j),[x,y+12.475,z-j],null,pane,.264)
      b.beam(point(i,j),point(i+1,j),.214,cream)
    }
    for(let j=1;j<7;j++)b.beam(point(i,4.811*j),point(i+1,4.811*j),.146,frame)
  }
}
