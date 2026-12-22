let enabled = true;
try { enabled = localStorage.getItem('veil.music') !== 'off'; } catch { /* Storage unavailable */ }
let context: AudioContext | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let step = 0;
let mode: 'journey' | 'boss' = 'journey';
const notes = {
  journey: [146.83, 0, 174.61, 220, 0, 196, 174.61, 0, 130.81, 0, 146.83, 174.61, 0, 130.81, 110, 0],
  boss: [110, 110, 130.81, 110, 146.83, 130.81, 110, 98, 110, 0, 174.61, 146.83, 130.81, 110, 98, 0],
};
function beat(): void {
  if (!context || context.state !== 'running' || !enabled) return;
  const note = notes[mode][step++ % 16];
  if (!note) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = 'triangle';
  osc.frequency.value = note;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.028, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start(now);
  osc.stop(now + 0.4);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
}
function schedule(): void {
  if (timer) clearInterval(timer);
  timer = undefined;
  if (enabled && context) timer = setInterval(beat, mode === 'boss' ? 220 : 420);
}
function unlock(): void {
  if (!enabled) return;
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
    schedule();
  } catch { /* Audio is optional */ }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}
export function isMusicEnabled(): boolean { return enabled; }
export function setMusicEnabled(value: boolean): void {
  enabled = value;
  try { localStorage.setItem('veil.music', value ? 'on' : 'off'); } catch { /* Storage unavailable */ }
  if (value) unlock();
  else schedule();
}
export function setMusicMode(value: 'journey' | 'boss'): void {
  if (mode === value) return;
  mode = value;
  step = 0;
  schedule();
}
