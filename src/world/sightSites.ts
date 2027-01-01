import {project} from '../core/math.ts'
// Off-station sights reserve their own parcel, independent of the yard.
export const castleSite=project(10.7498,47.5576)
// Reserved in the same station frame for district lots, background streets
// and the two model LODs. The last two numbers are half-extents.
type Pad=[x:number,z:number,dx:number,dz:number]
export const landmarks:Record<string,Pad>={
  DT:[186,-170,52,60],
  DAL:[99,139,32,31],
  DHHB:[67,161,45,54],
  DBOK:[-18,116,31,29],
  DDH:[16,-149,35,34],
  DDRAT:[-63,-135,60,43],
  DRHKA:[-110,110,46,41],
  DKKSM:[36,109,28,25],
  DEEKB:[-85,112,41,37],
  DMLI:[-11,128,61,63],
  DEBO:[-74,-184,44,40],
  DEDME:[44,-226,56,46],
  DHWOB:[-5,-129,151,74]
}
// The Reichstag belongs to the Spree waterfront model, outside the sight builders.
const spree:Pad=[16,131,46,46]
export const reservedSite=(code:string)=>code==='DBHBF'?spree:landmarks[code]
export function onLandmark(code:string,x:number,z:number,r:number){
  if(code==='DMLI'&&x< -57+r&&x> -108-r&&z> -50-r&&z<36+r)return true
  if(code==='DMLI'&&Math.abs(x+39.881)<13+r&&Math.abs(z-52.786)<16.5+r)return true
  if(code==='DMLI'&&Math.abs(x+61)<9+r&&z>20-r&&z<85+r)return true
  if(code==='DEBO'&&z< -99-r*.1&&z> -155-r&&Math.abs(x+74-(z+141)*.85)<9+1.3*r)return true
  if(code==='DMLI'&&x>34-r&&x<125+r&&z>54-r&&z<222+r)return true
  const pad=reservedSite(code)
  return !!pad&&Math.abs(x-pad[0])<pad[2]+r&&Math.abs(z-pad[1])<pad[3]+r
}
