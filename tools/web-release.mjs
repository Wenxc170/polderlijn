// Build the same split assets as Pages, mount below /polderlijn/, and
// check actual requests as each language is enabled for the first time.
import assert from 'node:assert/strict'
import {build, preview} from 'vite'
import {mkdirSync,writeFileSync,readdirSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {launch,root} from './browser.mjs'
const nc=process.env.POLDER_NO_NC!=='1'
const out=join(root,process.env.PA_REVIEW_OUT||'review/runs',nc?'web':'web-noNC')
const staging=join(root,process.env.PA_REVIEW_OUT||'.cache',nc?'preview20':'preview20-noNC')
mkdirSync(out,{recursive:true})
await build({logLevel:'error',build:{outDir:join(staging,'polderlijn')}})
const assets=join(staging,'polderlijn','assets')
const files=readdirSync(assets).filter(f=>/^voices-\w\w[.-]/.test(f))
const binary=files.some(f=>f.endsWith('.bin'))
const present=files.filter(f=>f.endsWith(binary?'.bin':'.js')).map(f=>f.slice(7,9)).sort()
if(binary)for(const file of files.filter(f=>f.endsWith('.js')))assert(statSync(join(assets,file)).size<2048,file+' embeds duplicate voice data')
const benelux=['de','du','fr','fx',...(nc?['nc']:[]),'nl','vl']
const germany=Array.from('0123456789abcdefp',s=>'g'+s)
assert.deepEqual(present,[...benelux,...germany].sort())
const server=await preview({build:{outDir:staging},preview:{host:'127.0.0.1',port:0,open:false}})
const {port}=server.httpServer.address()
const url='http://127.0.0.1:'+port+'/polderlijn/'
const errors=[],requests=[],voices=[],results={url,present,requests,errors,voices,binary}
let browser
try{
  browser=await launch()
  const open=async(fallback=false,region='')=>{
    const page=await browser.newPage({viewport:{width:1280,height:800}})
    page.setDefaultTimeout(35000)
    page.on('pageerror',e=>errors.push(e.stack||String(e)))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    page.on('requestfailed',r=>errors.push(r.url()))
    await page.route('**/*',async route=>{
      const address=route.request().url()
      if(!address.startsWith(url)){errors.push('Unexpected '+address);await route.abort();return}
      const path=address.slice(url.length)
      requests.push(path)
      const v=path.match(/voices-(\w\w)[.-]/)
      if(v&&path.endsWith(binary?'.bin':'.js'))voices.push(v[1])
      await route.continue()
    })
    if(fallback)await page.addInitScript(()=>{
      window.decodeFailures=0
      OfflineAudioContext.prototype.decodeAudioData=async()=>{window.decodeFailures++;throw Error('No codec')}
      Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[]}})
    })
    else await page.addInitScript(()=>{
      const decode=OfflineAudioContext.prototype.decodeAudioData
      window.decoded=0
      OfflineAudioContext.prototype.decodeAudioData=async function(bytes){
        const result=await decode.call(this,bytes)
        if(result.duration>0)window.decoded++
        return result
      }
    })
    await page.goto(url+(region?'?region='+region:''))
    await page.locator('#boot.out').waitFor({state:'attached'}).catch(e=>{throw errors.length?Error(errors.join('\n')):e})
    await page.keyboard.press('Space')
    assert.equal(await page.evaluate(()=>typeof window.polder),'undefined')
    assert.equal(await page.locator('[data-action^="sample-"],#pa-readout').count(),0)
    await page.keyboard.press('Escape')
    return page
  }
  const europe=await open()
  assert(!voices.length,'preloaded voices with sound off')
  const read=async(page,language,zone)=>{
    const readout=page.locator('#broadcast[data-zone="'+zone+'"] span[lang="'+language+'"]')
    await readout.waitFor({state:'visible'})
    await page.waitForTimeout(650)
    return readout.innerText()
  }
  await europe.keyboard.press('l')
  await europe.locator('[data-action="limits"]').click()
  // Map controls are refreshed by the next render, after the click.
  await europe.waitForFunction(()=>document.querySelector('#line-filter')?.value==='speed')
  await europe.locator('[data-action="area-benelux"]').click()
  await europe.locator('[data-action="area-benelux"][aria-pressed="true"]').waitFor({state:'visible'})
  assert.equal(await europe.locator('.map-area [aria-pressed="true"]').innerText(),'比荷卢')
  await europe.waitForTimeout(1800)
  await europe.screenshot({path:join(out,'speed-map.png')})
  results.speedMap=await europe.locator('.speed-tools').innerText()
  assert.doesNotMatch(results.speedMap,/HSL-Zuid/)
  assert.equal(voices.length,0)
  await europe.keyboard.press('Escape')
  await europe.keyboard.press('3')
  await europe.keyboard.press('Space')
  results.de=await read(europe,'de-DE','cabin')
  assert(voices.some(q=>/^g[0-9a-f]$/.test(q)))
  assert(voices.includes('de'))
  await europe.waitForFunction(()=>window.decoded>=2)
  results.germanChunks=voices.splice(0)
  assert(results.germanChunks.length<germany.length)
  await europe.close()
  const page=await open(false,'benelux')
  const seat=async page=>{
    await page.keyboard.press('3')
    await page.keyboard.press('Space')
    assert.match(await read(page,'nl-NL','cabin'),/Amsterdam Amstel/)
  }
  await seat(page)
  assert.deepEqual(voices.slice().sort(),['du','fx','nl'])
  await page.waitForFunction(()=>window.decoded>=3)
  const decoded=await page.evaluate(()=>window.decoded)
  await page.keyboard.press('n')
  assert.match(await read(page,'nl-NL','cabin'),/Amsterdam Amstel/)
  assert.equal(await page.evaluate(()=>window.decoded),decoded,'replay must reuse the decoded buffers')
  assert.deepEqual(voices.slice().sort(),['du','fx','nl'],'replay must not refetch banks')
  for(const [code,lang] of [['BFBMZ','fr-FR'],['BFGSP','nl-BE'],['DAH','de-DE'],['FLE','fr-FR'],['DT','nl-NL']]){
    await page.keyboard.press('/')
    await page.locator('#network-search').fill(code)
    await page.locator('[data-action="visit-'+code+'"]').first().click()
    await page.keyboard.press('p')
    const call=await read(page,lang,'platform')
    assert(call&&!/\b(voie|spoor|Gleis)\b/i.test(call),call)
    if(code==='BFBMZ')assert(await read(page,'nl-BE','platform'))
    await page.screenshot({path:join(out,code+'.png')})
  }
  assert.deepEqual(voices.slice().sort(),benelux.filter(v=>v!=='nc'))
  await page.close()
  results.chunks=voices.slice()
  voices.length=0
  const fallback=await open(true,'benelux')
  await fallback.addStyleTag({content:'#broadcast,#broadcast *{font-family:"Unavailable PA Font",sans-serif!important}'})
  await seat(fallback)
  await fallback.waitForFunction(()=>window.decodeFailures>=3)
  await fallback.keyboard.press('m')
  await fallback.locator('#broadcast').waitFor({state:'hidden'})
  await fallback.keyboard.press('2')
  await fallback.keyboard.press('n')
  const started=Date.now()
  const line=await read(fallback,'nl-NL','platform')
  assert.match(line,/^Dames en heren, de Intercity naar Maastricht (vertrekt zo meteen|staat voor u klaar)\.$/)
  await fallback.setViewportSize({width:390,height:844})
  const box=await fallback.locator('#broadcast').evaluate(el=>{
    const b=el.getBoundingClientRect()
    return {left:b.left,right:b.right,overflow:el.scrollWidth>el.clientWidth}
  })
  assert(box.left>=0&&box.right<=390&&!box.overflow,'fallback caption clipped on a narrow screen')
  await fallback.screenshot({path:join(out,'fallback.png')})
  await fallback.locator('#broadcast').waitFor({state:'hidden'})
  const duration=Date.now()-started
  assert(duration>=2900,'the unavailable codec must not cut the caption short')
  assert.deepEqual(voices.slice().sort(),['du','fx','nl'],'codec failure must not refetch banks')
  results.caption={line,duration,box,failures:await fallback.evaluate(()=>window.decodeFailures)}
  await fallback.close()
  results.noCodec=true
  assert.deepEqual(errors,[])
  console.log('Pages OK: no voice on startup, lazy banks',results.chunks,'caption-only fallback, no external calls')
}finally{
  writeFileSync(join(out,'stats.json'),JSON.stringify(results,null,2))
  await browser?.close()
  await server.close()
}
