export type LocalFile = { id: string; owner: string; name: string; mime: string; size: number; at: string; blob: Blob };
export const maxFileSize = 10 * 1024 * 1024;
const storeName = 'files';

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error ?? new Error('本地存储操作失败。'));
  });
}

async function inFiles<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => Promise<T>) {
  if (!globalThis.indexedDB) throw new Error('当前浏览器不支持 IndexedDB。');
  const open = indexedDB.open('qadmin-example-files', 1);
  open.onupgradeneeded = () => open.result.createObjectStore(storeName, { keyPath: 'id' }).createIndex('owner', 'owner');
  const db = await request(open);
  try {
    const tx = db.transaction(storeName, mode);
    const finished = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error('本地文件操作已中止。'));
    });
    const [result] = await Promise.all([work(tx.objectStore(storeName)), finished]);
    return result;
  } finally {
    db.close();
  }
}

export async function listFiles(owner: string): Promise<LocalFile[]> {
  return inFiles('readonly', async (store) => {
    const items: LocalFile[] = await request(store.index('owner').getAll(owner));
    return items.sort((a, b) => b.at.localeCompare(a.at));
  });
}

export async function addFile(owner: string, file: File) {
  if (file.size > maxFileSize) throw new Error('单个文件不能超过 10 MB。');
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  const entry: LocalFile = { id, owner, name: file.name, size: file.size, mime: file.type, at: new Date().toISOString(), blob: file };
  await inFiles('readwrite', (store) => request(store.add(entry)));
}

export async function removeFile(owner: string, id: string) {
  await inFiles('readwrite', async (store) => {
    const entry: LocalFile | undefined = await request(store.get(id));
    if (entry?.owner === owner) await request(store.delete(id));
  });
}

export function downloadLocalFile(file: LocalFile) {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
