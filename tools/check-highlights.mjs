// Verify that the offline guide works without a server, including media.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch,root} from './browser.mjs'
const file=pathToFileURL(join(root,'review','Highlights-1.3.html'))
const out=join(root,'review','runs','highlights'),errors=[]
mkdirSync(out,{recursive:true})
const browser=await launch()
try{
  for(const [width,height] of [[1440,900],[1080,780],[390,844],[320,690]]){
    const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:width<500})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160))})
    p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url().slice(0,120))})
    p.setDefaultTimeout(6500)
    await p.goto(file.href)
    const click=s=>p.locator(s).click()
    const shot=(name)=>p.screenshot({path:join(out,width+'-'+name+'.png'),fullPage:true})
    const wait=()=>p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
    await wait()
    await shot('start')
    if(width===1440&&process.argv.includes('--sheet')){
      // One compact, shareable contact sheet of the same pairs as the slider.
      await p.evaluate(async()=>{
        const box=document.createElement('section')
        box.id='contact'
        box.style.cssText='position:absolute;z-index:5;top:0;left:0;width:1440px;display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#fff'
        document.body.append(box)
        for(const [index,name] of [[1,'Maastricht'],[0,'Zaltbommel · A2']]){
          const tile=pics[index]
          for(const current of [false,true]){
            const frame=document.createElement('div'),caption=document.createElement('b')
            const img=new Image()
            img.src=current?tile.after:tile.before
            frame.style.cssText='position:relative'
            img.style.cssText='display:block;width:100%'
            caption.className=current?'label now':'label'
            caption.style.cssText='font:650 18px "Segoe UI","Microsoft YaHei",sans-serif;padding:6px 12px'
            caption.textContent=current?'1.3　更新后':'1.2　更新前　/　'+name
            frame.append(img,caption)
            box.append(frame)
          }
        }
        await Promise.all([...box.querySelectorAll('img')].map(i=>i.decode()))
      })
      const layout=p.locator('#contact')
      await layout.screenshot({path:join(root,'review','Roads-1.3.jpg'),type:'jpeg',quality:93})
      await layout.evaluate(e=>e.remove())
    }
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'horizontal overflow at '+width)
    const count=await p.locator('#choices button').count()
    assert.equal(count,8)
    const sizes=new Set()
    for(let i=0;i<count;i++){
      await p.locator('#choices button').nth(i).click()
      await wait()
      sizes.add(await p.locator('h1').innerText())
    }
    assert.equal(sizes.size,count)
    await p.locator('#choices button').nth(1).click()
    await p.locator('#slide').press('End')
    assert.equal(await p.locator('#slide').inputValue(),'100')
    await p.locator('#slide').press('Home')
    assert.equal(await p.locator('#slide').inputValue(),'0')
    if(width===1440){
      const r=await p.locator('#slide').boundingBox()
      await p.mouse.move(r.x+9,r.y+15);await p.mouse.down()
      await p.mouse.move(r.x+.42*r.width,r.y+r.height*.6,{steps:10})
      await p.mouse.up()
      assert(Math.abs(Number(await p.locator('#slide').inputValue())-42)<2)
    }
    for(const zone of ['cabin','station']){
      await click('#'+zone)
      for(const n of width===1440?[0,1,2,3]:[1]){
        const btn='.item[data-i="'+n+'"]'
        await click(btn)
        await p.waitForFunction(()=>!player.paused&&player.currentTime>.08)
        assert.equal(await p.locator(btn).getAttribute('aria-pressed'),'true')
        if(n===1){await shot(zone);assert.equal(await p.locator('#lines p').count(),2)}
        await click(btn)
        assert(await p.locator('audio').evaluate(a=>a.paused))
      }
    }
    await click('#horn')
    await p.waitForFunction(()=>!player.paused&&player.currentTime>.1)
    await click('#record')
    await p.waitForFunction(()=>!film.paused&&film.currentTime>.05&&player.paused)
    const duration=await p.locator('video').evaluate(v=>{const d=v.duration;v.currentTime=14.6;return d})
    assert(duration>22&&duration<26)
    await p.waitForFunction(()=>!film.seeking)
    await shot('movie')
    await click('#photos')
    assert(await p.locator('video').evaluate(v=>v.paused&&v.hidden))
    console.log('Guide OK',width,await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]))
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
