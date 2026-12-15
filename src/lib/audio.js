/* Efek suara disintesis dengan WebAudio, tanpa berkas. Mati sampai tombol ditekan. */
export function createAudio() {
  let ctx = null, on = false, master, noiseBuf, engineFilter, engineGain, hum, humGain;

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = last * .6 + (Math.random() * 2 - 1) * .4; d[i] = last * 1.6; }
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 300;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    src.connect(engineFilter); engineFilter.connect(engineGain); engineGain.connect(master); src.start();
    hum = ctx.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 55;
    humGain = ctx.createGain(); humGain.gain.value = 0;
    hum.connect(humGain); humGain.connect(master); hum.start();
  }
  function toggle() {
    if (!ctx) init();
    on = !on;
    ctx.resume();
    master.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, .1);
    return on;
  }
  /* dengung latar: frekuensi saring, volume desis, nada dasar */
  function bed(cut, level, tone) {
    if (!on) return;
    const t = ctx.currentTime;
    engineFilter.frequency.setTargetAtTime(cut, t, .15);
    engineGain.gain.setTargetAtTime(level, t, .15);
    hum.frequency.setTargetAtTime(tone, t, .2);
    humGain.gain.setTargetAtTime(level * .35, t, .2);
  }
  function env(node, peak, attack, decay) {
    const g = ctx.createGain(), t = ctx.currentTime;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay);
    node.connect(g); g.connect(master);
    return t + attack + decay + .05;
  }
  function burst(from, to, peak, attack, decay, type = 'lowpass') {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type;
    f.frequency.setValueAtTime(from, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + attack + decay);
    src.connect(f); src.start(); src.stop(env(f, peak, attack, decay));
  }
  function tone(from, to, peak, attack, decay, type = 'sine') {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(from, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + attack + decay);
    o.start(); o.stop(env(o, peak, attack, decay));
  }
  const fx = {
    shot: () => { burst(3000, 90, 1, .008, 1.1); tone(120, 30, .9, .01, .8); },
    launch: () => { burst(200, 2600, .6, .5, 1.6); tone(60, 140, .4, .3, 1.2, 'sawtooth'); },
    boom: () => { burst(1800, 50, 1, .02, 2.4); tone(90, 24, 1, .02, 2); },
    nuke: () => { burst(5000, 35, 1, .05, 5.5); tone(70, 18, 1, .1, 5); },
    ping: () => { tone(1250, 1210, .35, .005, 1.3); },
    beep: () => { tone(880, 880, .2, .005, .18, 'square'); },
    splash: () => { burst(4000, 300, .55, .03, 1.2, 'bandpass'); },
    click: () => { tone(1800, 900, .12, .002, .05, 'square'); }
  };
  return { toggle, bed, play: name => { if (on) fx[name](); } };
}
