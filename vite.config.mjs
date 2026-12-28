export default {
  base:'./',
  // A single offline script includes both timetables, coordinates and Three.js.
  build:{target:'es2022',assetsInlineLimit:8192,chunkSizeWarningLimit:1792,modulePreload:false},
  server:{host:'127.0.0.1'}
}
