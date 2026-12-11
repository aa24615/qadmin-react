import { errorMessage } from '@/api/types';

type Identity = { user: { id: string } };

export type UnlockResult<T extends Identity> =
  | { type: 'accept'; next?: T }
  | { type: 'expired' }
  | { type: 'reject'; message: string; ended?: boolean };

export async function confirmUnlock<T extends Identity>(input: {
  demo: boolean;
  password: string;
  userId: string;
  username: string;
  demoPassword: string;
  readSession: () => Promise<T | null>;
  login: (credentials: { username: string; password: string }) => Promise<T>;
}): Promise<UnlockResult<T>> {
  let session: T | null;
  try {
    session = await input.readSession();
  } catch (error) {
    return { type: 'reject', message: errorMessage(error) };
  }
  if (!session || session.user.id !== input.userId) return { type: 'expired' };
  if (input.demo) {
    return input.password === input.demoPassword
      ? { type: 'accept' }
      : { type: 'reject', message: '密码不正确。' };
  }
  try {
    const next = await input.login({ username: input.username, password: input.password });
    if (next.user.id !== input.userId) return { type: 'reject', message: '请使用当前账号的密码解锁。', ended: true };
    return { type: 'accept', next };
  } catch (error) {
    return { type: 'reject', message: errorMessage(error) };
  }
}
