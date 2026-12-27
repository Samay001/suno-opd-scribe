// Keep opted-in audio on this device. Wait for commit before leaving the workspace.
function audioRequest<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('suno-recordings', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('audio');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction('audio', mode);
        const request = run(tx.objectStore('audio'));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export function saveRecording(id: string, file: File) {
  return audioRequest('readwrite', store => store.put(file, id));
}

export function getRecording(id: string): Promise<Blob | undefined> {
  return audioRequest('readonly', store => store.get(id));
}
