// Short connecting curves between arms of a junction. A route graph built
// from calls alone can send a non-stop working into the throat and back
// out of the *same* end of a station. Model that path as a direct chord.
// On existing parallel branches use the existing track and its interlocking.
export const chords:Record<string,[string,string]>={
  DZ67FH:['DZ2UE0','DZ1V44'], DZ2MVP:['DZ9YC7','DZD31N'], // adjacent Stadtbahn platforms
  DBOK:['DBWRS','DBTP'], DBBOS:['DBSAL','DBGB'], // Berlin S9 / Nordkreuz
  D04440:['QJ115','DKNAK'], QJ164:['DRMSM','DRMN'], DHEBG:['QJ088','DUAR'],
  DEMRY:['QJ043','QJ053'], QJ060:['QJ068','DFGL'], DFFW:['DFRH','DFFME'],
  DKKDT:['DKKTR','DKKBH'], DKKHR:['DKKW','DKKER'], DMRO:['QJ133','DMRA'],
  DAH:['BREG','DKASZ'], DESIE:['DERUD','DESW'], DEBRW:['DZD3B7','DEOLS'],
  BLVR:['BFMN','BFFM'], BFBNL:['BFZA','BLEM'], BFGSP:['BFKR','BFUGE'],
  BLVRS:['BLBQ','BLVR'], ASS:['ZD','ASDL'],
  DRAP:['DRR','DRLT'] // Appenweier north curve to Kehl
}
