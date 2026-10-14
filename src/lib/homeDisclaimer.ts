export const DISCLAIMER_DELAY_MS = 2000;
const ACCEPTANCE_KEY = 'pressforma:disclaimer:accepted:v1';
let acceptedInMemory = false;

export function disclaimerAccepted(storage: Pick<Storage, 'getItem'>): boolean {
  try { return acceptedInMemory || storage.getItem(ACCEPTANCE_KEY) === 'yes'; }
  catch { return acceptedInMemory; }
}

export function acceptDisclaimer(storage: Pick<Storage, 'setItem'>): void {
  acceptedInMemory = true;
  try { storage.setItem(ACCEPTANCE_KEY, 'yes'); } catch { /* Keep this visit usable when storage is disabled. */ }
}

export function disclaimerDue(accepted: boolean, elapsedMs: number): boolean {
  return !accepted && elapsedMs >= DISCLAIMER_DELAY_MS;
}