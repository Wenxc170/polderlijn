import {voiceAssets} from './tools/voices-pack.mjs'
import {regionalAssets} from './tools/repack-data.mjs'
import {pruneShaders} from './tools/shader-build.mjs'

export default {
  plugins:[voiceAssets(),regionalAssets(),pruneShaders()],
  base:'./',
  define:{__FIELD_NC__:JSON.stringify(process.env.POLDER_NO_NC!=='1')},
  // A single offline script includes both timetables, coordinates and Three.js.
  build:{target:'es2022',assetsInlineLimit:8192,chunkSizeWarningLimit:1792,modulePreload:false},
  server:{host:'127.0.0.1'}
}
