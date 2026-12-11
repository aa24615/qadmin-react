export type TabSnapshot = { path: string; url: string; pinned: boolean };
export type TabAction = 'left' | 'right' | 'others' | 'unpinned';

export function closingPaths(tabs: readonly Pick<TabSnapshot, 'path' | 'pinned'>[], action: TabAction, anchorPath: string) {
  const index = tabs.findIndex((tab) => tab.path === anchorPath);
  if (index < 0) return [];
  return tabs.filter((tab, position) => {
    if (tab.pinned) return false;
    if (action === 'unpinned') return true;
    if (action === 'others') return tab.path !== anchorPath;
    if (action === 'left') return position < index;
    return position > index;
  }).map((tab) => tab.path);
}

export function nextTabUrl(
  tabs: readonly TabSnapshot[],
  closed: ReadonlySet<string>,
  activePath: string | undefined,
  anchorPath: string,
) {
  if (!activePath || !closed.has(activePath)) return null;
  const anchor = tabs.find((tab) => tab.path === anchorPath && !closed.has(tab.path));
  if (anchor) return anchor.url;
  const activeIndex = tabs.findIndex((tab) => tab.path === activePath);
  const previous = tabs.slice(0, Math.max(0, activeIndex)).reverse().find((tab) => !closed.has(tab.path));
  return previous?.url ?? tabs.find((tab) => !closed.has(tab.path))?.url ?? null;
}
