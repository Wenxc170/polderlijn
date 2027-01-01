import {project,type XZ} from '../core/math.ts'
import {centre,stationData} from './region.ts'

// Exit sign in the local station frame, bearing clockwise from east,
// remaining model length, approach speed, off-board direction. These
// short scenic tails are not part of the public timetable graph.
export type Outlet=[sign:number,bearing:number,metres:number,speed:number,name:string]
export const outlets:Record<string,Outlet>={
  FLE:[-1,-151,1450,220,'Calais · London'],
  FLE_S:[-1,112,1560,220,'Paris'],
  BLQV:[-1,118,1020,140,'Aulnoye-Aymeries'],
  BLQ:[-1,167,1090,110,'Maubeuge'],
  BFMC:[-1,151,990,120,'Tourcoing'],
  BGFY:[-1,-168,1250,140,'Baisieux'],
  FTH:[-1,105,1370,150,'Metz'],
  LDU:[-1,103,674,75,'Volmerange-les-Mines'],
  LRD:[-1,132,820,90,'Longwy'],
  DSPE:[-1,113,805,115,'Apach'],
  DAF:[1,-108,1480,140,'Padborg'],
  DRKL:[-1,161,1030,120,'Strasbourg'],
  DBFP:[1,-13,1400,140,'Rzepin'],
  DDSN:[1,47,980,110,'Děčín'],
  DDSEB:[1,-18,560,60,'Dolní Poustevna'],
  DDGAU:[-1,-115,759,80,'Varnsdorf'],
  DBKI:[1,-25,833,90,'Kostrzyn'],
  DDZ:[1,58,1150,100,'Hrádek nad Nisou'],
  DRSHF:[-1,161,821,80,'Wissembourg'],
  DZES5O:[1,1,590,65,'Świnoujście'],
  XCHKB:[-1,101,748,95,'Klingnau'],
  DRBRG:[-1,117,812,95,'Lauterbourg'],
  XATRT:[1,43,844,90,'Ehrwald'],
  DZ599J:[-1,111,940,120,'Rafz'],
  DMGRI:[-1,132,965,80,'Ehrwald'],
  DDKN:[1,70,814,65,'Kraslice'],
  DRNBG:[-1,173,1130,100,'Bantzenheim'],
  DDG:[1,-10,1110,120,'Zgorzelec'],
  DZ2R3Z:[1,-74,1245,120,'Tønder'],
  DWGR:[1,-18,1277,120,'Szczecin'],
  DDBM:[1,77,990,90,'Plesná'],
  DZC70M:[-1,59,580,75,'Vejprty'],
  XATSG:[1,-7,1510,150,'Wien'],
  XCHBB:[1,38,1455,140,'Aarau'],
  XCHBS:[1,11,1470,140,'Zürich'],
  XCHBS_W:[-1,181,776,105,'Mulhouse']
}
export function outline(key:string):XZ[]{
  const code=key.split('_')[0],row=stationData[code]
  if(!row)return []
  const p=project(...centre(code,row))
  const [,angle,d]=outlets[key],a=angle*Math.PI/180
  const towards=(r:number,b=a)=>({x:p.x+Math.cos(b)*r,z:p.z+Math.sin(b)*r})
  const mid=key==='FLE_S'?[towards(229,-2.98),towards(508,2.51)]:
    key==='DAF'?[towards(212,-.49),towards(487,-1.32)]:
    key==='BFMC'?[towards(197,2.03)]:key==='LRD'?[towards(166,2.89)]:[]
  return [p,...mid,towards(d)]
}
