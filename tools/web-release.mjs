// Build the same split assets as Pages, mount below /polderlijn/, and
// check actual requests as each language is enabled for the first time.
import assert from 'node:assert/strict'
import {build, preview} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {launch,root} from './browser.mjs'
const out=join(root,'review/runs/web')
const staging=join(root,'.cache/preview13')
mkdirSync(out,{recursive:true})
await build({logLevel:'error',build:{outDir:join(staging,'polderlijn')}})
const server=await preview({build:{outDir:staging},preview:{host:'127.0.0.1',port:0,open:false}})
const {port}=server.httpServer.address()
const url='http://127.0.0.1:'+port+'/polderlijn/'
const errors=[],requests=[],voices=[],results={url,requests,errors,voices}
let browser
try{
  browser=await launch()
  const open=async(fallback=false)=>{
    const page=await browser.newPage({viewport:{width:1280,height:800}})
    page.setDefaultTimeout(14000)
    page.on('pageerror',e=>errors.push(e.stack||String(e)))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    page.on('requestfailed',r=>errors.push(r.url()))
    await page.route('**/*',async route=>{
      const address=route.request().url()
      if(!address.startsWith(url)){errors.push('Unexpected '+address);await route.abort();return}
      const path=address.slice(url.length)
      requests.push(path)
      const v=path.match(/voices-(\w\w)-/)
      if(v)voices.push(v[1])
      await route.continue()
    })
    if(fallback)await page.addInitScript(()=>{
      OfflineAudioContext.prototype.decodeAudioData=async()=>{throw Error('No codec')}
      Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[]}})
    })
    await page.goto(url)
    await page.locator('#boot.out').waitFor({state:'attached'})
    await page.keyboard.press('Space')
    assert.equal(await page.evaluate(()=>typeof window.polder),'undefined')
    await page.locator('[data-action="settings"]').first().click()
    return page
  }
  const page=await open()
  assert(!voices.length,'preloaded voices with sound off')
  const previewSample=async(page,country,lang)=>{
    await page.locator('[data-action="sample-'+country+'"]').click()
    const readout=page.locator('#pa-readout span[lang="'+lang+'"]')
    await readout.waitFor({state:'visible'})
    return readout.innerText()
  }
  assert.match(await previewSample(page,'nl','nl-NL'),/Delft/)
  assert.deepEqual(voices,['nl'])
  assert.match(await previewSample(page,'be','fr-FR'),/Bruxelles-Midi/)
  await page.locator('#pa-readout span[lang="nl-BE"]').waitFor({state:'visible'})
  assert.deepEqual(voices.slice(1).sort(),['fr','vl'])
  assert.match(await previewSample(page,'fr','fr-FR'),/Lille Europe/)
  assert.match(await previewSample(page,'de','de-DE'),/15 Minuten/)
  await page.screenshot({path:join(out,'de.png')})
  assert.match(await previewSample(page,'nl','nl-NL'),/Delft/)
  assert.equal(voices.length,4)
  await page.close()
  results.chunks=voices.slice()
  const fallback=await open(true)
  assert.match(await previewSample(fallback,'de','de-DE'),/15 Minuten/)
  await fallback.locator('[data-action="close"]').first().click()
  await fallback.waitForTimeout(500)
  await fallback.close()
  results.noCodec=true
  assert.deepEqual(errors,[])
  console.log('Pages OK: no voice on startup, lazy banks',results.chunks,'caption-only fallback, no external calls')
}finally{
  writeFileSync(join(out,'stats.json'),JSON.stringify(results,null,2))
  await browser?.close()
  await server.close()
}
