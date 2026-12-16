export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'INR' | 'JPY';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
}

export interface Friend {
  id: string;
  name: string;
  settled: boolean;
}

export interface BillItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  assignedTo: string[];
}

export type ChargeKind = 'fee' | 'discount';
export type ChargeSplitMode = 'proportional' | 'equal';

export interface AdditionalCharge {
  id: string;
  label: string;
  amount: number;
  kind: ChargeKind;
  splitMode: ChargeSplitMode;
}

export interface TaxConfig {
  mode: 'percent' | 'fixed';
  value: number;
}

export interface TipConfig {
  mode: 'percent' | 'fixed';
  value: number;
  base: 'pre-tax' | 'post-tax';
}

export interface BillState {
  title: string;
  currency: CurrencyCode;
  friends: Friend[];
  paidById: string | null;
  items: BillItem[];
  tax: TaxConfig;
  tip: TipConfig;
  additionalCharges: AdditionalCharge[];
}

export interface FriendItemShare {
  itemId: string;
  itemName: string;
  itemTotal: number;
  sharedWithCount: number;
  shareAmount: number;
}

export interface FriendBreakdown {
  friendId: string;
  name: string;
  settled: boolean;
  itemsSubtotal: number;
  taxShare: number;
  tipShare: number;
  chargesShare: number;
  totalOwed: number;
  itemDetails: FriendItemShare[];
}

export interface SettlementTransfer {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number;
  settled: boolean;
}

export interface BillCalculation {
  itemsSubtotal: number;
  assignedSubtotal: number;
  unassignedSubtotal: number;
  unassignedItemsCount: number;
  taxAmount: number;
  tipAmount: number;
  netChargesAmount: number;
  grandTotal: number;
  allocatedTotal: number;
  unallocatedTotal: number;
  friendBreakdowns: FriendBreakdown[];
  transfers: SettlementTransfer[];
}
