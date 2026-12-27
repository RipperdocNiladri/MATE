/**
 * IndexedDB storage for real uploaded PDF/TXT files and extracted page text.
 * Keeps large binary blobs out of localStorage while persisting across refreshes.
 */

const DB_NAME = 'mate_reader_db_v1';
const DB_VERSION = 1;
const STORE_FILES = 'files';
const STORE_TEXT = 'extracted_text';

interface StoredFileRecord {
  id: string;
  fileName: string;
  mimeType: string;
  buffer: ArrayBuffer;
  storedAt: string;
}

interface StoredTextRecord {
  id: string;
  pages: string[]; // 0-indexed array of page strings (page 1 = index 0)
  updatedAt: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_TEXT)) {
        db.createObjectStore(STORE_TEXT, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveDocumentFile(
  id: string,
  fileName: string,
  mimeType: string,
  buffer: ArrayBuffer
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, 'readwrite');
    tx.objectStore(STORE_FILES).put({
      id,
      fileName,
      mimeType,
      buffer,
      storedAt: new Date().toISOString(),
    } satisfies StoredFileRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save file'));
  });
}

export async function getDocumentFile(id: string): Promise<StoredFileRecord | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, 'readonly');
    const req = tx.objectStore(STORE_FILES).get(id);
    req.onsuccess = () => resolve((req.result as StoredFileRecord) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to read file'));
  });
}

export async function saveExtractedPages(id: string, pages: string[]): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TEXT, 'readwrite');
    tx.objectStore(STORE_TEXT).put({
      id,
      pages,
      updatedAt: new Date().toISOString(),
    } satisfies StoredTextRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save extracted text'));
  });
}

export async function getExtractedPages(id: string): Promise<string[] | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TEXT, 'readonly');
    const req = tx.objectStore(STORE_TEXT).get(id);
    req.onsuccess = () => resolve((req.result as StoredTextRecord | undefined)?.pages ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to load extracted text'));
  });
}

export async function deleteDocumentStorage(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_FILES, STORE_TEXT], 'readwrite');
    tx.objectStore(STORE_FILES).delete(id);
    tx.objectStore(STORE_TEXT).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete document storage'));
  });
}

export async function downloadDocumentBlob(id: string, fallbackName: string): Promise<boolean> {
  const record = await getDocumentFile(id);
  if (!record) return false;
  const blob = new Blob([record.buffer], { type: record.mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackName || record.fileName;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}
