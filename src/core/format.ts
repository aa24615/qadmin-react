const numbers = new Intl.NumberFormat('zh-CN');
const dateTime = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export const formatNumber = (value: number) => numbers.format(value);

export function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateTime.format(date);
}

export function matchKeyword(keyword: string, ...values: string[]) {
  const term = keyword.trim().toLocaleLowerCase();
  return !term || values.some((value) => value.toLocaleLowerCase().includes(term));
}
