import { useSyncExternalStore } from 'react';
import { getSnapshot, subscribe } from '../services/dataChangeService';

export default function useKostkuData() {
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}
