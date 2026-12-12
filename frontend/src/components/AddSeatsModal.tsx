import React, { useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import { addSeatsApi } from '../api/events.api';
import { useToast } from '../context/ToastContext';
import { EventItem } from '../types';
import { extractErrorMessage } from '../utils/format';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onUpdated: (updatedEvent: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onUpdated }: AddSeatsModalProps) {
  const { showToast } = useToast();
  const [seats, setSeats] = useState(25);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Please enter a whole number of at least 1 seat.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const updated = await addSeatsApi(event.id, seats);
      showToast(`Added ${seats} seats to ${event.name}`, 'success');
      onUpdated(updated);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to add seats');
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="animate-fade-in w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="add-seats-title" className="text-lg font-bold text-slate-900">
              Add Seats
            </h2>
            <p className="text-sm text-slate-600">{event.name}</p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-600">
          Current available seats:{' '}
          <strong className="text-slate-900">{event.availableSeats}</strong>
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="seats-to-add" className="block text-sm font-semibold text-slate-700">
              Seats to Add
            </label>
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              value={seats}
              onChange={(e) => setSeats(parseInt(e.target.value, 10) || 0)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-slate-300"
            >
              <PlusCircle className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
