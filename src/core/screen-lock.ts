export const screenLockKey = 'qadmin.screen-lock';

export function readScreenLock() {
  try {
    return sessionStorage.getItem(screenLockKey);
  } catch {
    return null;
  }
}

export function engageScreenLock(userId: string) {
  try {
    sessionStorage.setItem(screenLockKey, userId);
  } catch {
    return;
  }
}

export function releaseScreenLock() {
  try {
    sessionStorage.removeItem(screenLockKey);
  } catch {
    return;
  }
}
