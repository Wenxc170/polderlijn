import assert from 'node:assert/strict'
import {Crossing,polder,headway,sideStreet} from '../src/core/crossing.ts'
import {planRoad} from '../src/world/roadPlan.ts'

export function crossingTests(test,net,quiet){
  test('polder crossing protects both directions and waits for the tail',()=>{
    const gate=new Crossing(net),e=gate.rail,sim={blocks:new Map()}
    const occupy=(reversed,offset)=>{
      const key=e.blockKey(reversed?e.b:e.a,Math.floor((reversed?e.length-polder.track:polder.track)/e.span))
      sim.blocks.set(key,{link:e,departed:true,reversed,speed:7,trackPos:polder.track+offset,half:28})
      return key
    }
    const a=occupy(false,-223)
    gate.update(sim,0)
    assert(gate.alarm&&!gate.down)
    for(let i=1;i<=5;i++)gate.update(sim,i)
    assert.equal(gate.down,1)
    const b=occupy(true,108)
    sim.blocks.delete(a)
    gate.update(sim,6)
    occupy(true,-34)
    gate.update(sim,7)
    assert(gate.alarm&&gate.down===1,'wheelsets clear but tail still in the crossing')
    sim.blocks.delete(b)
    gate.update(sim,8);gate.update(sim,9)
    assert(gate.alarm&&gate.down>0&&gate.down<1)
    gate.update(sim,11)
    assert(!gate.alarm&&gate.down===0)
    occupy(true,0);gate.update(sim,65)
    assert(gate.down===1,'streaming in beside a passing train')
  })
  test('cars clear the stop line, wait, and merge in gaps after SPR 4731',()=>{
    const sim=quiet(),gate=new Crossing(net)
    const tunnel=net.links.find(e=>e.code===polder.road)
    const flat={dry:()=>true}
    const main=planRoad(net,flat,tunnel).runs.find(r=>r.crossAt!==undefined)
    const side=planRoad(net,flat,gate.rail).runs.find(r=>r.sideAt!==undefined)
    assert(main&&side&&tunnel.isUnderground(polder.at))
    let down=false,passed=false,open=false,stopped=false
    const moving=new Map()
    for(let i=0;i<320*12;i++){
      sim.update(1/12)
      const time=sim.elapsed/3
      gate.update(sim,time)
      const t=sim.running.find(t=>t.link===gate.rail&&Math.abs(t.trackPos-polder.track)<t.half+6)
      if(t){
        assert.equal(gate.down,1)
        passed=true
      }
      down||=gate.down===1
      open||=down&&!gate.alarm
      const cars=[]
      for(const run of [main,side]){
        const {step,start}=run.flow
        const mid=run===main?run.crossAt:run.sideAt
        for(const k of [-1,1]){
          const head=start+k*time*step/headway
          const near=Math.floor((mid-head)/step)
          for(let j=near-6;j<=near+6;j++){
            const raw=head+j*step
            if(run===main){
              const z=gate.distance(raw,mid,k,step/headway,step,time)-mid
              if(t)assert(Math.abs(z)>7.31,'road traffic beneath a train')
              const id=k+'/'+j,prev=moving.get(id)
              if(prev!==undefined&&Math.abs(z)<54){
                assert((z-prev)*k>=-.008,'car ran backwards')
                if(t&&Math.abs(z-prev)<.001)stopped=true
              }
              moving.set(id,z)
              if(Math.abs(z)<33)cars.push({x:-k*1.567,z})
            }else{
              const x=sideStreet(raw,mid,k,step,start)-mid,z=-20.6+k*1.567
              assert(!cars.some(c=>Math.abs(c.x-x)<3.24&&Math.abs(c.z-z)<3.24),'cross traffic')
            }
          }
        }
      }
    }
    assert(passed&&stopped&&open)
  })
}
