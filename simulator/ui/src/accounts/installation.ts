/** An opaque installation identifier, not an account, session or grant.
 * One read/write transaction serializes first use across same-origin tabs.
 * Storage failure or corrupt data must never fall back to a newly minted trial.
 */
const validId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
interface Options {
  database?: IDBFactory | null;
  uuid?: () => string;
  name?: string;
}
export function createInstallationIdentity({ database = globalThis.indexedDB, uuid = () => crypto.randomUUID(), name = 'adigunspice.accounts.v1' }: Options = {}) {
  let pending: Promise<string> | undefined;
  return function installationId(): Promise<string> {
    if (pending) return pending;
    pending = new Promise<string>((resolve, reject) => {
      if (!database) { reject(Error('ACCOUNT_INSTALLATION_STORAGE_REQUIRED')); return; }
      const request = database.open(name, 1);
      let blocked = false;
      request.onblocked = () => { blocked = true; reject(Error('ACCOUNT_INSTALLATION_STORAGE_BLOCKED')); };
      request.onerror = () => reject(Error('ACCOUNT_INSTALLATION_STORAGE_REQUIRED'));
      request.onupgradeneeded = () => request.result.createObjectStore('identity');
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) { db.close(); return; }
        db.onversionchange = () => db.close();
        let value: string;
        let transaction: IDBTransaction;
        try { transaction = db.transaction('identity', 'readwrite'); }
        catch { db.close(); reject(Error('ACCOUNT_INSTALLATION_STORAGE_REQUIRED')); return; }
        transaction.oncomplete = () => { db.close(); resolve(value); };
        transaction.onabort = transaction.onerror = () => { db.close(); reject(Error('ACCOUNT_INSTALLATION_STORAGE_REQUIRED')); };
        const store = transaction.objectStore('identity');
        const read = store.get('guest-installation');
        read.onsuccess = () => {
          try {
            const candidate = read.result === undefined ? uuid() : read.result;
            if (typeof candidate !== 'string' || !validId.test(candidate)) throw Error('ACCOUNT_INSTALLATION_INVALID');
            value = candidate.toLowerCase();
            if (read.result === undefined) store.add(value, 'guest-installation');
          } catch { transaction.abort(); }
        };
      };
    }).catch(error => { pending = undefined; throw error; });
    return pending;
  };
}
