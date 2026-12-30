// HTML UTF-8 raw script text, seven bits per byte. Pair any forbidden
// digit with its successor as a two-byte code point. The last digit can
// use tag 7 alone. This excludes HTML delimiters and newline normalization.
const tags=[0,10,13,38,60,62]
export function encode(bytes){
  const out=Buffer.alloc(Math.ceil(bytes.length*8/7)+1)
  let k=0,n=0,bits=0,pending=-1
  const pair=cp=>{out[k++]=0xc0|(cp>>6);out[k++]=0x80|(cp&63)}
  function digit(x){
    if(pending>=0){pair(256+pending*128+x);pending=-1;return}
    pending=tags.indexOf(x)
    if(pending<0)out[k++]=x
  }
  for(const b of bytes){
    n|=b<<bits;bits+=8
    while(bits>=7){digit(n&127);n>>>=7;bits-=7}
  }
  if(bits)digit(n)
  if(pending>=0)pair(256+7*128+tags[pending])
  return out.toString('utf8',0,k)
}

// Serialized as a standalone function in the offline loader.
export function decode(digits,size){
  const illegal=[0,10,13,38,60,62],bin=new Uint8Array(size)
  let k=0,n=0,bits=0
  function add(x){
    n|=x<<bits;bits+=7
    if(bits>=8){bin[k++]=n&255;n>>>=8;bits-=8}
  }
  for(let i=0;i<digits.length;i++){
    const cp=digits.charCodeAt(i)
    if(cp<128){add(cp);continue}
    const tag=(cp-256)>>7
    if(tag>=0&&tag<6)add(illegal[tag])
    else if(tag!==7||i+1!==digits.length)throw Error('Invalid payload')
    add(cp&127)
  }
  if(k!==size||bits===7||n)throw Error('Truncated payload')
  return bin
}
