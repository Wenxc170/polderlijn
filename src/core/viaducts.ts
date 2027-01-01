import fitted from '../data/grade-profiles.json' with {type:'json'}
import evidence from '../data/raised-sites.json' with {type:'json'}
import dutchDecks from '../data/decks-nl.json' with {type:'json'}
import type {Station,Link,PathPoint} from './network.ts'
import {terrain,smooth,mix} from './math.ts'

// Height is in model space, measured from the plaza to the running rail.
// DB sites are screened from EÜ road crossings, excluding passenger-only
// subways. These are candidates, never an override for a known section.
// The second pair in these DB corridors is a separate surface railway,
// not a tunnel. Keep the simulated service bank but lay it beside the first.
export const parallelLines=new Set(('DADF DAHST DASST DABTS DBBOS DBFFO DBGB DBLI DBNPL DBSAL DBWED DBYOR DTSC DFFW').split(' '))
export const ringBridges=new Set(['DBOK','DBPAF','DBSGR','DBWKR'])
// Projected viaduct centres from ProRail, reduced at build time to
// station codes. Exclude the dedicated structures and road underpasses.
const nlOverpass=new Set(dutchDecks)
const lowSites=new Set(['ASS','DVD','ASDM','ED','BHV','DMN','ZLSH','AVAT','KMA','EGHM'])
// Belgian rail bridges were consulted for site selection only (©
// OpenStreetMap contributors, https://www.openstreetmap.org/copyright).
// The rendering uses the station datum; no external ways or nodes.
const beBanks=new Set('BBUDA BFOST BMOE BGBB BFHI BGKA BFTS BLFG BFRO'.split(' '))
const roadBridges=new Set(evidence)
const raised=new Set((
 'DTCP RTD SDM RTN RTA RLB ASA ASDL ASDZ ASHD ASSP RAI ALM ALMP ALMM AMPO ALMB '+
 'LEDN LDL GV GVMW LAA AHP UTZL UTO UTVR UTLR UTT EHS EHST EHV TB HLM BD NMD HAD WT '+
 'BFGSP BFGDM BFUGE BFR BFRSP BFBMZ BFBN BFVV BFSN BFCV BLB BLNK BFM BFBCK BFLK BFRL BFD BFHL BANDL BGAR '+
 'DADF DAHST DASST DBYOR DKK DKKDT DKKHR DDFS DDM DEE DHH DEBO DEDO DEDDP DFMT DKKR DEDW DEDMB DEDST DNF DKM DRM DHB XATSG'
).split(' '))
const except=new Set(('DTS DTSMI DFF DFFGA DFFS DMH DHHB DML DMP DMOP DNN DKD DAK DDH DDSTH DDPL DRK DRMKA DBBOS '+
 'DKFKB DKDFF DTFFL DALB DFFLF DFFLU DBFBB DMFHM DHGV DBPAF DBWED DBWH DBJUF DKKW').split(' '))

export function elevate(stations:Station[]){
  for(const st of stations){
    if(ringBridges.has(st.code)&&st.lower){
      st.lower.deck=3
      st.lower.y=st.ground+12.24
      st.y=st.ground+1.06
      continue
    }
    if((st.code==='DFFW'||st.code==='DABTS')&&st.lower){
      // Frankfurt West S-Bahn high platform and Berliner Tor (Bergedorf).
      const group=st.code==='DABTS'?st:st.lower
      group.deck=2
      group.y=st.ground+7.19
      continue
    }
    // On the Berlin Stadtbahn the original arch level is already set.
    // Substitute a perforated floor for the old solid ballast at stops.
    if(st.country==='DE'&&st.onArches&&!st.lower?.below&&!st.tunnel&&st.code!=='DBHBF'){
      for(const bank of st.groups)if(bank.y===st.y)bank.deck=2
      continue
    }
    if(st.tunnel||st.onArches||st.raisedConcourse||st.crossingDeck||st.munichWest||st.streetStop)continue
    const explicit=st.centreIsland||raised.has(st.code)
    if(!explicit){
      const supported=st.country==='DE'?roadBridges.has(st.code)&&!except.has(st.code)&&st.rank<2:
        st.country==='NL'?nlOverpass.has(st.code)&&!lowSites.has(st.code):
        st.country==='BE'&&beBanks.has(st.code)
      if(!supported||st.lower||st.wing||st.edges.some(e=>e.mode==='single'&&e.length<234))continue
    }
    // Span short urban sections. Use an embankment with a pedestrian
    // opening for an isolated rural crossing rather than a full arcade.
    const h=st.centreIsland?5.63:st.code==='DTCP'?5.85:st.code==='RTD'?7.18:explicit||st.urban?6.48:5.89
    for(const group of st.groups){
      if(group.tunnel||group!==st&&!group.annex)continue
      group.deck=explicit||st.urban?2:1
      group.y=st.ground+h
    }
  }
}
export function approachDeck(e:Link,pts:PathPoint[]){
  const a=e.floorA,b=e.floorB,L=e.length
  if(!a.deck&&!b.deck||a.tunnel||b.tunnel||e.hohenzollern)return
  const across=!!(a.deck&&b.deck&&L<1170&&!e.tunnels.length)
  const run=Math.min(L-61,Math.max(169,Math.min(401,L*.52)))
  const high=a.deck===3||b.deck===3
  for(const p of pts){
    const d=p.s,v=L-d
    if(across){
      const base=terrain(p.x,p.z)+mix(a.y-a.ground,b.y-b.ground,smooth(62,L-62,d))
      p.y=Math.max(p.y,mix(mix(a.y,base,smooth(67,159,d)),b.y,smooth(159,67,v)))
    }else{
      for(const st of [a,b]){
        if(!st.deck)continue
        const u=st===a?d:v,level=st.y-st.ground
        const bank=mix(st.y,terrain(p.x,p.z)+level,smooth(75,244,u))
        p.y=Math.max(p.y,bank-(level-1.06)*smooth(92,high?Math.min(L-58,359):run,u))
      }
    }
  }
  if(across)e.flyovers.push([50,L-50])
  else for(const st of [a,b]){
    if(!st.deck)continue
    const d=st.deck===3?Math.min(L-60,276):Math.max(91,run*(st.deck===2?.68:.45))
    e.flyovers.push(st===a?[50,d]:[L-d,L-50])
  }
}

const profiles=fitted as unknown as Record<string,[number,...number[][]]>
export function applyGrades(e:Link,pts:PathPoint[]){
  const a=e.floorA,b=e.floorB
  const key=a.code+a.bankSuffix+'~'+b.code+b.bankSuffix,profile=profiles[key]
  // A changed alignment invalidates its old chainage. Do not copy the
  // heights of a previous geometry to a newly generated approach.
  if(!profile||profile[0]!==Math.round(e.length*10))return
  for(let n=1;n<profile.length;n++){
    const row=profile[n] as number[]
    let i=2
    for(const p of pts){
      const s=p.s*100
      if(s<row[0]-.01||s>row[row.length-2]+.01)continue
      while(i<row.length-2&&s>row[i])i+=2
      p.y=mix(row[i-1],row[i+1],(s-row[i-2])/(row[i]-row[i-2]||1))*.01
    }
  }
  // A new span must be open beneath the tracks. Conversely an at-grade
  // shared turnout must not retain the old viaduct's walls and columns.
  e.flyovers.length=0
  let start=-1
  for(const p of pts){
    const end=e.length-p.s
    const raised=p.y-terrain(p.x,p.z)>3.13&&p.s>=48&&end>=48
    if(raised&&start<0)start=Math.max(49,p.s-4)
    if(start>=0&&!raised){
      const to=Math.min(e.length-49,p.s-3)
      if(to>start+3)e.flyovers.push([start,to])
      start=-1
    }
  }
}
