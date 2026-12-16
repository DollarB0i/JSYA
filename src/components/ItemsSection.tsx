import React, { useState } from 'react';
import { AlertCircle, Check, Plus, Receipt, Trash2 } from 'lucide-react';
import type { BillItem, CurrencyCode, Friend } from '../types/bill';
import { CURRENCIES, formatMoney } from '../utils/calculations';

interface ItemsSectionProps {
  items: BillItem[];
  friends: Friend[];
  currency: CurrencyCode;
  onAddItem: (item: Omit<BillItem, 'id'>) => void;
  onUpdateItem: (id: string, patch: Partial<Omit<BillItem, 'id'>>) => void;
  onRemoveItem: (id: string) => void;
}

export function ItemsSection({
  items,
  friends,
  currency,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: ItemsSectionProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [assignEveryone, setAssignEveryone] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const currencyCfg = CURRENCIES[currency];

  const effectiveAssignedFriends = assignEveryone
    ? friends.map((f) => f.id)
    : selectedFriends.filter((id) => friends.some((f) => f.id === id));

  const toggleNewItemFriend = (friendId: string) => {
    if (assignEveryone) {
      // Switch from "everyone" to explicit list minus clicked friend
      setAssignEveryone(false);
      setSelectedFriends(friends.map((f) => f.id).filter((id) => id !== friendId));
      return;
    }
    setSelectedFriends((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedQty = Math.max(1, Math.floor(Number(quantity) || 1));
    const parsedPrice = Number(unitPrice);

    if (!trimmedName) {
      setFormError('Enter a dish or item name.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Enter a valid price (0 or greater).');
      return;
    }

    onAddItem({
      name: trimmedName,
      quantity: parsedQty,
      unitPrice: parsedPrice,
      assignedTo: effectiveAssignedFriends,
    });

    setName('');
    setQuantity('1');
    setUnitPrice('');
    setAssignEveryone(true);
    setSelectedFriends([]);
    setFormError(null);
  };

  const toggleItemFriend = (item: BillItem, friendId: string) => {
    const exists = item.assignedTo.includes(friendId);
    const next = exists
      ? item.assignedTo.filter((id) => id !== friendId)
      : [...item.assignedTo, friendId];
    onUpdateItem(item.id, { assignedTo: next });
  };

  const toggleItemAll = (item: BillItem) => {
    const validCount = item.assignedTo.filter((id) =>
      friends.some((f) => f.id === id)
    ).length;
    if (validCount === friends.length) {
      onUpdateItem(item.id, { assignedTo: [] });
    } else {
      onUpdateItem(item.id, { assignedTo: friends.map((f) => f.id) });
    }
  };

  const itemsSubtotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice),
    0
  );

  return (
    <section
      id="items-section"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Food & Drink Items
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Add each line from the receipt and tap the friends who shared it.
          </p>
        </div>
        <div className="text-right text-xs text-slate-500 tabular-nums">
          <span>{items.length} {items.length === 1 ? 'item' : 'items'}</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-slate-800">
            {formatMoney(itemsSubtotal, currency)}
          </span>
        </div>
      </div>

      {/* Add Item Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label
              htmlFor="new-item-name"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Item Name
            </label>
            <input
              id="new-item-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Spicy Vodka Rigatoni"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:col-span-4">
            <div>
              <label
                htmlFor="new-item-qty"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Qty
              </label>
              <input
                id="new-item-qty"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            <div>
              <label
                htmlFor="new-item-price"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Unit Price ({currencyCfg.symbol})
              </label>
              <input
                id="new-item-price"
                type="number"
                min={0}
                step={currencyCfg.decimals === 0 ? '1' : '0.01'}
                value={unitPrice}
                onChange={(e) => {
                  setUnitPrice(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder={currencyCfg.decimals === 0 ? '1800' : '18.50'}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {friends.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-3">
            <span className="mr-1 text-xs font-medium text-slate-500">
              Shared by:
            </span>
            <button
              type="button"
              onClick={() => {
                setAssignEveryone(true);
                setSelectedFriends([]);
              }}
              className={`h-7 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                assignEveryone
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Everyone
            </button>
            {friends.map((f) => {
              const active = effectiveAssignedFriends.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleNewItemFriend(f.id)}
                  aria-pressed={active}
                  className={`inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {active && <Check className="h-3 w-3" aria-hidden="true" />}
                  <span>{f.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {formError && (
          <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
            {formError}
          </p>
        )}
      </form>

      {/* Items List */}
      {items.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <Receipt className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No items on this bill yet
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            Enter dishes, drinks, or shared appetizers above to split them across your group.
          </p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200">
          {items.map((item) => {
            const lineTotal =
              Math.max(0, item.quantity) * Math.max(0, item.unitPrice);
            const validAssignees = item.assignedTo.filter((id) =>
              friends.some((f) => f.id === id)
            );
            const isUnassigned = validAssignees.length === 0;
            const perPersonShare =
              validAssignees.length > 0 ? lineTotal / validAssignees.length : 0;

            return (
              <div key={item.id} className="p-4 transition-colors hover:bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <input
                      type="text"
                      value={item.name}
                      aria-label={`Item name for ${item.name}`}
                      onChange={(e) =>
                        onUpdateItem(item.id, { name: e.target.value })
                      }
                      className="h-9 min-w-[140px] flex-1 rounded-md border border-transparent bg-transparent px-2 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-slate-300 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-slate-400">Qty</span>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`Quantity for ${item.name}`}
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateItem(item.id, {
                            quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                          })
                        }
                        className="h-9 w-14 rounded-md border border-slate-200 bg-white px-2 text-center font-mono text-xs font-medium text-slate-800 tabular-nums focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ×
                    </span>

                    <div className="relative flex items-center">
                      <span className="pointer-events-none absolute left-2.5 font-mono text-xs text-slate-400">
                        {currencyCfg.symbol}
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={currencyCfg.decimals === 0 ? '1' : '0.01'}
                        aria-label={`Unit price for ${item.name}`}
                        value={item.unitPrice}
                        onChange={(e) =>
                          onUpdateItem(item.id, {
                            unitPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="h-9 w-24 rounded-md border border-slate-200 bg-white pl-6 pr-2 text-right font-mono text-xs font-medium text-slate-800 tabular-nums focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="min-w-[82px] text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatMoney(lineTotal, currency)}
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Friend Assignment Row */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  {friends.length === 0 ? (
                    <span className="text-xs text-slate-500">
                      Add friends above to assign this item.
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleItemAll(item)}
                        className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 whitespace-nowrap"
                      >
                        {validAssignees.length === friends.length ? 'Clear' : 'All'}
                      </button>

                      {friends.map((friend) => {
                        const isAssigned = item.assignedTo.includes(friend.id);
                        return (
                          <button
                            key={friend.id}
                            type="button"
                            onClick={() => toggleItemFriend(item, friend.id)}
                            aria-pressed={isAssigned}
                            className={`inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              isAssigned
                                ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                                : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                            }`}
                          >
                            {isAssigned && (
                              <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            )}
                            <span>{friend.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="text-xs tabular-nums">
                    {isUnassigned ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Unassigned</span>
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        {formatMoney(perPersonShare, currency)} each ({validAssignees.length})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
