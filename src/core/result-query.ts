import { returnPath } from './navigation';

const kinds = ['success', 'info', 'warning', 'error'] as const;
export type ResultKind = typeof kinds[number];

export interface ResultQuery {
  kind: ResultKind;
  title: string;
  detail: string;
  back: string;
  next: string;
}

function clip(value: string | null, max: number) {
  if (!value) return '';
  const cleaned = Array.from(value).filter((char) => {
    const code = char.codePointAt(0) ?? 0;
    return code >= 32 && code !== 127;
  }).join('').trim();
  return Array.from(cleaned).slice(0, max).join('');
}

export function readResultQuery(search: string, fallback: string): ResultQuery {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const requested = params.get('kind');
  const kind = kinds.find((item) => item === requested) ?? 'info';
  const title = clip(params.get('title'), 40) || '操作结果';
  const detail = clip(params.get('detail'), 160) || '操作完成后可以留在此页确认结果，再前往下一步。';
  const requestedBack = params.get('back');
  const back = returnPath({ from: requestedBack }, fallback);
  const accepted = requestedBack === back;
  const next = accepted
    ? (clip(params.get('next'), 16) || (back === fallback ? '返回运营概览' : '返回相关页面'))
    : '返回运营概览';
  return { kind, title, detail, back, next };
}
