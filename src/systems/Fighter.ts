export type Fighter = 'ash' | 'dawn';
export function getFighter(): Fighter {
  try { return localStorage.getItem('veil.fighter') === 'dawn' ? 'dawn' : 'ash'; }
  catch { return 'ash'; }
}
export function setFighter(fighter: Fighter): void {
  try { localStorage.setItem('veil.fighter', fighter); } catch { /* Storage unavailable */ }
}
