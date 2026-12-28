import {activePack, benelux} from './region.ts'

const boundary=activePack?.boundary

// Natural Earth centrelines and short model reaches. Drawn widths include the
// green embankments, so smaller rivers do not disappear at national scale.
export const southernOutline=boundary?[boundary.belgium,boundary.luxembourg]:[]
export const frontiers=boundary?[boundary.northern,boundary.shared]:[]
export const southernWater:[number,string][]=!boundary?[]:[
  [.36,boundary.Maas],[.32,boundary.Schelde],
  [.63,'4.3083,51.2686 4.296,51.307 4.235,51.34 4.181,51.372 4.132,51.395'],
  [.24,boundary.Mosel],[.17,boundary.Sûre],
  // Sambre, Ourthe and Vesdre
  [.218,'4.154,50.309 4.221,50.337 4.263,50.323 4.3,50.36 4.367,50.383 4.438,50.402 4.484,50.402 4.536,50.414 4.576,50.402 4.609,50.432 4.656,50.465 4.727,50.481 4.806,50.453 4.871,50.461'],
  [.207,'5.579,50.626 5.598,50.602 5.57,50.573 5.596,50.546 5.557,50.532 5.573,50.502 5.521,50.48 5.548,50.451 5.512,50.437 5.533,50.408 5.489,50.387 5.47,50.355 5.451,50.36 5.402,50.326 5.449,50.303 5.508,50.294 5.526,50.261 5.593,50.211 5.622,50.183 5.665,50.15'],
  [.156,'5.59,50.614 5.625,50.606 5.645,50.582 5.702,50.578 5.735,50.564 5.78,50.582 5.84,50.592 5.878,50.597 5.935,50.617 6.04,50.618 6.065,50.614'],
  // Leie, canal to Zeebrugge, Gent–Terneuzen and Albert Canal
  [.19,'2.886,50.767 2.98,50.789 3.084,50.773 3.173,50.8 3.266,50.832 3.361,50.875 3.404,50.906 3.506,50.953 3.535,50.985 3.603,50.993 3.624,51.03 3.717,51.052 3.75,51.035'],
  [.25,'3.206,51.216 3.218,51.274 3.21,51.326 3.193,51.349'],
  [.251,'3.744,51.053 3.771,51.119 3.785,51.19 3.81,51.236 3.828,51.325'],
  [.218,'4.399,51.236 4.46,51.244 4.542,51.218 4.608,51.216 4.754,51.171 4.846,51.143 4.95,51.106 5.046,51.09 5.183,51.032 5.283,50.96 5.399,50.953 5.52,50.91 5.631,50.88 5.659,50.81 5.684,50.777 5.661,50.715'],
  // Alzette, Semois and canal to Brussels
  [.167,'5.978,49.486 6.02,49.507 6.089,49.52 6.123,49.523 6.146,49.569 6.154,49.605 6.138,49.615 6.127,49.627 6.147,49.65 6.131,49.692 6.106,49.725 6.116,49.76 6.089,49.802 6.112,49.855 6.08,49.898'],
  [.145,'4.925,49.87 4.985,49.868 5.025,49.878 5.061,49.846 5.109,49.824 5.148,49.84 5.182,49.79 5.221,49.78 5.268,49.698 5.333,49.694 5.419,49.706 5.487,49.676 5.57,49.7 5.652,49.659 5.76,49.681'],
  [.175,'4.233,50.727 4.272,50.766 4.301,50.8 4.322,50.832 4.349,50.868 4.399,50.897 4.416,50.933 4.37,50.99 4.331,51.024 4.33,51.081 4.324,51.121'],
]

// The same grid cuts valleys in JS and WebGL. A cell spans 40 model units.
// The channels are wide enough for their water plane to be visible from a cab.
export const valleySize=benelux?1152:1
export const valleyMap=new Uint8Array(valleySize*valleySize).fill(255)
if(benelux){
  for(const [width,line] of southernWater){
    const a=line.split(' ').map(p=>{
      const [x,y]=p.split(',').map(Number)
      return [(x-5.35)*329.04+645,(52.15-y)*533.664-480]
    })
    for(let i=1;i<a.length;i++){
      const [x,z]=a[i-1],dx=a[i][0]-x,dz=a[i][1]-z,q=dx*dx+dz*dz
      for(let v=Math.max(0,Math.floor(Math.min(z,a[i][1]))-13);v<=Math.min(1151,Math.max(z,a[i][1])+13);v++){
        for(let u=Math.max(0,Math.floor(Math.min(x,a[i][0]))-13);u<=Math.min(1151,Math.max(x,a[i][0])+13);u++){
          const k=Math.min(1,Math.max(0,((u-x)*dx+(v-z)*dz)/(q||1)))
          const d=Math.hypot(u-x-k*dx,v-z-k*dz)-width*2.4-1.16
          const r=Math.min(1,Math.max(0,d/9.2))
          const j=u+valleySize*v
          valleyMap[j]=Math.min(valleyMap[j],Math.round(r*r*(3-2*r)*255))
        }
      }
    }
  }
}
export function valley(x:number,z:number){
  const u=x/40+645,v=z/40-480,i=Math.floor(u),j=Math.floor(v)
  if(i<0||j<0||i>=1151||j>=1151)return 1
  const s=u-i,t=v-j,k=i+valleySize*j,n=k+valleySize
  const a=valleyMap[k]*(1-s)+valleyMap[k+1]*s,b=valleyMap[n]*(1-s)+valleyMap[n+1]*s
  return (a*(1-t)+b*t)/255
}

