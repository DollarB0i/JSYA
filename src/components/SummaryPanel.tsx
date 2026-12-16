import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
} from 'lucide-react';
import type { BillCalculation, BillState } from '../types/bill';
import { formatBillSummaryText, formatMoney } from '../utils/calculations';

interface SummaryPanelProps {
  bill: BillState;
  calculation: BillCalculation;
  onToggleFriendSettled: (friendId: string) => void;
}

export function SummaryPanel({
  bill,
  calculation,
  onToggleFriendSettled,
}: SummaryPanelProps) {
  const [expandedFriendId, setExpandedFriendId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const payer = bill.friends.find((f) => f.id === bill.paidById) ?? null;

  const handleCopySummary = async () => {
    const summaryText = formatBillSummaryText(bill, calculation);
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy method if clipboard API is restricted
      const textarea = document.createElement('textarea');
      textarea.value = summaryText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <aside
      id="summary-section"
      className="space-y-5 lg:sticky lg:top-6"
    >
      {/* Totals Ledger Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Grand Total</p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatMoney(calculation.grandTotal, bill.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopySummary}
            disabled={bill.items.length === 0 && bill.friends.length === 0}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
        </div>

        <dl className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm">
          <div className="flex items-center justify-between text-slate-600">
            <dt>Items Subtotal</dt>
            <dd className="font-mono font-medium text-slate-900 tabular-nums">
              {formatMoney(calculation.itemsSubtotal, bill.currency)}
            </dd>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <dt>
              Tax{' '}
              <span className="text-xs text-slate-400">
                ({bill.tax.mode === 'percent' ? `${bill.tax.value}%` : 'fixed'})
              </span>
            </dt>
            <dd className="font-mono font-medium text-slate-900 tabular-nums">
              {formatMoney(calculation.taxAmount, bill.currency)}
            </dd>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <dt>
              Tip{' '}
              <span className="text-xs text-slate-400">
                ({bill.tip.mode === 'percent' ? `${bill.tip.value}%` : 'fixed'})
              </span>
            </dt>
            <dd className="font-mono font-medium text-slate-900 tabular-nums">
              {formatMoney(calculation.tipAmount, bill.currency)}
            </dd>
          </div>
          {calculation.netChargesAmount !== 0 && (
            <div className="flex items-center justify-between text-slate-600">
              <dt>Additional Charges</dt>
              <dd
                className={`font-mono font-medium tabular-nums ${
                  calculation.netChargesAmount < 0
                    ? 'text-emerald-700'
                    : 'text-slate-900'
                }`}
              >
                {formatMoney(calculation.netChargesAmount, bill.currency)}
              </dd>
            </div>
          )}
        </dl>

        {calculation.unassignedItemsCount > 0 && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                {calculation.unassignedItemsCount}{' '}
                {calculation.unassignedItemsCount === 1 ? 'item is' : 'items are'}{' '}
                unassigned
              </p>
              <p className="mt-0.5 text-amber-800">
                {formatMoney(calculation.unallocatedTotal, bill.currency)} is not
                yet allocated to anyone. Select friends on those items to finish
                the split.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Individual Breakdown Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900">
            Individual Breakdown
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {formatMoney(calculation.allocatedTotal, bill.currency)} split
          </span>
        </div>

        {calculation.friendBreakdowns.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Add friends to view each person&apos;s itemized total.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200">
            {calculation.friendBreakdowns.map((fb) => {
              const isExpanded = expandedFriendId === fb.friendId;
              const isPayer = payer?.id === fb.friendId;

              return (
                <div key={fb.friendId} className="bg-white first:rounded-t-lg last:rounded-b-lg">
                  <div className="flex items-center justify-between gap-2 px-3.5 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFriendId(isExpanded ? null : fb.friendId)
                      }
                      aria-expanded={isExpanded}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="text-slate-400">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {fb.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {isPayer
                            ? 'Paid the check'
                            : `${fb.itemDetails.length} ${
                                fb.itemDetails.length === 1 ? 'item' : 'items'
                              }`}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatMoney(fb.totalOwed, bill.currency)}
                      </span>

                      {!isPayer && fb.totalOwed > 0 && (
                        <button
                          type="button"
                          onClick={() => onToggleFriendSettled(fb.friendId)}
                          aria-pressed={fb.settled}
                          title={
                            fb.settled
                              ? 'Mark as unpaid'
                              : 'Mark as settled up'
                          }
                          className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                            fb.settled
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>{fb.settled ? 'Paid' : 'Settle'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs">
                      {fb.itemDetails.length > 0 ? (
                        <ul className="space-y-1.5">
                          {fb.itemDetails.map((detail) => (
                            <li
                              key={detail.itemId}
                              className="flex items-center justify-between gap-2 text-slate-600"
                            >
                              <span className="truncate">
                                {detail.itemName}
                                {detail.sharedWithCount > 1 && (
                                  <span className="ml-1 text-slate-400">
                                    (1/{detail.sharedWithCount})
                                  </span>
                                )}
                              </span>
                              <span className="shrink-0 font-mono font-medium text-slate-800 tabular-nums">
                                {formatMoney(detail.shareAmount, bill.currency)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-slate-500">No food items assigned.</p>
                      )}

                      <div className="mt-2.5 space-y-1 border-t border-slate-200/80 pt-2 text-slate-500">
                        <div className="flex justify-between">
                          <span>Items Subtotal</span>
                          <span className="font-mono tabular-nums">
                            {formatMoney(fb.itemsSubtotal, bill.currency)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Tax Share</span>
                          <span className="font-mono tabular-nums">
                            {formatMoney(fb.taxShare, bill.currency)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Tip Share</span>
                          <span className="font-mono tabular-nums">
                            {formatMoney(fb.tipShare, bill.currency)}
                          </span>
                        </div>
                        {fb.chargesShare !== 0 && (
                          <div className="flex justify-between">
                            <span>Additional Charges</span>
                            <span className="font-mono tabular-nums">
                              {formatMoney(fb.chargesShare, bill.currency)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Settlement Transfers */}
        {payer && calculation.transfers.length > 0 && (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <h3 className="text-xs font-semibold text-slate-700">
              Who Owes Whom
            </h3>
            <ul className="mt-2.5 space-y-2">
              {calculation.transfers.map((t) => (
                <li
                  key={t.fromId}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ${
                    t.settled
                      ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                      : 'border-slate-200 bg-slate-50/60 text-slate-800'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-semibold">{t.fromName}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <span className="truncate font-semibold">{t.toName}</span>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                      t.settled ? 'line-through opacity-70' : ''
                    }`}
                  >
                    {formatMoney(t.amount, bill.currency)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
