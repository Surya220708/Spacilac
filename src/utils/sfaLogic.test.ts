import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateUcpmpSampleCap,
  classifyDoctorChurnRisk,
  calculateIncentiveSlab,
  formatAchievementPct,
  makeSafeDocId,
  formatInr,
} from './sfaLogic';

test('UCPMP cap blocks 13th sample pack', () => {
  const blocked = evaluateUcpmpSampleCap(12, 1);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.status, 'Hard-Stop');
  assert.equal(blocked.remainingAfter, 0);

  const warning = evaluateUcpmpSampleCap(9, 2);
  assert.equal(warning.allowed, true);
  assert.equal(warning.status, 'Warning');
  assert.equal(warning.remainingAfter, 1);

  const safe = evaluateUcpmpSampleCap(4, 2);
  assert.equal(safe.allowed, true);
  assert.equal(safe.status, 'Safe');
  assert.equal(safe.newTotal, 6);
  assert.equal(safe.remainingAfter, 6);
});

test('Doctor churn risk classifies idle days accurately', () => {
  assert.equal(classifyDoctorChurnRisk(24), 'High');
  assert.equal(classifyDoctorChurnRisk(21), 'Medium');
  assert.equal(classifyDoctorChurnRisk(15), 'Medium');
  assert.equal(classifyDoctorChurnRisk(14), 'Low');
});

test('Incentive slab returns exact tier and multiplier', () => {
  assert.equal(calculateIncentiveSlab(118.4).tier, 'Gold Elite');
  assert.equal(calculateIncentiveSlab(118.4).estimatedInr, 18500);
  assert.equal(calculateIncentiveSlab(110.6).tier, 'Gold Tier');
  assert.equal(calculateIncentiveSlab(99.3).tier, 'Silver Tier');
  assert.equal(calculateIncentiveSlab(85.0).tier, 'Bronze Tier');
});

test('Achievement percentage and safe doc ID formatting', () => {
  assert.equal(formatAchievementPct(12.42, 10.5), 118.3);
  assert.equal(formatAchievementPct(5, 0), 0);
  const id = makeSafeDocId('dcr/test!');
  assert.match(id, /^[a-zA-Z0-9_-]+$/);
  assert.equal(formatInr(25150), '₹25,150');
});
