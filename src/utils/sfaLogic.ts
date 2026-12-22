export const UCPMP_ANNUAL_SAMPLE_CAP = 12;
export const UCPMP_PROMO_CAP_INR = 1000;

export interface SampleCheckResult {
  allowed: boolean;
  status: 'Safe' | 'Warning' | 'Hard-Stop';
  remainingAfter: number;
  newTotal: number;
  message: string;
}

/**
 * Enforces the Department of Pharmaceuticals (DoP) UCPMP 12-pack annual cap per physician.
 */
export function evaluateUcpmpSampleCap(
  currentPacks: number,
  requestedPacks: number,
  cap: number = UCPMP_ANNUAL_SAMPLE_CAP
): SampleCheckResult {
  const safeCurrent = Math.max(0, Math.floor(currentPacks));
  const safeReq = Math.max(0, Math.floor(requestedPacks));
  const newTotal = safeCurrent + safeReq;
  const remainingAfter = Math.max(0, cap - newTotal);

  if (newTotal > cap) {
    return {
      allowed: false,
      status: 'Hard-Stop',
      remainingAfter: 0,
      newTotal,
      message: `UCPMP hard-stop: issuing ${safeReq} pack(s) exceeds the ${cap}/year cap (${safeCurrent}/${cap} already used).`,
    };
  }

  if (newTotal >= cap - 1) {
    return {
      allowed: true,
      status: 'Warning',
      remainingAfter,
      newTotal,
      message: remainingAfter === 0
        ? `Quota reached after this call (${newTotal}/${cap} packs). Future sample dispensing will be blocked.`
        : `Approaching UCPMP cap (${newTotal}/${cap} packs used, ${remainingAfter} left).`,
    };
  }

  return {
    allowed: true,
    status: 'Safe',
    remainingAfter,
    newTotal,
    message: `UCPMP check passed: ${newTotal} of ${cap} annual packs used.`,
  };
}

/**
 * Classifies doctor churn risk from days idle since last verified visit.
 */
export function classifyDoctorChurnRisk(daysIdle: number): 'High' | 'Medium' | 'Low' {
  if (daysIdle > 21) return 'High';
  if (daysIdle >= 15) return 'Medium';
  return 'Low';
}

/**
 * Computes incentive slab payout multiplier and INR estimate.
 */
export function calculateIncentiveSlab(achievementPct: number): {
  multiplier: string;
  slabLabel: string;
  tier: 'Gold Elite' | 'Gold Tier' | 'Silver Tier' | 'Bronze Tier';
  estimatedInr: number;
} {
  if (achievementPct >= 115) {
    return {
      multiplier: '2.5x Accelerator',
      slabLabel: '115%+',
      tier: 'Gold Elite',
      estimatedInr: 18500,
    };
  }
  if (achievementPct >= 105) {
    return {
      multiplier: '1.8x Payout',
      slabLabel: '105%-115%',
      tier: 'Gold Tier',
      estimatedInr: 14200,
    };
  }
  if (achievementPct >= 95) {
    return {
      multiplier: 'Standard Payout',
      slabLabel: '95%-105%',
      tier: 'Silver Tier',
      estimatedInr: 8500,
    };
  }
  return {
    multiplier: 'Base Payout',
    slabLabel: '<95%',
    tier: 'Bronze Tier',
    estimatedInr: 5200,
  };
}

/**
 * Computes percentage rounded to one decimal place.
 */
export function formatAchievementPct(achieved: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  return Math.round((achieved / target) * 1000) / 10;
}

/**
 * Generates a safe Firestore document ID containing only [a-zA-Z0-9_-].
 */
export function makeSafeDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doc';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}-${Date.now().toString(36)}-${rand}`;
}

/**
 * Formats an array of objects as CSV and triggers browser download.
 */
export function exportRowsToCsv(filename: string, headers: string[], rows: Array<Array<string | number | boolean>>): void {
  const escape = (val: string | number | boolean) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Formats INR currency cleanly in Indian numbering system.
 */
export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
