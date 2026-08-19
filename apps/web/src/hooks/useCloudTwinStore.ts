'use client';
import { useCallback, useEffect, useState } from 'react';
import { CloudTwinStoreV2 } from '@language-tutor/shared-types';
import { readCloudTwinStore } from '@/lib/cloudtwin/storage';

export function useCloudTwinStore() {
  const [store, setStore] = useState<CloudTwinStoreV2 | null>(null);
  const refresh = useCallback(() => setStore(readCloudTwinStore()), []);
  useEffect(() => { refresh(); window.addEventListener('cloudtwin-store-change', refresh); return () => window.removeEventListener('cloudtwin-store-change', refresh); }, [refresh]);
  return { store, refresh };
}
