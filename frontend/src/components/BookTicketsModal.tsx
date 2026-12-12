import React, { useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import { bookTicketsApi } from '../api/bookings.api';
import { useToast } from '../context/ToastContext';
import { BookingItem, EventItem } from '../types';
import { extractErrorMessage, formatCurrency, formatDateTime } from '../utils/format';

interface BookTicketsModalProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: (booking: BookingItem) => void;
}

export function BookTicketsModal({ event, onClose, onSuccess }: BookTicketsModalProps) {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxSeats = Math.max(1, event.availableSeats);
  const totalPrice = event.ticketPrice * tickets;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const booking = await bookTicketsApi(event.id, tickets);
      showToast(
        `Confirmed ${booking.tickets} ticket(s) for ${event.name}!`,
        'success',
      );
      onSuccess(booking);
    } catch (err) {
      const message = extractErrorMessage(err, 'Could not complete booking');
      setError(message);
      showToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="animate-fade-in w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
              {event.eventCode}
            </span>
            <h2 id="book-modal-title" className="mt-2 text-xl font-bold text-slate-900">
              Book Tickets
            </h2>
            <p className="text-sm text-slate-600">{event.name}</p>
          </div>
          <button
            type="button"
            aria-label="Close booking modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-600">
          <p className="font-medium text-slate-800">{formatDateTime(event.dateTime)}</p>
          <p className="mt-0.5">{event.venue}</p>
          <p className="mt-1 font-semibold text-brand-700">
            {event.availableSeats} seat(s) available · {formatCurrency(event.ticketPrice)} each
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="modal-ticket-count"
              className="block text-sm font-semibold text-slate-700"
            >
              Number of Tickets
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease ticket quantity"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="modal-ticket-count"
                type="number"
                min={1}
                max={maxSeats}
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    setTickets(Math.min(maxSeats, Math.max(1, val)));
                  }
                }}
                className="h-10 w-24 rounded-xl border border-slate-300 text-center text-base font-bold text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
              <button
                type="button"
                aria-label="Increase ticket quantity"
                onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-sm font-medium text-slate-600">Total Price</span>
            <span className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || event.availableSeats < 1}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Ticket className="h-4 w-4" />
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
