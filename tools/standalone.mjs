// Offline smoke test through the public interface only. No review flag.
import {strict as assert} from 'node:assert'
import {launch,root} from './browser.mjs'
import {join} from 'node:path'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const browser=await launch()
const out=join(root,'review','runs','offline')
mkdirSync(out,{recursive:true})
const errors=[],network=[],results=[]
try{
  const edition='Benelux'
  const file=join(root,'Polderlijn-Benelux.html')
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  page.on('request',r=>{if(/^https?:/i.test(r.url()))network.push(r.url())})
  page.setDefaultTimeout(14000)
  const click=id=>page.locator('[data-action="'+id+'"]:visible').first().click()
  const loaded=async()=>{await page.locator('#boot.out').waitFor({state:'attached'});await page.waitForTimeout(500)}
  const checkMap=async expected=>{
    await click('map')
    await page.waitForFunction(count=>document.querySelector('#info')?.textContent.includes(count+' 座车站'),expected)
  }
  await page.goto(pathToFileURL(file).href)
  await loaded()
  assert.equal(await page.evaluate(()=>typeof window.polder),'undefined')
  assert.match(await page.locator('#info').innerText(),/IC 2731/)
  await page.keyboard.press('Space')
  await click('info')
  await click('boardcurrent')
  const text=await page.locator('.board [data-action="ride-2731"]').first().innerText()
  assert(text.includes('09:04')&&text.includes('4b'),text)
  await page.screenshot({path:join(out,edition+'-board.png')})
  await click('control-ASD')
  const count=await page.locator('.rail-station').innerText()
  assert.match(count,/11 条客运股道/)
  await click('rail-live')
  await page.screenshot({path:join(out,edition+'-live.png')})
  await click('rail-close')
  await page.keyboard.press('Escape')
  await checkMap(1030)
  await click('settings')
  assert.equal(await page.locator('[data-action="area-nl"]').count(),0)
  await click('sample-nl')
  await page.locator('#pa-readout span[lang="nl-NL"]').waitFor({state:'visible'})
  assert.match(await page.locator('#pa-readout').innerText(),/Delft/)
  await click('sample-nl')
  const sounds=await page.evaluate(async()=>{
    let clips=0,blocks=0,seconds=0
    const ctx=new OfflineAudioContext(1,1,12000)
    for(const id of ['nl','vl','fr','de']){
      const {data,index,rate}=await globalThis.__polderPack('pa-'+id)
      const durations=[]
      for(const raw of data){
        const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0))
        const buffer=await ctx.decodeAudioData(bytes.buffer)
        durations.push(buffer.duration);blocks++
      }
      for(const [name,[part,start,len]] of Object.entries(index)){
        if(durations[part]<(start+len)*.01-.025)throw Error('Truncated '+name)
        clips++;seconds+=len*.01/rate
      }
    }
    return {clips,blocks,seconds:Math.round(seconds)}
  })
  assert(sounds.clips>1030&&sounds.blocks>4)
  console.log('All embedded speech blocks decoded:',sounds)
  await page.close()
  results.push({edition,bytes:statSync(file).size,board:text,station:count,sounds})
  console.log('Offline OK',edition,text.replaceAll('\n',' '))
  assert.deepEqual(errors,[])
  assert.deepEqual(network,[])
}finally{
  writeFileSync(join(out,'stats.json'),JSON.stringify({results,errors,network},null,2))
  console.log('Requests to external hosts',network.length,'errors',errors)
  await browser.close()
}
