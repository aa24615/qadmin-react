import { moduleGroups } from './modules';
import type { AdminModule } from './modules';

export function menuGroups(menu: readonly AdminModule[]) {
  return (Object.keys(moduleGroups) as (keyof typeof moduleGroups)[]).map((key) => ({
    key,
    label: moduleGroups[key],
    items: menu.filter((item) => item.group === key),
  })).filter((group) => group.items.length > 0);
}
