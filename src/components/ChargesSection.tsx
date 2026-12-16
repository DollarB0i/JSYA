import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  AdditionalCharge,
  ChargeKind,
  ChargeSplitMode,
  CurrencyCode,
  TaxConfig,
  TipConfig,
} from '../types/bill';
import { CURRENCIES, formatMoney } from '../utils/calculations';

interface ChargesSectionProps {
  currency: CurrencyCode;
  tax: TaxConfig;
  tip: TipConfig;
  additionalCharges: AdditionalCharge[];
  computedTaxAmount: number;
  computedTipAmount: number;
  onUpdateTax: (tax: TaxConfig) => void;
  onUpdateTip: (tip: TipConfig) => void;
  onAddCharge: (charge: Omit<AdditionalCharge, 'id'>) => void;
  onUpdateCharge: (id: string, patch: Partial<Omit<AdditionalCharge, 'id'>>) => void;
  onRemoveCharge: (id: string) => void;
}

const TIP_PRESETS = [0, 15, 18, 20, 25];

export function ChargesSection({
  currency,
  tax,
  tip,
  additionalCharges,
  computedTaxAmount,
  computedTipAmount,
  onUpdateTax,
  onUpdateTip,
  onAddCharge,
  onUpdateCharge,
  onRemoveCharge,
}: ChargesSectionProps) {
  const [chargeLabel, setChargeLabel] = useState('');
  const [chargeAmount, setChargeAmount] = useState('');
  const [chargeKind, setChargeKind] = useState<ChargeKind>('fee');
  const [chargeSplitMode, setChargeSplitMode] =
    useState<ChargeSplitMode>('proportional');
  const [chargeError, setChargeError] = useState<string | null>(null);

  const currencyCfg = CURRENCIES[currency];

  const handleAddCharge = (e: React.FormEvent) => {
    e.preventDefault();
    const label = chargeLabel.trim();
    const amount = Number(chargeAmount);
    if (!label) {
      setChargeError('Enter a charge or discount name.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setChargeError('Enter an amount greater than 0.');
      return;
    }

    onAddCharge({
      label,
      amount,
      kind: chargeKind,
      splitMode: chargeSplitMode,
    });

    setChargeLabel('');
    setChargeAmount('');
    setChargeError(null);
  };

  return (
    <section
      id="charges-section"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div>
        <h2 className="font-display text-base font-bold text-slate-900">
          Tax, Tip & Additional Charges
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Tax and tip scale proportionally by what each person ordered. Extra fees can split equally or proportionally.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Tax Card */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Sales Tax</span>
            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {formatMoney(computedTaxAmount, currency)}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => onUpdateTax({ ...tax, mode: 'percent' })}
                className={`h-8 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  tax.mode === 'percent'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                %
              </button>
              <button
                type="button"
                onClick={() => onUpdateTax({ ...tax, mode: 'fixed' })}
                className={`h-8 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  tax.mode === 'fixed'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {currencyCfg.symbol}
              </button>
            </div>

            <div className="relative flex-1">
              <label htmlFor="tax-value-input" className="sr-only">
                Tax value
              </label>
              <input
                id="tax-value-input"
                type="number"
                min={0}
                step="0.01"
                value={tax.value}
                onChange={(e) =>
                  onUpdateTax({
                    ...tax,
                    value: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 pr-8 font-mono text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                {tax.mode === 'percent' ? '%' : currencyCfg.symbol}
              </span>
            </div>
          </div>
        </div>

        {/* Tip Card */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Tip / Gratuity</span>
            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {formatMoney(computedTipAmount, currency)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {TIP_PRESETS.map((pct) => {
              const isSelected = tip.mode === 'percent' && tip.value === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onUpdateTip({ ...tip, mode: 'percent', value: pct })}
                  className={`h-8 rounded-md px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                    isSelected
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {pct}%
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => onUpdateTip({ ...tip, mode: 'percent' })}
                className={`h-8 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  tip.mode === 'percent'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                %
              </button>
              <button
                type="button"
                onClick={() => onUpdateTip({ ...tip, mode: 'fixed' })}
                className={`h-8 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  tip.mode === 'fixed'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {currencyCfg.symbol}
              </button>
            </div>

            <div className="relative flex-1">
              <label htmlFor="tip-value-input" className="sr-only">
                Tip value
              </label>
              <input
                id="tip-value-input"
                type="number"
                min={0}
                step="0.01"
                value={tip.value}
                onChange={(e) =>
                  onUpdateTip({
                    ...tip,
                    value: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 pr-8 font-mono text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                {tip.mode === 'percent' ? '%' : currencyCfg.symbol}
              </span>
            </div>

            {tip.mode === 'percent' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateTip({
                    ...tip,
                    base: tip.base === 'pre-tax' ? 'post-tax' : 'pre-tax',
                  })
                }
                className="h-9 shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 whitespace-nowrap"
                title="Toggle whether percentage tip is calculated before or after tax"
              >
                {tip.base === 'pre-tax' ? 'Pre-tax' : 'Post-tax'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Additional Charges & Discounts */}
      <div className="mt-6 border-t border-slate-200 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Additional Charges & Discounts
          </h3>
          <span className="text-xs text-slate-500">
            Delivery fees, corkage, or promo discounts
          </span>
        </div>

        <form onSubmit={handleAddCharge} className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label htmlFor="charge-label-input" className="sr-only">
              Charge label
            </label>
            <input
              id="charge-label-input"
              type="text"
              value={chargeLabel}
              onChange={(e) => {
                setChargeLabel(e.target.value);
                if (chargeError) setChargeError(null);
              }}
              placeholder="e.g. Delivery Fee"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="charge-amount-input" className="sr-only">
              Amount
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
                {currencyCfg.symbol}
              </span>
              <input
                id="charge-amount-input"
                type="number"
                min={0}
                step={currencyCfg.decimals === 0 ? '1' : '0.01'}
                value={chargeAmount}
                onChange={(e) => {
                  setChargeAmount(e.target.value);
                  if (chargeError) setChargeError(null);
                }}
                placeholder="0.00"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-7 pr-2.5 font-mono text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="charge-kind-select" className="sr-only">
              Charge type
            </label>
            <select
              id="charge-kind-select"
              value={chargeKind}
              onChange={(e) => setChargeKind(e.target.value as ChargeKind)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="fee">+ Fee</option>
              <option value="discount">− Discount</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="charge-split-select" className="sr-only">
              Split method
            </label>
            <select
              id="charge-split-select"
              value={chargeSplitMode}
              onChange={(e) => setChargeSplitMode(e.target.value as ChargeSplitMode)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="proportional">Proportional</option>
              <option value="equal">Split Equal</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {chargeError && (
          <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
            {chargeError}
          </p>
        )}

        {additionalCharges.length > 0 && (
          <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
            {additionalCharges.map((chg) => (
              <div
                key={chg.id}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium text-slate-900">
                    {chg.label}
                  </span>
                  <span className="text-xs text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      chg.kind === 'discount' ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {chg.kind === 'discount' ? 'Discount' : 'Fee'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCharge(chg.id, {
                        splitMode:
                          chg.splitMode === 'equal' ? 'proportional' : 'equal',
                      })
                    }
                    className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 whitespace-nowrap"
                    title="Click to toggle split method"
                  >
                    {chg.splitMode === 'equal' ? 'Split Equal' : 'Proportional'}
                  </button>

                  <span
                    className={`min-w-[74px] text-right font-mono text-sm font-semibold tabular-nums ${
                      chg.kind === 'discount' ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {chg.kind === 'discount' ? '−' : '+'}
                    {formatMoney(chg.amount, currency)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onRemoveCharge(chg.id)}
                    aria-label={`Remove ${chg.label}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
