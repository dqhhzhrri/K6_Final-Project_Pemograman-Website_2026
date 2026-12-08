import { resetComplaintDemoData } from './complaintService.js';
import { resetFinanceDemoData } from './financeService.js';
import { resetDemoData as resetPaymentDemoData } from './paymentService.js';
import { resetTenantDemoData } from './tenantService.js';

const SEED_VERSION_KEY = 'kostku_seed_version';
const CURRENT_SEED_VERSION = '2026-12-demo-v3';

export function resetAllDemoData() {
  resetTenantDemoData();
  resetPaymentDemoData();
  resetFinanceDemoData();
  resetComplaintDemoData();
  localStorage.setItem(SEED_VERSION_KEY, CURRENT_SEED_VERSION);
}

export function ensureDemoSeedInitialized() {
  try {
    if (localStorage.getItem(SEED_VERSION_KEY) !== CURRENT_SEED_VERSION) {
      resetAllDemoData();
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
}
