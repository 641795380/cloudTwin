'use client';
import { useCallback, useEffect, useState } from 'react';
import { CloudTwinStoreV1 } from '@language-tutor/shared-types';
import { readCloudTwinStore } from '@/lib/cloudtwin/storage';

export function useCloudTwinStore() {
  const [store, setStore] = useState<CloudTwinStoreV1 | null>(null);
  const refresh = useCallback(() => setStore(readCloudTwinStore()), []);
  useEffect(() => { refresh(); window.addEventListener('cloudtwin-store-change', refresh); return () => window.removeEventListener('cloudtwin-store-change', refresh); }, [refresh]);
  return { store, refresh };
}
