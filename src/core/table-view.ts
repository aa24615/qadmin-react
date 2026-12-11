import { readJson } from './storage';
import type { StoragePort } from './storage';
import { browserStorage } from './storage';

export type TableDensity = 'middle' | 'small';

export interface TableView {
  density: TableDensity;
  hidden: string[];
}

export function tableViewKey(id: string) {
  if (!/^[a-z][a-z0-9-]{0,31}$/.test(id)) throw new Error('表格标识无效。');
  return `qadmin.table.${id}.v1`;
}

export function sanitizeTableView(input: unknown, allowed: readonly string[]): TableView | null {
  if (!input || typeof input !== 'object') return null;
  const { density, hidden } = input as Partial<TableView>;
  if (density !== 'middle' && density !== 'small') return null;
  const permitted = new Set(allowed);
  const hiddenKeys = [...new Set(
    (Array.isArray(hidden) ? hidden : []).filter((item): item is string => typeof item === 'string' && permitted.has(item)),
  )];
  const visible = allowed.filter((key) => !hiddenKeys.includes(key));
  return { density, hidden: visible.length === 0 ? [...allowed.slice(1)] : hiddenKeys };
}

export function readTableView(id: string, allowed: readonly string[], storage: StoragePort = browserStorage) {
  return sanitizeTableView(readJson(storage, tableViewKey(id)), allowed);
}

export function writeTableView(id: string, view: TableView, allowed: readonly string[], storage: StoragePort = browserStorage) {
  const clean = sanitizeTableView(view, allowed);
  if (!clean) return;
  storage.setItem(tableViewKey(id), JSON.stringify(clean));
}
