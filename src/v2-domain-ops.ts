export interface MoneyAmount {
  readonly minorUnits: bigint;
  readonly scale: number;
  readonly currency: string;
}

export interface AgingRuleSnapshot {
  readonly snapshotId: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly bucketRatesBps: Readonly<Record<string, number>>;
}

export interface ReceivableItem {
  readonly invoiceId: string;
  readonly customerId: string;
  readonly dueDate: string;
  readonly amountText: string;
  readonly currency?: string;
}

export interface DomainResultV1<T> {
  readonly schemaVersion: 'DomainResult/v1';
  readonly domain: 'ar-aging';
  readonly pinnedSnapshotId: string;
  readonly asOfDate: string;
  readonly data: T;
  readonly warnings: readonly string[];
}

export function parseMoneyFixed(raw: string, currency = 'CNY', scale = 2): MoneyAmount {
  const trimmed = raw.trim();
  const isParenNeg = trimmed.startsWith('(') && trimmed.endsWith(')');
  const stripped = (isParenNeg ? trimmed.slice(1, -1) : trimmed)
    .replace(/[,_\s]/g, '')
    .replace(/^[¥$€£]/, '');
  const isMinusNeg = stripped.startsWith('-');
  const unsigned = stripped.replace(/^[+-]/, '');
  if (!/^\d+(\.\d+)?$/.test(unsigned)) {
    throw new Error(`Invalid monetary value: ${raw}`);
  }
  const [intPart, fracPart = ''] = unsigned.split('.');
  const paddedFrac = fracPart.padEnd(scale, '0').slice(0, scale);
  let units = BigInt(intPart ?? '0') * 10n ** BigInt(scale) + BigInt(paddedFrac || '0');
  if (isParenNeg || isMinusNeg) {
    units = -units;
  }
  return { minorUnits: units, scale, currency };
}

export function formatMoneyFixed(amount: MoneyAmount): string {
  const neg = amount.minorUnits < 0n;
  const abs = neg ? -amount.minorUnits : amount.minorUnits;
  const factor = 10n ** BigInt(amount.scale);
  const whole = abs / factor;
  const frac = (abs % factor).toString().padStart(amount.scale, '0');
  return `${neg ? '-' : ''}${whole.toString()}.${frac}`;
}

export function selectAgingSnapshot(
  snapshots: readonly AgingRuleSnapshot[],
  asOfDate: string,
  pinnedSnapshotId?: string,
): AgingRuleSnapshot {
  if (pinnedSnapshotId) {
    const pinned = snapshots.find((s) => s.snapshotId === pinnedSnapshotId);
    if (!pinned) {
      throw new Error(`Pinned aging snapshot not found: ${pinnedSnapshotId}`);
    }
    return pinned;
  }
  const active = snapshots.find((s) => asOfDate >= s.effectiveFrom && asOfDate <= s.effectiveTo);
  if (!active) {
    throw new Error(`No active aging rule snapshot for date ${asOfDate}`);
  }
  return active;
}

function diffDays(asOfDate: string, dueDate: string): number {
  const ms = Date.parse(`${asOfDate}T00:00:00Z`) - Date.parse(`${dueDate}T00:00:00Z`);
  return Math.floor(ms / 86_400_000);
}

function bucketForDays(overdueDays: number): string {
  if (overdueDays <= 0) return 'current';
  if (overdueDays <= 30) return '1-30';
  if (overdueDays <= 60) return '31-60';
  if (overdueDays <= 90) return '61-90';
  return '90+';
}

export interface AgingSummary {
  readonly totalMinorUnits: string;
  readonly totalFormatted: string;
  readonly provisionMinorUnits: string;
  readonly provisionFormatted: string;
  readonly buckets: Readonly<Record<string, string>>;
}

export function computeArAgingV2(
  items: readonly ReceivableItem[],
  snapshots: readonly AgingRuleSnapshot[],
  asOfDate: string,
  pinnedSnapshotId?: string,
): DomainResultV1<AgingSummary> {
  const snapshot = selectAgingSnapshot(snapshots, asOfDate, pinnedSnapshotId);
  const warnings: string[] = [];
  if (asOfDate < snapshot.effectiveFrom || asOfDate > snapshot.effectiveTo) {
    warnings.push(`Pinned snapshot ${snapshot.snapshotId} is outside active window ${snapshot.effectiveFrom}..${snapshot.effectiveTo}.`);
  }

  const bucketTotals = new Map<string, bigint>([
    ['current', 0n],
    ['1-30', 0n],
    ['31-60', 0n],
    ['61-90', 0n],
    ['90+', 0n],
  ]);

  let total = 0n;
  let provision = 0n;
  const currency = items[0]?.currency ?? 'CNY';

  for (const item of items) {
    const parsed = parseMoneyFixed(item.amountText, item.currency ?? currency);
    const days = diffDays(asOfDate, item.dueDate);
    const bucket = bucketForDays(days);
    bucketTotals.set(bucket, (bucketTotals.get(bucket) ?? 0n) + parsed.minorUnits);
    total += parsed.minorUnits;
    const rateBps = BigInt(snapshot.bucketRatesBps[bucket] ?? 0);
    if (parsed.minorUnits > 0n) {
      provision += (parsed.minorUnits * rateBps + 5000n) / 10000n;
    }
  }

  const bucketsObj: Record<string, string> = {};
  for (const [key, val] of bucketTotals.entries()) {
    bucketsObj[key] = formatMoneyFixed({ minorUnits: val, scale: 2, currency });
  }

  return {
    schemaVersion: 'DomainResult/v1',
    domain: 'ar-aging',
    pinnedSnapshotId: snapshot.snapshotId,
    asOfDate,
    data: {
      totalMinorUnits: total.toString(),
      totalFormatted: formatMoneyFixed({ minorUnits: total, scale: 2, currency }),
      provisionMinorUnits: provision.toString(),
      provisionFormatted: formatMoneyFixed({ minorUnits: provision, scale: 2, currency }),
      buckets: bucketsObj,
    },
    warnings,
  };
}
