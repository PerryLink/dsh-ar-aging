import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMoneyFixed, formatMoneyFixed, computeArAgingV2 } from '../lib/v2-domain-ops.js';

test('parseMoneyFixed handles parentheses negatives and thousands separators', () => {
  const neg = parseMoneyFixed('(1,234.50)');
  assert.equal(neg.minorUnits, -123450n);
  assert.equal(formatMoneyFixed(neg), '-1234.50');
});

test('computeArAgingV2 computes buckets, bad-debt provision, and DomainResult/v1 envelope', () => {
  const snapshots = [
    {
      snapshotId: 'ar-2026-v1',
      effectiveFrom: '2026-01-01',
      effectiveTo: '2026-12-31',
      bucketRatesBps: { current: 100, '1-30': 500, '31-60': 1000, '61-90': 3000, '90+': 5000 },
    },
  ];
  const res = computeArAgingV2(
    [
      { invoiceId: 'INV-1', customerId: 'C1', dueDate: '2026-06-01', amountText: '1,000.00' },
      { invoiceId: 'INV-2', customerId: 'C1', dueDate: '2026-03-01', amountText: '2,000.00' },
      { invoiceId: 'CM-1', customerId: 'C1', dueDate: '2026-06-01', amountText: '(200.00)' },
    ],
    snapshots,
    '2026-06-15',
  );
  assert.equal(res.schemaVersion, 'DomainResult/v1');
  assert.equal(res.pinnedSnapshotId, 'ar-2026-v1');
  assert.equal(res.data.totalFormatted, '2800.00');
  assert.equal(res.data.buckets['1-30'], '800.00');
  assert.equal(res.data.buckets['90+'], '2000.00');
  assert.equal(res.data.provisionFormatted, '1050.00');
});
