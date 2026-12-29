// Long-press target must stay usable even on a short landscape screen.
// Probe the actual pointer hit area, including any transparent button padding.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch,root} from './browser.mjs'
const game=pathToFileURL(join(root,'Polderlijn-Benelux.html'))
const dir=join(root,'review','runs','cab-fit')
mkdirSync(dir,{recursive:true})
const browser=await launch(),errors=[],report=[]
try{
  const page=await browser.newPage({offline:true,hasTouch:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  await page.goto(game.href)
  const key=page.locator('.cab-keys button')
  await page.locator('.views [data-action=cab]').click()
  await key.waitFor()
  const point=()=>{
    const el=document.querySelector('.cab-keys button')
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    const hit=(i,j)=>el.contains(document.elementFromPoint(i,j))
    let area=0
    for(let w=0;w<=30;w++){
      const steps=[-w,0,w]
      if(!steps.every(dx=>steps.every(dy=>hit(x+dx,y+dy))))break
      area=2*w+1
    }
    const visible=r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
    return {visible,hit:hit(x,y),area,x:Math.round(x),y:Math.round(y),button:[Math.round(r.width),Math.round(r.height)],bottom:Math.round(innerHeight-r.bottom)}
  }
  const sizes=[
    [1440,900],[1366,768],[1280,720],[1024,600],[980,710],[768,1024],[430,932],[390,844],[375,667],
    [360,640],[320,568],[932,430],[844,390],[812,375],[740,360],[667,375],[640,360],[568,320],
    [1024,480],[800,600],[480,800],[320,480],[368,647],[480,320],[500,480],[1080,540],[1000,580],
    [1101,800],[1321,800],[1920,1080],[736,414],[771,540],[665,435],[886,464],[1024,768],[414,896]
  ]
  const touch=await page.context().newCDPSession(page)
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(200)
    const metrics=await page.evaluate(point)
    const size=width+'x'+height
    if(!metrics.hit||metrics.area<43||metrics.bottom<8)console.log(size,metrics)
    if(!metrics.hit||[1440,844,320,568,390,768,667,1024,375,812,480,1321].includes(width))await page.screenshot({path:join(dir,size+'.png')})
    if(metrics.hit){
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:metrics.x,y:metrics.y,id:1}]})
      metrics.pressed=await key.getAttribute('aria-pressed')==='true'
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      metrics.released=await key.getAttribute('aria-pressed')==='false'
    }
    if(!metrics.pressed||!metrics.released)console.log(size,'touch state',metrics.pressed,metrics.released)
    report.push({width,height,...metrics})
  }
  writeFileSync(join(dir,'report.json'),JSON.stringify({report,errors},null,2))
  assert.deepEqual(errors,[])
  assert(report.every(r=>r.visible&&r.hit&&r.area>=43&&r.pressed&&r.released),'cab horn target too small or blocked')
  console.log(report.length,'cab sizes passed, minimum height',Math.min(...report.map(r=>r.button[1])),'bottom gap',Math.min(...report.map(r=>r.bottom)))
}finally{await browser.close()}
