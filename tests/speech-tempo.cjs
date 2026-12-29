"use strict";
// Force the Web Audio fallback. A lower native playbackRate also lowers pitch.
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const player=fs.readFileSync(require.resolve("../site/letter-practice.js"),"utf8");
function samples(length,hz,channels=1){
  const data=Array.from({length:channels},()=>new Float32Array(length));
  return {length,sampleRate:hz,numberOfChannels:channels,getChannelData:i=>data[i]};
}
let current;
class AudioContext{
  state="running";
  decodeAudioData(){return Promise.resolve(current);}
  createBuffer(c,n,hz){return samples(n,hz,c);}
  createBufferSource(){
    return {playbackRate:{value:1},connect(){},stop(){},start(){
      captured=this;
      queueMicrotask(()=>this.onended());
    }};
  }
}
let captured;
class Audio{
  play(){return Promise.reject(Error("simulate unavailable media element"));}
  pause(){}
}
const window={AudioContext,MalssiYoungWords:{}};
const document={querySelectorAll:()=>[],querySelector:()=>null};
vm.runInNewContext(player,{window,document,Audio,atob,clearTimeout,setTimeout,
  HTMLElement:class {},customElements:{define(){}}});
function play(samples,rate){
  current=samples;
  captured=undefined;
  let starts=0;
  return new Promise((resolve,reject)=>{
    const ok=window.hangulAudio.play(null,"en","testing",{
      clip:"data:audio/mp3;base64,AA==",rate,started:()=>{starts++;},
      ended:()=>resolve({sound:captured.buffer,rate:captured.playbackRate.value,starts}),
      failed:()=>reject(Error("Unable to play"))
    });
    assert(ok);
  });
}
async function main(){
  let cases=0;
  for(const hz of [24000,44100,48000])for(const frequency of [100,177,243,350]){
    const source=samples(Math.round(hz*1.5),hz,2);
    const pcm=source.getChannelData(0);
    for(let j=0;j<pcm.length;j++)pcm[j]=.65*Math.sin(2*Math.PI*frequency*j/hz);
    const copy=pcm.slice();
    const normal=await play(source,1);
    assert.equal(normal.sound,source);
    const slow=await play(source,.76);
    assert.equal(slow.rate,1);
    assert.equal(slow.starts,1);
    assert.equal(slow.sound.length,Math.round(source.length/.76));
    assert.equal(slow.sound.sampleRate,hz);
    assert.deepEqual(pcm,copy);
    let rises=0;
    const x=slow.sound.getChannelData(0);
    for(let j=1;j<x.length;j++){
      if(x[j-1]<=0 && x[j]>0)rises++;
      assert(Number.isFinite(x[j]) && Math.abs(x[j])<=.651);
      assert(Math.abs(x[j]-x[j-1])<.1,"click at sample "+j);
    }
    const estimate=rises*hz/x.length;
    assert(Math.abs(estimate-frequency)<1,"unexpected pitch "+estimate+" vs "+frequency);
    assert(slow.sound.getChannelData(1).every(v=>v===0),"silent track");
    cases++;
  }
  console.log("SPEECH_TEMPO_OK",cases,"fallback measurements at 0.76 speed");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
