'use strict';
/** @param {any} wx */
export function createMusic(wx) {
  let ready=false, foreground=true, interrupted=false, playing=false, starting=false, disposed=false;
  let audio;
  const listen=(api,cb)=>{try{if(typeof api==='function')api.call(wx,cb);}catch(_){}};
  function reset(){playing=starting=false;}
  function pause(){reset();try{audio?.pause();}catch(_){}}
  function canPlay(){return ready&&foreground&&!interrupted&&!disposed;}
  function resume(retry=false){
    if(!audio||!canPlay()||playing||(!retry&&starting))return;
    starting=true;try{audio.play();}catch(_){reset();}
  }
  try {
    audio=wx.createInnerAudioContext?.();
    if(audio){
      audio.onPlay?.(()=>{if(canPlay()){playing=true;starting=false;}else pause();});
      audio.onPause?.(reset);audio.onStop?.(reset);audio.onError?.(reset);
      audio.loop=true;audio.src='winter-night.wav';
    }
  }catch(_){try{audio?.destroy();}catch(_){} audio=undefined;}
  listen(wx.onHide,()=>{foreground=false;pause();});
  listen(wx.onShow,()=>{foreground=true;resume();});
  listen(wx.onAudioInterruptionBegin,()=>{interrupted=true;pause();});
  listen(wx.onAudioInterruptionEnd,()=>{interrupted=false;resume();});
  return {
    sceneReady(){if(!ready){ready=true;resume();}},
    firstTouch(){resume(true);},
    dispose(){disposed=true;pause();try{audio?.destroy();}catch(_){} audio=undefined;}
  };
}
