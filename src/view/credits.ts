import {fieldNC} from '../core/announcements.ts'

export function recordings(){
  const link=(url:string,label:string)=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${label}</a>`
  const sound=(by:string,n:number,title:string)=>link('https://freesound.org/people/'+by+'/sounds/'+n+'/',title+' · '+by)
  const cc=(name:string,path:string)=>link('https://creativecommons.org/'+path+'/',(name[0]==='0'?'CC':'CC ')+name)
  const nc=fieldNC?`<p>${cc('BY-NC 3.0','licenses/by-nc/3.0')} · 仅非商业使用<br>
    ${sound('lex1975',115865,'NS Sprinter · Rotterdam Centraal')}<br>
    ${sound('lex1975',115866,'NS Sprinter · Rotterdam Blaak')}<br>
    ${sound('lex1975',113805,'NS Sprinter · Capelle Schollevaar')}<br>
    ${sound('pievarino',483629,'SNCF annonce arrêt train inopiné')}<br>
    ${sound('pievarino',483628,'SNCF TER Paris Nord Beauvais')}</p>`:''
  return `<details class="recordings subnote"><summary>铁路现场录音与许可</summary>
    <p>站台广播和德语车内广播都用合成语音，每句话由同一个声音读完。现场录音经过剪辑、降噪、变速、音量调整和 Opus 转码。法铁四下提示为自制的同音脉冲。</p>
    <p>${cc('BY 3.0','licenses/by/3.0')}<br>
    ${sound('finalCrystine',176248,'Train ambience')}<br>
    ${sound('uair01',57771,'ding_dong_ding.wav')}</p>
    <p>${cc('0 1.0','publicdomain/zero/1.0')}<br>
    ${sound('LG',718032,'Duisburg station announcement ding dong')}<br>
    ${sound('Sadiquecat',751825,'SNCF train door opening')}</p>${nc}</details>`
}
