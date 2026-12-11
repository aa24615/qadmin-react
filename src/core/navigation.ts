export const fixedNavigation = new Set(['/overview', '/preferences', '/system/menu-settings']);

export function returnPath(state: unknown, fallback: string) {
  const value = state && typeof state === 'object' && 'from' in state ? state.from : undefined;
  if (
    typeof value !== 'string'
    || !value.startsWith('/')
    || value.startsWith('//')
    || value.includes('\\')
    || Array.from(value).some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)
    || /^\/login\/?(?:[?#]|$)/iu.test(value)
  ) return fallback;
  return value;
}

export function locationUrl({ pathname, search, hash }: { pathname: string; search: string; hash: string }) {
  return `${pathname}${search}${hash}`;
}
