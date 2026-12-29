"""Optional offline preprocessing of the checked-in speech bank.
Run node tools/voice-script.mjs first. See SOURCES.md for data and models.
No speech engine, service or Python runtime is shipped with the game.
"""
from pathlib import Path
import base64
import json
import os
import re
import subprocess
import sys
import time

sys.path.insert(0, '.cache/pa-build')
import imageio_ffmpeg
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig
from scipy.signal import butter, sosfilt, resample_poly

root=Path('.cache/voices')
script=json.loads((root/'script.json').read_text(encoding='utf8'))
models=dict(nl='nl_NL-pim',vl='nl_BE-nathalie',fr='fr_FR-siwis',de='de_DE-thorsten')
rates=dict(nl=.87,vl=.95,fr=.99,de=.99)
# Offline audio is indexed in 10 ms frames. Keep short gaps around each
# marker so Opus prediction and re-sampling cannot spill into adjacent cues.
def create():
    # Insertions into the script should not change every existing reading.
    saved={t.read_text(encoding='utf8'):t.with_suffix('.npy').read_bytes()
           for t in root.glob('*.txt') if t.with_suffix('.npy').exists()}
    for voice,model in models.items():
        start=time.time()
        engine=PiperVoice.load('.cache/'+model+'-medium.onnx')
        for i,(key,(v,text)) in enumerate(script.items()):
            if v!=voice:continue
            file=root/(str(i)+'.npy')
            tag=file.with_suffix('.txt')
            if file.exists() and tag.exists() and tag.read_text(encoding='utf8')==v+text:continue
            if v+text in saved:
                file.write_bytes(saved[v+text]);tag.write_text(v+text,encoding='utf8')
                continue
            config=SynthesisConfig(length_scale=rates[voice],noise_scale=.44,noise_w_scale=.29)
            a=np.concatenate([chunk.audio_float_array for chunk in engine.synthesize(text,config)])
            a=sosfilt(butter(3,[105,4650],btype='bandpass',fs=22050,output='sos'),a)
            # Crop on RMS rather than a noisy single sample.
            power=np.sqrt(np.mean(a[:(len(a)//110)*110].reshape(-1,110)**2,axis=1))
            idx=np.flatnonzero(power>max(power)*.026)
            a=a[max(0,idx[0]*110-640):(idx[-1]+1)*110+820]
            a=a*.147/max(.01,np.sqrt(np.mean(a*a)))
            a=np.tanh(a*1.2)
            a[:160]*=np.linspace(0,1,160);a[-240:]*=np.linspace(1,0,240)
            np.save(file,a.astype('float32'));tag.write_text(v+text,encoding='utf8')
        print(model,round(time.time()-start,2),'s',flush=True)

def encode(group,speed,bitrate):
    data=[];index={}
    part=[];frames=0
    quality=bitrate
    ff=imageio_ffmpeg.get_ffmpeg_exe()
    # Play slightly slower than the encoded stream to fit the full station
    # inventory in a portable HTML. No pitch change after decoding.
    def pack():
        nonlocal part,frames
        if not part:return
        buf=(np.concatenate(part)*32000).astype('<i2').tobytes()
        encoded=subprocess.run([ff,'-loglevel','error','-f','s16le','-ar','12000','-ac','1','-i','pipe:0',
            '-map_metadata','-1','-c:a','libopus','-b:a',str(quality),'-application','voip',
            '-frame_duration','60','-vbr','constrained','-f','ogg','pipe:1'],input=buf,stdout=subprocess.PIPE,check=True).stdout
        data.append(base64.b64encode(encoded).decode('ascii'))
        part=[];frames=0
    def frequent(key):
        return bool(re.fullmatch(r'\w\w:(?:[a-z0-9]+|DT|BFBMZ|FLE|DAH|ASD|UT|AMST|RTD|GVC|BFBCL|BFBN|BFL|BFN|LUX)',key))
    for i,(key,(voice,text)) in sorted(enumerate(script.items()),key=lambda it:not frequent(it[1][0])):
        if voice!=group:continue
        target=bitrate+3400 if frequent(key) else bitrate
        if frames>1670 or target!=quality:pack()
        quality=target
        a=np.load(root/(str(i)+'.npy'))
        # speed is expressed as the sample rate we want before packing.
        a=resample_poly(a,speed,22050)
        end=frames*120+len(a)
        index[key]=[len(data),frames,(len(a)+119)//120]
        frames=(end+119)//120+3
        part.extend((a,np.zeros(frames*120-end)))
    pack()
    dest=Path('src/data/voices-'+group+'.json')
    dest.write_text(json.dumps(dict(rate=speed/12000,index=index,data=data),ensure_ascii=False,separators=(',',':')),encoding='utf8')
    seconds=sum(e[2] for e in index.values())/100*12000/speed
    print(len(data),'shards',len(index),'cues',int(seconds),'s',dest.stat().st_size,'bytes')
if __name__=='__main__':
    if '--pack' not in sys.argv:create()
    for group in models:encode(group,int(os.environ.get('PA_RATE','9360')),int(os.environ.get('PA_BITS','7400')))
