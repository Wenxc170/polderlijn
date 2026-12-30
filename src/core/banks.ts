// Each alignment lists only the nodes which change platform group.
// i is the second group (often a tunnel), ~i the first surface wing.
// A separate range keeps the second wing distinct without inflating
// every node of every ordinary route into a pair of numbers.
export const outerIndex=4096
export function bankAt(levels:number[],i:number){
  return levels.includes(i)?1:levels.includes(~i)?2:levels.includes(outerIndex+i)?3:0
}
// Each track group has two mask bits, one for each end of the link.
export function bankMask(levels:number[],a:number,b:number){
  const start=bankAt(levels,a),end=bankAt(levels,b)
  return (start?1<<(2*start-2):0)|(end?1<<(2*end-1):0)
}

