import type {
  BillCalculation,
  BillState,
  CurrencyCode,
  CurrencyConfig,
  FriendBreakdown,
  FriendItemShare,
  SettlementTransfer,
} from '../types/bill';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', decimals: 2 },
  CAD: { code: 'CAD', symbol: 'C$', label: 'CAD (C$)', decimals: 2 },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', decimals: 2 },
  INR: { code: 'INR', symbol: '₹', label: 'INR (₹)', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', label: 'JPY (¥)', decimals: 0 },
};

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const config = CURRENCIES[currency] ?? CURRENCIES.USD;
  const safe = Number.isFinite(amount) ? amount : 0;
  const isNegative = safe < -0.0001;
  const absVal = Math.abs(safe);
  const formatted = absVal.toLocaleString('en-US', {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  });
  return `${isNegative ? '-' : ''}${config.symbol}${formatted}`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyBill(): BillState {
  return {
    title: 'New Group Bill',
    currency: 'USD',
    friends: [],
    paidById: null,
    items: [],
    tax: { mode: 'percent', value: 0 },
    tip: { mode: 'percent', value: 18, base: 'pre-tax' },
    additionalCharges: [],
  };
}

export function createSampleBill(): BillState {
  const alexId = 'fr_alex';
  const mayaId = 'fr_maya';
  const jordanId = 'fr_jordan';
  const samId = 'fr_sam';

  return {
    title: 'Osteria Friday Dinner',
    currency: 'USD',
    friends: [
      { id: alexId, name: 'Alex', settled: true },
      { id: mayaId, name: 'Maya', settled: false },
      { id: jordanId, name: 'Jordan', settled: false },
      { id: samId, name: 'Sam', settled: false },
    ],
    paidById: alexId,
    items: [
      {
        id: 'item_burrata',
        name: 'Truffle Burrata & Focaccia',
        quantity: 1,
        unitPrice: 24.0,
        assignedTo: [alexId, mayaId, jordanId, samId],
      },
      {
        id: 'item_cacio',
        name: 'Cacio e Pepe Rigatoni',
        quantity: 1,
        unitPrice: 26.5,
        assignedTo: [alexId],
      },
      {
        id: 'item_salmon',
        name: 'Wood-Fired Wild Salmon',
        quantity: 1,
        unitPrice: 34.0,
        assignedTo: [mayaId],
      },
      {
        id: 'item_margherita',
        name: 'Diavola Sourdough Pizza',
        quantity: 1,
        unitPrice: 28.0,
        assignedTo: [jordanId, samId],
      },
      {
        id: 'item_wine',
        name: 'Chianti Classico Bottle',
        quantity: 1,
        unitPrice: 54.0,
        assignedTo: [alexId, mayaId, jordanId],
      },
      {
        id: 'item_tiramisu',
        name: 'Espresso Tiramisu',
        quantity: 2,
        unitPrice: 13.0,
        assignedTo: [mayaId, samId],
      },
    ],
    tax: { mode: 'percent', value: 8.875 },
    tip: { mode: 'percent', value: 20, base: 'pre-tax' },
    additionalCharges: [
      {
        id: 'chg_corkage',
        label: 'Table Water & Service',
        amount: 8.0,
        kind: 'fee',
        splitMode: 'equal',
      },
    ],
  };
}

/**
 * Distributes an exact integer total (in smallest currency units, e.g. cents)
 * across weighted buckets using the Largest Remainder (Hamilton) method so that
 * the distributed amounts sum strictly to `totalUnits`.
 */
function distributeUnitsByWeights(totalUnits: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];

  const totalWeight = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (totalWeight <= 0) {
    // Fallback to equal split if weights are all zero
    const equalWeights = weights.map(() => 1);
    return distributeUnitsByWeights(totalUnits, equalWeights);
  }

  const sign = totalUnits < 0 ? -1 : 1;
  const absTotal = Math.abs(totalUnits);

  const exactShares = weights.map((w) => (absTotal * Math.max(0, w)) / totalWeight);
  const floored = exactShares.map((val) => Math.floor(val));
  const assignedSum = floored.reduce((acc, val) => acc + val, 0);
  let remainder = absTotal - assignedSum;

  const remainders = exactShares.map((val, idx) => ({
    idx,
    rem: val - floored[idx],
    weight: weights[idx],
  }));

  remainders.sort((a, b) => {
    if (b.rem !== a.rem) return b.rem - a.rem;
    return b.weight - a.weight;
  });

  for (let i = 0; i < remainder; i++) {
    floored[remainders[i % n].idx] += 1;
  }

  return floored.map((u) => (u === 0 ? 0 : u * sign));
}

export function calculateBill(bill: BillState): BillCalculation {
  const currency = CURRENCIES[bill.currency] ?? CURRENCIES.USD;
  const factor = Math.pow(10, currency.decimals);
  const toUnits = (val: number) => Math.round((Number.isFinite(val) ? val : 0) * factor);
  const fromUnits = (units: number) => units / factor;

  const friendIds = new Set(bill.friends.map((f) => f.id));
  const friendIndexMap = new Map<string, number>();
  bill.friends.forEach((f, idx) => friendIndexMap.set(f.id, idx));

  const itemUnitsByFriend = new Array<number>(bill.friends.length).fill(0);
  const itemDetailsByFriend: FriendItemShare[][] = bill.friends.map(() => []);

  let itemsSubtotalUnits = 0;
  let assignedSubtotalUnits = 0;
  let unassignedItemsCount = 0;

  for (const item of bill.items) {
    const lineUnits = toUnits(Math.max(0, item.quantity) * Math.max(0, item.unitPrice));
    itemsSubtotalUnits += lineUnits;

    const validAssignees = item.assignedTo.filter((id) => friendIds.has(id));
    if (validAssignees.length === 0) {
      unassignedItemsCount += 1;
      continue;
    }

    assignedSubtotalUnits += lineUnits;
    const equalWeights = validAssignees.map(() => 1);
    const splitUnits = distributeUnitsByWeights(lineUnits, equalWeights);

    validAssignees.forEach((fId, idx) => {
      const fIdx = friendIndexMap.get(fId);
      if (fIdx === undefined) return;
      const shareUnits = splitUnits[idx];
      itemUnitsByFriend[fIdx] += shareUnits;
      itemDetailsByFriend[fIdx].push({
        itemId: item.id,
        itemName: item.name || 'Untitled Item',
        itemTotal: fromUnits(lineUnits),
        sharedWithCount: validAssignees.length,
        shareAmount: fromUnits(shareUnits),
      });
    });
  }

  const unassignedSubtotalUnits = itemsSubtotalUnits - assignedSubtotalUnits;

  // Tax calculation
  const taxVal = Math.max(0, Number.isFinite(bill.tax.value) ? bill.tax.value : 0);
  const taxUnits =
    bill.tax.mode === 'percent'
      ? Math.round((itemsSubtotalUnits * taxVal) / 100)
      : toUnits(taxVal);

  // Tip calculation
  const tipVal = Math.max(0, Number.isFinite(bill.tip.value) ? bill.tip.value : 0);
  const tipBaseUnits =
    bill.tip.base === 'post-tax' ? itemsSubtotalUnits + taxUnits : itemsSubtotalUnits;
  const tipUnits =
    bill.tip.mode === 'percent'
      ? Math.round((tipBaseUnits * tipVal) / 100)
      : toUnits(tipVal);

  // Additional charges
  let netChargesUnits = 0;
  const chargeUnitsByFriend = new Array<number>(bill.friends.length).fill(0);

  // Allocate tax, tip, and charges across friends if there are friends & assigned items
  const taxUnitsByFriend = new Array<number>(bill.friends.length).fill(0);
  const tipUnitsByFriend = new Array<number>(bill.friends.length).fill(0);

  if (bill.friends.length > 0) {
    // Only allocate the portion of tax/tip corresponding to assigned items (if all items are assigned, that's 100%)
    const assignedRatio =
      itemsSubtotalUnits > 0 ? assignedSubtotalUnits / itemsSubtotalUnits : 0;

    const allocatableTaxUnits =
      unassignedSubtotalUnits === 0 ? taxUnits : Math.round(taxUnits * assignedRatio);
    const allocatableTipUnits =
      unassignedSubtotalUnits === 0 ? tipUnits : Math.round(tipUnits * assignedRatio);

    if (assignedSubtotalUnits > 0) {
      const taxSplit = distributeUnitsByWeights(allocatableTaxUnits, itemUnitsByFriend);
      const tipSplit = distributeUnitsByWeights(allocatableTipUnits, itemUnitsByFriend);
      for (let i = 0; i < bill.friends.length; i++) {
        taxUnitsByFriend[i] = taxSplit[i];
        tipUnitsByFriend[i] = tipSplit[i];
      }
    }

    for (const charge of bill.additionalCharges) {
      const rawAmount = Math.max(0, Number.isFinite(charge.amount) ? charge.amount : 0);
      const signedUnits = toUnits(rawAmount) * (charge.kind === 'discount' ? -1 : 1);
      netChargesUnits += signedUnits;

      if (charge.splitMode === 'equal') {
        const equalSplit = distributeUnitsByWeights(
          signedUnits,
          bill.friends.map(() => 1)
        );
        for (let i = 0; i < bill.friends.length; i++) {
          chargeUnitsByFriend[i] += equalSplit[i];
        }
      } else {
        // Proportional to assigned items (or equal if no items assigned yet)
        const allocatableChargeUnits =
          itemsSubtotalUnits > 0 && unassignedSubtotalUnits > 0
            ? Math.round(signedUnits * assignedRatio)
            : signedUnits;

        const weights =
          assignedSubtotalUnits > 0 ? itemUnitsByFriend : bill.friends.map(() => 1);
        const propSplit = distributeUnitsByWeights(allocatableChargeUnits, weights);
        for (let i = 0; i < bill.friends.length; i++) {
          chargeUnitsByFriend[i] += propSplit[i];
        }
      }
    }
  } else {
    for (const charge of bill.additionalCharges) {
      const rawAmount = Math.max(0, Number.isFinite(charge.amount) ? charge.amount : 0);
      netChargesUnits += toUnits(rawAmount) * (charge.kind === 'discount' ? -1 : 1);
    }
  }

  const grandTotalUnits = Math.max(
    0,
    itemsSubtotalUnits + taxUnits + tipUnits + netChargesUnits
  );

  const friendBreakdowns: FriendBreakdown[] = bill.friends.map((friend, idx) => {
    const totalUnits = Math.max(
      0,
      itemUnitsByFriend[idx] +
        taxUnitsByFriend[idx] +
        tipUnitsByFriend[idx] +
        chargeUnitsByFriend[idx]
    );

    return {
      friendId: friend.id,
      name: friend.name,
      settled: friend.settled,
      itemsSubtotal: fromUnits(itemUnitsByFriend[idx]),
      taxShare: fromUnits(taxUnitsByFriend[idx]),
      tipShare: fromUnits(tipUnitsByFriend[idx]),
      chargesShare: fromUnits(chargeUnitsByFriend[idx]),
      totalOwed: fromUnits(totalUnits),
      itemDetails: itemDetailsByFriend[idx],
    };
  });

  const allocatedTotalUnits = friendBreakdowns.reduce(
    (sum, fb) => sum + toUnits(fb.totalOwed),
    0
  );
  const unallocatedTotalUnits = Math.max(0, grandTotalUnits - allocatedTotalUnits);

  const payer = bill.friends.find((f) => f.id === bill.paidById) ?? null;
  const transfers: SettlementTransfer[] = [];

  if (payer) {
    for (const fb of friendBreakdowns) {
      if (fb.friendId === payer.id) continue;
      if (fb.totalOwed <= 0.0001) continue;
      transfers.push({
        fromId: fb.friendId,
        fromName: fb.name,
        toId: payer.id,
        toName: payer.name,
        amount: fb.totalOwed,
        settled: fb.settled,
      });
    }
  }

  return {
    itemsSubtotal: fromUnits(itemsSubtotalUnits),
    assignedSubtotal: fromUnits(assignedSubtotalUnits),
    unassignedSubtotal: fromUnits(unassignedSubtotalUnits),
    unassignedItemsCount,
    taxAmount: fromUnits(taxUnits),
    tipAmount: fromUnits(tipUnits),
    netChargesAmount: fromUnits(netChargesUnits),
    grandTotal: fromUnits(grandTotalUnits),
    allocatedTotal: fromUnits(allocatedTotalUnits),
    unallocatedTotal: fromUnits(unallocatedTotalUnits),
    friendBreakdowns,
    transfers,
  };
}

export function formatBillSummaryText(bill: BillState, calc: BillCalculation): string {
  const lines: string[] = [];
  const title = bill.title.trim() || 'Group Bill';
  lines.push(`${title} — Bill Split Summary`);
  lines.push(`Grand Total: ${formatMoney(calc.grandTotal, bill.currency)}`);
  lines.push(
    `Subtotal: ${formatMoney(calc.itemsSubtotal, bill.currency)} · Tax: ${formatMoney(calc.taxAmount, bill.currency)} · Tip: ${formatMoney(calc.tipAmount, bill.currency)}`
  );

  if (calc.netChargesAmount !== 0) {
    lines.push(
      `Additional Charges: ${formatMoney(calc.netChargesAmount, bill.currency)}`
    );
  }

  const payer = bill.friends.find((f) => f.id === bill.paidById);
  if (payer) {
    lines.push(`Paid by: ${payer.name}`);
  }

  if (calc.friendBreakdowns.length > 0) {
    lines.push('');
    lines.push('Individual Shares:');
    for (const fb of calc.friendBreakdowns) {
      const status =
        payer && fb.friendId === payer.id
          ? ' (Paid check)'
          : fb.settled
            ? ' (Settled)'
            : '';
      lines.push(
        `- ${fb.name}: ${formatMoney(fb.totalOwed, bill.currency)}${status}`
      );
    }
  }

  if (calc.transfers.length > 0) {
    lines.push('');
    lines.push('Settlements:');
    for (const t of calc.transfers) {
      lines.push(
        `- ${t.fromName} owes ${t.toName} ${formatMoney(t.amount, bill.currency)}${t.settled ? ' [Settled]' : ''}`
      );
    }
  }

  return lines.join('\n');
}
