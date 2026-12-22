import { WORLDS } from '@/levels/worlds';
import { save } from '@/systems/SaveManager';

export function earnedAchievements(): string[] {
  const levels = WORLDS.flatMap(w => w.levels);
  const completed = levels.filter(l => save.bestFor(l.id));
  const earned: string[] = [];
  if (completed.length) earned.push('First Footfall');
  if (completed.some(l => (save.bestFor(l.id)?.coins ?? 0) >= 5)) earned.push('Seal Collector');
  if (save.bestFor('1-10')) earned.push('Veilbreaker');
  return earned;
}
