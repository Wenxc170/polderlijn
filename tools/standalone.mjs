// Offline smoke test through the public interface only. No review flag.
import {strict as assert} from 'node:assert'
import {launch,root} from './browser.mjs'
import {join} from 'node:path'
import {mkdirSync,writeFileSync,statSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const browser=await launch()
const nc=process.env.POLDER_NO_NC!=='1'
const out=join(root,'review','runs',nc?'offline':'offline-noNC')
mkdirSync(out,{recursive:true})
const errors=[],network=[],results=[]
try{
  const edition=nc?'Europa':'Europa-noNC'
  const file=process.env.POLDER_FILE||join(root,'dist','index.html')
  const bytes=statSync(file).size
  assert(bytes<10*1024**2,'Standalone exceeds 10 MiB')
  const url=pathToFileURL(file).href
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  page.on('request',r=>{if(/^https?:/i.test(r.url()))network.push(r.url())})
  page.setDefaultTimeout(25000)
  const click=id=>page.locator('[data-action="'+id+'"]:visible').first().click()
  const loaded=async()=>{await page.locator('#boot.out').waitFor({state:'attached'});await page.waitForTimeout(500)}
  const checkMap=async expected=>{
    await click('map')
    await page.waitForFunction(count=>document.querySelector('#info')?.textContent.includes(count+' 座车站'),expected)
  }
  for(const [name,expected] of [['europe',7209],['nl',398]]){
    await page.goto(url+(name==='europe'?'':'?region='+name))
    await loaded()
    assert.equal(await page.evaluate(()=>typeof window.polder),'undefined')
    await page.keyboard.press('Space')
    await page.keyboard.press('Escape')
    await checkMap(expected)
    const title=await page.locator('#info').innerText()
    await page.screenshot({path:join(out,edition+'-'+name+'.png')})
    results.push({name,title})
    console.log(name,title.replaceAll('\n',' '))
  }
  await page.goto(url+'?region=benelux')
  await loaded()
  assert.equal(await page.locator('[data-pack="pa-nc"]').count(),nc?1:0)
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
  assert.equal(await page.locator('[data-action^="sample-"],[data-action^="demo-"],#pa-readout').count(),0)
  await page.screenshot({path:join(out,edition+'-settings.png')})
  await click('close')
  await click('home')
  await page.keyboard.press('3')
  await page.keyboard.press('Space')
  await page.locator('#broadcast span[lang="nl-NL"]').waitFor({state:'visible'})
  assert.match(await page.locator('#broadcast').innerText(),/Amsterdam Amstel/)
  await page.keyboard.press('m')
  await page.locator('#broadcast').waitFor({state:'hidden'})
  await page.keyboard.press('2')
  await page.waitForTimeout(800)
  assert(!await page.locator('#broadcast').isVisible())
  await page.keyboard.press('n')
  await page.locator('#broadcast[data-zone="platform"]').waitFor({state:'visible'})
  const spoken=await page.locator('#broadcast span').innerText()
  assert.match(spoken,/^Dames en heren, de Intercity naar Maastricht (vertrekt zo meteen|staat voor u klaar)\.$/)
  await page.keyboard.press('m')
  const {standaloneVoice}=await import('./standalone-voice.mjs')
  const sounds=await standaloneVoice(page,nc,process.argv.includes('--full'))
  assert.equal(sounds.banks,sounds.full?(nc?24:23):(nc?10:9))
  assert(sounds.blocks>=sounds.banks&&sounds.clips>=sounds.blocks)
  console.log('Embedded speech check',sounds)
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
