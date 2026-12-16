import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { ChargesSection } from './components/ChargesSection';
import { FriendsSection } from './components/FriendsSection';
import { ItemsSection } from './components/ItemsSection';
import { ResetBillModal } from './components/ResetBillModal';
import { SummaryPanel } from './components/SummaryPanel';
import type {
  AdditionalCharge,
  BillItem,
  BillState,
  CurrencyCode,
  TaxConfig,
  TipConfig,
} from './types/bill';
import {
  CURRENCIES,
  calculateBill,
  createEmptyBill,
  createId,
  createSampleBill,
} from './utils/calculations';

const STORAGE_KEY = 'fairtab_active_bill_v1';

function loadInitialBill(): BillState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleBill();
    const parsed = JSON.parse(raw) as Partial<BillState>;
    if (!parsed || !Array.isArray(parsed.friends) || !Array.isArray(parsed.items)) {
      return createSampleBill();
    }
    return {
      title: typeof parsed.title === 'string' ? parsed.title : 'Group Bill',
      currency:
        parsed.currency && parsed.currency in CURRENCIES
          ? (parsed.currency as CurrencyCode)
          : 'USD',
      friends: parsed.friends,
      paidById: parsed.paidById ?? null,
      items: parsed.items,
      tax: parsed.tax ?? { mode: 'percent', value: 0 },
      tip: parsed.tip ?? { mode: 'percent', value: 18, base: 'pre-tax' },
      additionalCharges: Array.isArray(parsed.additionalCharges)
        ? parsed.additionalCharges
        : [],
    };
  } catch {
    return createSampleBill();
  }
}

export default function App() {
  const [bill, setBill] = useState<BillState>(loadInitialBill);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bill));
    } catch {
      // Ignore storage quota errors
    }
  }, [bill]);

  const calculation = useMemo(() => calculateBill(bill), [bill]);

  const handleAddFriend = (name: string) => {
    const newFriend = {
      id: createId('fr'),
      name,
      settled: false,
    };
    setBill((prev) => ({
      ...prev,
      friends: [...prev.friends, newFriend],
      paidById: prev.paidById ?? newFriend.id,
    }));
  };

  const handleRemoveFriend = (friendId: string) => {
    setBill((prev) => ({
      ...prev,
      friends: prev.friends.filter((f) => f.id !== friendId),
      paidById: prev.paidById === friendId ? null : prev.paidById,
      items: prev.items.map((item) => ({
        ...item,
        assignedTo: item.assignedTo.filter((id) => id !== friendId),
      })),
    }));
  };

  const handleSetPaidBy = (friendId: string | null) => {
    setBill((prev) => ({
      ...prev,
      paidById: friendId,
    }));
  };

  const handleToggleFriendSettled = (friendId: string) => {
    setBill((prev) => ({
      ...prev,
      friends: prev.friends.map((f) =>
        f.id === friendId ? { ...f, settled: !f.settled } : f
      ),
    }));
  };

  const handleAddItem = (item: Omit<BillItem, 'id'>) => {
    setBill((prev) => ({
      ...prev,
      items: [...prev.items, { ...item, id: createId('item') }],
    }));
  };

  const handleUpdateItem = (
    id: string,
    patch: Partial<Omit<BillItem, 'id'>>
  ) => {
    setBill((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleRemoveItem = (id: string) => {
    setBill((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  const handleUpdateTax = (tax: TaxConfig) => {
    setBill((prev) => ({ ...prev, tax }));
  };

  const handleUpdateTip = (tip: TipConfig) => {
    setBill((prev) => ({ ...prev, tip }));
  };

  const handleAddCharge = (charge: Omit<AdditionalCharge, 'id'>) => {
    setBill((prev) => ({
      ...prev,
      additionalCharges: [
        ...prev.additionalCharges,
        { ...charge, id: createId('chg') },
      ],
    }));
  };

  const handleUpdateCharge = (
    id: string,
    patch: Partial<Omit<AdditionalCharge, 'id'>>
  ) => {
    setBill((prev) => ({
      ...prev,
      additionalCharges: prev.additionalCharges.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  };

  const handleRemoveCharge = (id: string) => {
    setBill((prev) => ({
      ...prev,
      additionalCharges: prev.additionalCharges.filter((c) => c.id !== id),
    }));
  };

  const handleConfirmReset = () => {
    setBill(createEmptyBill());
    setIsResetModalOpen(false);
  };

  const handleLoadSample = () => {
    setBill(createSampleBill());
  };

  const isBillEmpty =
    bill.friends.length === 0 &&
    bill.items.length === 0 &&
    bill.additionalCharges.length === 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            FairTab
          </a>

          <nav
            aria-label="Bill sections"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#friends-section"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Friends
            </a>
            <a
              href="#items-section"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Items
            </a>
            <a
              href="#charges-section"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Tax &amp; Tip
            </a>
            <a
              href="#summary-section"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Summary
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Bill</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Bill Metadata Header Toolbar */}
        <div className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0 flex-1">
            <label htmlFor="bill-title-input" className="sr-only">
              Bill title
            </label>
            <input
              id="bill-title-input"
              type="text"
              value={bill.title}
              onChange={(e) =>
                setBill((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Name this bill (e.g. Friday Dinner)"
              className="font-display w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xl font-bold tracking-tight text-slate-900 hover:border-slate-200 focus:border-slate-300 focus:bg-slate-50 focus:outline-none sm:text-2xl"
            />
            <div className="mt-1 flex flex-wrap items-center gap-2 px-1.5 text-xs text-slate-500 tabular-nums">
              <span>
                {bill.friends.length}{' '}
                {bill.friends.length === 1 ? 'friend' : 'friends'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {bill.items.length}{' '}
                {bill.items.length === 1 ? 'item' : 'items'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Proportional tax &amp; tip</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isBillEmpty && (
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load Sample Bill</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <label
                htmlFor="currency-select"
                className="text-xs font-medium text-slate-500 whitespace-nowrap"
              >
                Currency
              </label>
              <select
                id="currency-select"
                value={bill.currency}
                onChange={(e) =>
                  setBill((prev) => ({
                    ...prev,
                    currency: e.target.value as CurrencyCode,
                  }))
                }
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
              >
                {Object.values(CURRENCIES).map((cfg) => (
                  <option key={cfg.code} value={cfg.code}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Two-Column Workspace */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <FriendsSection
              friends={bill.friends}
              paidById={bill.paidById}
              onAddFriend={handleAddFriend}
              onRemoveFriend={handleRemoveFriend}
              onSetPaidBy={handleSetPaidBy}
            />

            <ItemsSection
              items={bill.items}
              friends={bill.friends}
              currency={bill.currency}
              onAddItem={handleAddItem}
              onUpdateItem={handleUpdateItem}
              onRemoveItem={handleRemoveItem}
            />

            <ChargesSection
              currency={bill.currency}
              tax={bill.tax}
              tip={bill.tip}
              additionalCharges={bill.additionalCharges}
              computedTaxAmount={calculation.taxAmount}
              computedTipAmount={calculation.tipAmount}
              onUpdateTax={handleUpdateTax}
              onUpdateTip={handleUpdateTip}
              onAddCharge={handleAddCharge}
              onUpdateCharge={handleUpdateCharge}
              onRemoveCharge={handleRemoveCharge}
            />
          </div>

          <div className="lg:col-span-5">
            <SummaryPanel
              bill={bill}
              calculation={calculation}
              onToggleFriendSettled={handleToggleFriendSettled}
            />
          </div>
        </div>
      </main>

      <ResetBillModal
        isOpen={isResetModalOpen}
        onCancel={() => setIsResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
