// All pitches are MIDI note numbers. The audio graph is created on the first
// gesture, never while the server or a preview crawler is rendering the page.
function makeStudio(ctx: AudioContext) {
  const master = ctx.createGain();
  master.gain.value = 0.47;
  master.connect(ctx.destination);

  // A shaded, short stereo echo suggests sound bouncing off the timber façades.
  const walls = ctx.createBiquadFilter();
  walls.type = "lowpass";
  walls.frequency.value = 3150;
  for (const side of [-1, 1]) {
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = side === -1 ? 0.131 : 0.203;
    const wet = ctx.createGain();
    wet.gain.value = 0.135;
    const pan = ctx.createStereoPanner();
    pan.pan.value = side * 0.67;
    walls.connect(delay).connect(wet).connect(pan).connect(master);
    wet.connect(walls);
  }
  const music = ctx.createGain();
  music.connect(master);
  music.connect(walls);
  music.gain.value = 0;

  // Felt hammer, resonating string, and a thin metallic tine. The bright modes
  // decay much faster than the fundamental, especially in the piano.
  function harmonics(...modes: number[]) {
    return ctx.createPeriodicWave(new Float32Array(modes.length + 1), new Float32Array([0, ...modes]));
  }
  const felt = harmonics(1, 0.27, 0.108, 0.039, 0.016, 0.009);
  const hammer = harmonics(0.03, 0.3, 0.37, 0.25, 0.18, 0.09, 0.07, 0.04, 0.02);
  const tine = harmonics(1, 0.118, 0.021);
  function note(time: number, pitch: number, level: number, bell: boolean, tail = 1) {
    const freq = 440 * 2 ** ((pitch - 69) / 12);
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.min(0.44, Math.max(-0.44, (pitch - (bell ? 79 : 61)) * 0.02));
    if (bell) {
      pan.connect(master);
      pan.connect(walls);
    } else {
      pan.connect(music);
    }
    function mode(wave: PeriodicWave, ratio: number, strength: number, attack: number, decay: number) {
      const end = time + decay * tail;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.setPeriodicWave(wave);
      osc.frequency.value = freq * ratio;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(level * strength, time + attack);
      gain.gain.exponentialRampToValueAtTime(0.00001, end);
      osc.connect(gain).connect(pan);
      osc.start(time);
      osc.stop(end);
    }
    if (bell) {
      mode(tine, 1, 1, 0.005, 1.86);
      mode(tine, 2.704, 0.184, 0.002, 0.34);
      mode(tine, 4.84, 0.051, 0.002, 0.137);
    } else {
      mode(felt, 1, 0.76, 0.012, 4.75);
      mode(felt, 1.00184, 0.35, 0.017, 3.7);
      mode(hammer, 1.001, 0.22, 0.003, 0.58);
    }
  }
  const snow = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.4), ctx.sampleRate);
  const samples = snow.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return { ctx, master, music, note, snow };
}

let studio: ReturnType<typeof makeStudio> | undefined;
let timer: number | undefined;
let carouselUntil = 0;
let nextStep = 0;
let leftFoot = false;

export function ensureSound() {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return;
  if (!studio) studio = makeStudio(new AudioContext());
  if (studio.ctx.state === "suspended") void studio.ctx.resume().catch(() => {});
}

// Original six-eight nocturne. The four left-hand notes ring into each other
// beneath a deliberately sparse upper voice. Zero leaves a breath in the line.
const winter = [
  [38, 45, 54, 57, 69, 73, 76], [35, 42, 50, 57, 78, 0, 76],
  [31, 38, 47, 54, 74, 71, 69], [33, 40, 49, 52, 73, 0, 0],
  [38, 45, 54, 61, 69, 73, 76], [42, 49, 57, 61, 81, 80, 76],
  [43, 50, 59, 62, 79, 78, 74], [33, 40, 49, 52, 76, 0, 73],
  [35, 42, 50, 57, 74, 78, 81], [42, 49, 57, 61, 80, 0, 76],
  [43, 50, 59, 62, 78, 76, 71], [38, 45, 54, 57, 69, 0, 0],
  [40, 47, 55, 62, 71, 74, 78], [43, 50, 59, 62, 79, 78, 74],
  [33, 40, 49, 52, 76, 73, 69], [38, 45, 54, 61, 74, 0, 0],
];

function mixMusic() {
  if (!studio) return;
  const { ctx, music } = studio;
  const now = ctx.currentTime;
  const gain = music.gain;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(timer === undefined || now < carouselUntil ? 0 : 1, now, 0.17);
  if (timer !== undefined && now < carouselUntil) gain.setTargetAtTime(1, carouselUntil, 0.55);
}

export function setMusic(enabled: boolean) {
  if (enabled === (timer !== undefined)) return;
  if (!enabled) {
    window.clearInterval(timer);
    timer = undefined;
    mixMusic();
    return;
  }
  ensureSound();
  if (!studio) return;
  const { ctx, note } = studio;
  const beat = 0.465;
  let next = ctx.currentTime + 0.065;
  let bar = 0;
  // Schedule one bar ahead on the audio clock so frame drops don't affect timing.
  const schedule = () => {
    if (ctx.state !== "running" || next > ctx.currentTime + 0.45) return;
    next = Math.max(next, ctx.currentTime + 0.015);
    const [bass, fifth, third, high, a, b, c] = winter[bar % winter.length];
    const alternate = bar % 4 === 2;
    note(next, bass, 0.102, false, 1.2);
    note(next + beat, fifth, 0.064, false);
    note(next + beat * 2.03, alternate ? high : third, 0.056, false);
    note(next + beat * 3.06, alternate ? third : high, 0.061, false);
    note(next + beat * 4.96, fifth + 12, 0.039, false, 0.7);
    note(next + 0.026, a, 0.092, false);
    if (b) note(next + beat * 2.48, b, 0.069, false);
    if (c) note(next + beat * 3.55, c, 0.076, false);
    next += beat * 6;
    bar++;
  };
  timer = window.setInterval(schedule, 160);
  mixMusic();
  schedule();
}

// Eight measures of a waltz at 120 bpm. The final tonic decays before dismount.
export function carouselTune() {
  if (!studio || studio.ctx.currentTime < carouselUntil) return;
  const { ctx, note } = studio;
  const start = ctx.currentTime + 0.02;
  carouselUntil = start + 12;
  mixMusic();
  const waltz = [
    [50, 69, 78, 81, 86], [45, 73, 85, 0, 81],
    [47, 74, 83, 78, 74], [43, 71, 79, 0, 78],
    [40, 67, 76, 79, 83], [45, 73, 81, 76, 73],
    [45, 69, 74, 76, 81], [50, 69, 86, 0, 0],
  ];
  waltz.forEach(([root, harmony, ...melody], index) => {
    const time = start + index * 1.5;
    note(time, root, 0.071, true, 0.74);
    melody.forEach((pitch, i) => {
      if (pitch) note(time + i * 0.5 + 0.014, pitch, 0.084, true, index === 7 ? 0.77 : 0.88);
      if (i > 0 && index < 7) note(time + i * 0.5, harmony, 0.037, true, 0.45);
    });
  });
}

export function chime() {
  if (!studio) return;
  const { ctx, note } = studio;
  [74, 81, 85, 90].forEach((pitch, i) => note(ctx.currentTime + 0.022 + i * 0.083, pitch, 0.066, true));
}

export function stepSound() {
  if (!studio || studio.ctx.state !== "running") return;
  const { ctx, snow, master } = studio;
  const now = ctx.currentTime;
  if (now < nextStep) return;
  nextStep = now + 0.307 + Math.random() * 0.036;
  leftFoot = !leftFoot;
  const pan = ctx.createStereoPanner();
  pan.pan.value = leftFoot ? -0.16 : 0.16;
  pan.connect(master);
  // Three short, filtered layers for compression, grain and toe release.
  function crunch(time: number, hz: number, volume: number, duration: number) {
    const source = ctx.createBufferSource();
    source.buffer = snow;
    source.playbackRate.value = 0.87 + Math.random() * 0.25;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(hz, time);
    filter.frequency.exponentialRampToValueAtTime(hz * 0.33, time + duration);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + 0.024);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(filter).connect(env).connect(pan);
    source.start(time, Math.random() * 0.1, duration);
  }
  crunch(now, 362, 0.194, 0.21);
  crunch(now + 0.012, 3800, 0.041, 0.165);
  crunch(now + 0.068, 2150, 0.037, 0.19);
}

// Rail joints pass the wheels at a rate proportional to the train's speed.
export function railSound(){
  let wind:AudioBufferSourceNode|undefined;
  let tone:BiquadFilterNode|undefined;
  let volume:GainNode|undefined;
  let next=0;
  const stop=()=>{
    if(!wind||!volume)return;
    const t=wind.context.currentTime;
    volume.gain.setTargetAtTime(0,t,.045);
    wind.stop(t+.3);wind=undefined;
  };
  return {stop,update(speed:number){
    if(!studio||studio.ctx.state!=="running")return;
    const {ctx,master,snow}=studio;
    const t=ctx.currentTime;
    if(!wind){
      wind=ctx.createBufferSource();wind.buffer=snow;wind.loop=true;
      tone=ctx.createBiquadFilter();tone.type="lowpass";
      volume=ctx.createGain();volume.gain.value=0;
      wind.connect(tone).connect(volume).connect(master);wind.start();
    }
    tone!.frequency.setTargetAtTime(190+speed*48,t,.13);
    volume!.gain.setTargetAtTime(.034+speed*.007,t,.18);
    wind.playbackRate.setTargetAtTime(.63+.039*speed,t,.1);
    if(t>next&&speed>.5){
      const knock=ctx.createOscillator(),env=ctx.createGain();
      knock.frequency.value=115;knock.frequency.exponentialRampToValueAtTime(41,t+.077);
      env.gain.value=.077;env.gain.exponentialRampToValueAtTime(.001,t+.092);
      knock.connect(env).connect(master);knock.start(t);knock.stop(t+.11);
      next=t+Math.min(.68,1.72/speed);
    }
  }};
}
