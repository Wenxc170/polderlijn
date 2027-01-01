import {KM,clamp} from './math.ts'
import type {Model} from '../data/services.ts'

// SI units in the driving model. Only distance is compressed in the diorama.
export const metre=KM/1000
export interface Traction {
  mass:number, power:number, effort:number, brake:number, jerk:number
  drag:number, rolling:number, specific:number, starting:number
}
const drives={} as Record<Model,Traction>
function family(types:Model[],tonnes:number,kW:number,kN:number,brake:number,jerk:number,drag:number,rolling=.012){
  const model={mass:tonnes,power:kW,effort:kN,brake,jerk,drag:drag*1e-6,rolling,
    specific:kW/tonnes,starting:kN/tonnes}
  for(const type of types)drives[type]=model
}
// Representative consists, independent of the number of miniature shells.
// Nominal powers: NS VIRM-IV, DB Baureihen 408/412, Siemens Velaro e320.
// Loads, drag and service-braking curves are game estimates for each family.
family(['VIRM','NACHT'],236,1608,164,.77,.32,21)
family(['DDZ'],274,1740,171,.76,.31,21)
family(['AM96'],161,1400,117,.78,.31,22)
family(['ICM'],155,1260,101,.74,.28,22)
family(['ICNG','ECD','CFL2400'],278,4600,239,.83,.36,18)
family(['SLT','SNG','AM08','FLIRT','FLIRT3','VIAS','EUROBAHN','SBBR'],154,2400,177,.93,.46,24)
family(['DBS','SBRR','SBMD'],119,2350,126,.98,.49,25)
family(['SBBA','SBHH'],138,2560,159,1.01,.5,27)
family(['ICE','ICE3'],460,8000,300,.71,.27,14)
family(['ICE4'],684,9900,370,.69,.25,14)
family(['PBKA','TGV','TGV2N'],406,8800,242,.72,.26,15)
family(['EUROSTAR'],900,16000,560,.71,.27,14)
family(['SBB','RJ','WEST'],425,6400,290,.74,.28,16)
family(['IC2','DBRE','ME','M6'],380,4800,272,.74,.29,21)
family(['M7','KISS','RRX','ODEG','TER2N'],238,4000,229,.84,.37,20)
family(['DBIC','EUROCITY','PKP','DSB','CDR','FLX','OUIGO'],501,6000,295,.71,.255,19)
family(['SLEEPER','NIGHTJET','MAV','HZ'],575,5600,284,.66,.23,21)
family(['DBET','MEX','HLB','OEBB','NEB','QBUZZ','RRA','RR'],176,2600,177,.88,.4,24)
family(['DB','GTW','LINT','BRB','MW41','RS1'],103,780,83,.79,.35,27,.017)
family(['CARGO','SYLT'],1370,5600,300,.47,.14,36,.019)
family(['HSB'],136,440,65,.52,.18,47,.028)
family(['BZB'],77,1200,118,.95,.41,20)
family(['AVG','CITYLINK','VARIO'],76,920,91,.95,.43,30)
export function traction(type:Model){return drives[type]}

// Blend constant effort into constant power across the motor knee. The
// line speed is deliberately not an input. Grade is rise / railway metre.
export function pull(m:Traction,v:number,grade=0,grip=1){
  const effort=m.starting*grip
  const power=m.specific/Math.max(1,v)
  const width=effort*.22
  const knee=Math.max(0,width-Math.abs(power-effort))
  const gross=Math.min(effort,power)-knee*knee/(4*width)
  return Math.max(.018,gross-m.rolling-m.drag*v*v-9.81*grade)
}
export function adhesion(mode:string,leaves=false){
  return leaves?.65:mode==='snow'?.71:mode==='storm'?.79:mode==='rain'?.9:1
}
export interface DriveState {acceleration:number,drive:Traction}
// Speed and acceleration of the vehicle are measured in railway seconds,
// including on short, exaggerated approaches. Rate limiting acts on effort,
// not on a percentage of the posted speed. A restrictive signal can still
// override the comfort ramp.
export function driveSpeed(t:DriveState,v0:number,want:number,dt:number,unit:number,
    grade:number,grip:number,safety:number){
  const m=t.drive,v=v0/unit
  const dv=(want-v0)/unit,margin=(safety-v0)/unit
  const max=pull(m,v,grade,grip),brake=m.brake*1.29*Math.sqrt(grip)
  const raise=m.jerk*dt,lower=raise*1.36
  // Round off the last few km/h below a constant board. Treat a falling
  // authority as a brake application, even when the timetable is late.
  const target=Math.min(max,dv/dt,Math.sqrt(2*m.jerk*Math.max(0,margin)))
  let a=clamp(target,Math.max(-brake,t.acceleration-lower),Math.min(max,t.acceleration+raise))
  if(margin<0)a=Math.min(a,Math.max(-brake*1.28,margin/dt))
  if(dv>=0&&a>0&&a*dt>margin)a=Math.max(0,margin/dt)
  const next=Math.max(0,v+a*dt)
  t.acceleration=next>0?a:0
  return next*unit
}
