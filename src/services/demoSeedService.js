import { apiPost } from './apiClient';
import { emitDataChange } from './dataChangeService';

export async function resetAllDemoData() {
  const result = await apiPost('/api/master/reset-demo', {}, { admin: true });
  emitDataChange();
  return result;
}

export function ensureDemoSeedInitialized() {}
