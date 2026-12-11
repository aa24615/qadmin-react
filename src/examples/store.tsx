import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { App, Tag } from 'antd';
import { ExperimentOutlined } from '@ant-design/icons';
import { useIdentity } from '@/core/identity';
import { browserStorage, readJson } from '@/core/storage';
import { seedExamples } from './model';
import type { ExampleData } from './model';

type Update = (data: ExampleData) => ExampleData;

function readData(key: string) {
  const raw = readJson(browserStorage, key) as Partial<ExampleData> | undefined;
  return raw?.version === 1 && Array.isArray(raw.tickets) && Array.isArray(raw.departments)
    && Array.isArray(raw.dictionary) && Array.isArray(raw.notices) && Number.isSafeInteger(raw.sequence) && raw.settings
    ? raw as ExampleData : undefined;
}

function createStore(key: string) {
  let state = readData(key) ?? seedExamples();
  const listeners = new Set<() => void>();
  const publish = () => listeners.forEach((listener) => listener());
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getSnapshot: () => state,
    reload() { state = readData(key) ?? seedExamples(); publish(); },
    change(update: Update) {
      const next = update(readData(key) ?? state);
      browserStorage.setItem(key, JSON.stringify(next));
      state = next;
      publish();
      return next;
    },
  };
}

const Context = createContext<ReturnType<typeof createStore> | null>(null);

export function ExampleProvider({ children }: { children: ReactNode }) {
  const { user } = useIdentity();
  const key = `qadmin.examples.v1.${user.id}`;
  const [store] = useState(() => createStore(key));
  useEffect(() => {
    const refresh = (event: StorageEvent) => { if (event.key === key || event.key === null) store.reload(); };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [store, key]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function useExampleData() {
  const store = useContext(Context);
  if (!store) throw new Error('示例页面只能在演示工作空间内使用。');
  const data = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const { message } = App.useApp();
  function run(update: Update, success?: string) {
    try {
      const next = store!.change(update);
      if (success) void message.success(success);
      return next;
    } catch (error) {
      void message.error(error instanceof Error ? error.message : '操作未完成。');
      return undefined;
    }
  }
  return { data, run };
}

export function ExampleTag() {
  return <Tag className="qa-brand-tag" variant="filled" icon={<ExperimentOutlined />}>本地示例</Tag>;
}
