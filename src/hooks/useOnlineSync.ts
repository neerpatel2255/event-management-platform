import { useState, useEffect, useCallback } from 'react';
import { openDB, IDBPDatabase } from 'idb';

export interface OfflineScan {
  id?: number;
  registrationId: string;
  qrToken: string;
  scannedAt: number; // timestamp
  status: 'pending-sync' | 'synced-success' | 'synced-duplicate' | 'synced-error';
  attendeeName?: string;
}

const DB_NAME = 'mic-offline-scans';
const STORE_NAME = 'scans';

export function useOnlineSync() {
  const [db, setDb] = useState<IDBPDatabase | null>(null);
  const [scans, setScans] = useState<OfflineScan[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  // Initialize DB
  useEffect(() => {
    async function initDB() {
      const database = await openDB(DB_NAME, 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, {
              keyPath: 'id',
              autoIncrement: true,
            });
            store.createIndex('status', 'status');
          }
        },
      });
      setDb(database);
      loadScans(database);
    }
    initDB();
  }, []);

  const loadScans = async (database: IDBPDatabase) => {
    const allScans = await database.getAll(STORE_NAME);
    // Sort by scannedAt descending
    setScans(allScans.sort((a, b) => b.scannedAt - a.scannedAt));
  };

  const saveScan = async (registrationId: string, qrToken: string, attendeeName?: string) => {
    if (!db) return;
    
    const newScan: OfflineScan = {
      registrationId,
      qrToken,
      scannedAt: Date.now(),
      status: 'pending-sync',
      attendeeName,
    };
    
    await db.add(STORE_NAME, newScan);
    await loadScans(db);
  };

  const updateScanStatus = async (id: number, status: OfflineScan['status']) => {
    if (!db) return;
    const scan = await db.get(STORE_NAME, id);
    if (scan) {
      scan.status = status;
      await db.put(STORE_NAME, scan);
      await loadScans(db);
    }
  };

  const syncScans = useCallback(async () => {
    if (!db || isSyncing) return;
    setIsSyncing(true);

    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('status');
      const pendingScans = await index.getAll('pending-sync');

      for (const scan of pendingScans) {
        if (!scan.id) continue;
        
        try {
          const res = await fetch(`/api/registrations/${scan.registrationId}/checkin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              qrToken: scan.qrToken,
              clientScannedAt: new Date(scan.scannedAt).toISOString()
            }),
          });

          if (res.ok) {
            await updateScanStatus(scan.id, 'synced-success');
          } else if (res.status === 409) {
            await updateScanStatus(scan.id, 'synced-duplicate');
          } else {
            // Other errors like 404 or 400
            await updateScanStatus(scan.id, 'synced-error');
          }
        } catch (err) {
          // Network error, leave as pending-sync
          console.error('Failed to sync scan', scan.id, err);
        }
      }
    } finally {
      setIsSyncing(false);
    }
  }, [db, isSyncing]);

  useEffect(() => {
    window.addEventListener('online', syncScans);
    return () => window.removeEventListener('online', syncScans);
  }, [syncScans]);

  return {
    scans,
    saveScan,
    syncScans,
    isSyncing,
  };
}
