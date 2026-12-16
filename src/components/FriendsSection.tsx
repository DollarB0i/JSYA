import React, { useState } from 'react';
import { Check, Plus, UserPlus, Users, X } from 'lucide-react';
import type { Friend } from '../types/bill';

interface FriendsSectionProps {
  friends: Friend[];
  paidById: string | null;
  onAddFriend: (name: string) => void;
  onRemoveFriend: (id: string) => void;
  onSetPaidBy: (id: string | null) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function FriendsSection({
  friends,
  paidById,
  onAddFriend,
  onRemoveFriend,
  onSetPaidBy,
}: FriendsSectionProps) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Enter a name to add a friend.');
      return;
    }
    const duplicate = friends.some(
      (f) => f.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError(`"${trimmed}" is already on this bill.`);
      return;
    }
    onAddFriend(trimmed);
    setNameInput('');
    setError(null);
  };

  return (
    <section
      id="friends-section"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Friends on This Bill
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Add everyone splitting the tab and mark who paid the restaurant.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {friends.length} {friends.length === 1 ? 'person' : 'people'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="add-friend-input" className="sr-only">
            Friend name
          </label>
          <input
            id="add-friend-input"
            type="text"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Add a friend's name (e.g. Priya)"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Friend</span>
        </button>
      </form>

      {error && (
        <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}

      {friends.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No friends added yet
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            Add at least two people above so you can assign shared dishes and see who owes whom.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {friends.map((friend) => {
            const isPayer = paidById === friend.id;
            return (
              <div
                key={friend.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
                  isPayer
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isPayer
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {getInitials(friend.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {friend.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {isPayer ? 'Paid the check' : 'Split participant'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetPaidBy(isPayer ? null : friend.id)}
                    aria-pressed={isPayer}
                    className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isPayer
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                    title={
                      isPayer
                        ? 'Unset as bill payer'
                        : `Mark ${friend.name} as who paid the bill`
                    }
                  >
                    {isPayer && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{isPayer ? 'Payer' : 'Set Payer'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveFriend(friend.id)}
                    aria-label={`Remove ${friend.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {friends.length > 0 && !paidById && (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <UserPlus className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            Tip: Click <strong className="font-semibold text-slate-700">Set Payer</strong> on whoever paid the check to generate exact transfer instructions.
          </span>
        </div>
      )}
    </section>
  );
}
