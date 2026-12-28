import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
export const root = fileURLToPath(new URL('..',import.meta.url))
export async function launch() {
  const executablePath = [process.env.CHROME_PATH,
    ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).flatMap(p=>['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'].map(x=>join(p,x))),
    '/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].find(p=>p && existsSync(p))
  return chromium.launch({executablePath, headless:true, args:['--disable-background-timer-throttling',
    '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-webgl',
    ...(process.env.SOFTWARE_GL ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : [])]})
}
export async function checkGL(page) {
  return page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    if(!gl) return 'No WebGL2'
    const r=gl.getExtension('WEBGL_debug_renderer_info')
    const gpu=gl.getParameter(r?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return gpu
  })
}
if(process.argv[1] === fileURLToPath(import.meta.url)) {
  const b=await launch()
  try {console.log(b.version(), await checkGL(await b.newPage()))}
  finally {await b.close()}
}
