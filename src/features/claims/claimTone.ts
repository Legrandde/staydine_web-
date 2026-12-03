import type { ClaimStatus } from '../../shared/apiContract';

/** Badge tone of each claim status (shared by the list and the thread). */
export const CLAIM_TONE: Record<ClaimStatus, 'warning' | 'subtle' | 'ok' | 'danger'> = {
  open: 'warning',
  in_review: 'subtle',
  resolved: 'ok',
  rejected: 'danger',
};
