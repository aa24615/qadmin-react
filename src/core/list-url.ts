import { useSearchParams } from 'react-router-dom';
import type { TablePaginationConfig } from 'antd';

const sizes = [8, 16, 32];
const defaultSize = sizes[0];

export function clampPage(page: number, pageSize: number, total: number) {
  const max = Math.max(1, Math.ceil(total / pageSize));
  return Number.isSafeInteger(page) ? Math.min(max, Math.max(1, page)) : 1;
}

export function useListUrl() {
  const [params, setParams] = useSearchParams();
  const keyword = (params.get('q') ?? '').slice(0, 100);
  const requestedSize = Number(params.get('size'));
  const pageSize = sizes.includes(requestedSize) ? requestedSize : defaultSize;

  function filter(changes: Record<string, string | undefined>) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      next.delete('page');
      return next;
    }, { replace: true });
  }

  function pagination(total: number): TablePaginationConfig {
    return {
      total,
      pageSize,
      current: clampPage(Number(params.get('page')), pageSize, total),
      pageSizeOptions: sizes,
      showSizeChanger: true,
      showTotal: (count) => `共 ${count} 条`,
      onChange: (page, size) => setParams((current) => {
        const next = new URLSearchParams(current);
        if (size === defaultSize) next.delete('size');
        else next.set('size', String(size));
        if (page === 1 || size !== pageSize) next.delete('page');
        else next.set('page', String(page));
        return next;
      }, { replace: true }),
    };
  }
  return { params, keyword, filter, pagination };
}
