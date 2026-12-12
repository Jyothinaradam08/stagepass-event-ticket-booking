import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { cancelBookingApi, getMyBookingsApi } from '../api/bookings.api';
import { ConfirmModal } from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import { BookingItem } from '../types';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  isEventStarted,
} from '../utils/format';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyBookingsApi();
      setBookings(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load bookings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await cancelBookingApi(cancelTarget.id);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      showToast('Booking cancelled and seats restored.', 'success');
      setCancelTarget(null);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to cancel booking'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your reserved tickets, total locked-in prices, and pre-event cancellations.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Ticket className="h-4 w-4" />
          Browse More Events
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Bookings</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{bookings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Confirmed</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">{confirmedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Cancelled</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-500">{cancelledCount}</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <Ticket className="mx-auto h-12 w-12 text-slate-400" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Explore upcoming concerts, conferences, sports, and workshops to reserve your first
            tickets.
          </p>
          <Link
            to="/events"
            className="mt-5 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const ev = booking.event;
            const started = ev ? isEventStarted(ev.dateTime) : true;
            const canCancel = booking.status === 'CONFIRMED' && !started;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {booking.status === 'CONFIRMED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        CONFIRMED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                        <XCircle className="h-3.5 w-3.5" />
                        CANCELLED
                      </span>
                    )}
                    {ev && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                        {ev.eventCode}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      Booked {formatDateTime(booking.bookedAt)}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    {ev ? (
                      <Link to={`/events/${ev.id}`} className="hover:text-brand-600">
                        {ev.name}
                      </Link>
                    ) : (
                      'Event Unavailable'
                    )}
                  </h2>

                  {ev && (
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-brand-500" />
                        {formatDateTime(ev.dateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-brand-500" />
                        {ev.venue}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-start gap-3 border-t border-slate-100 pt-4 sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-xs font-medium text-slate-500">
                      {booking.tickets} ticket(s) × {formatCurrency(booking.unitPrice)}
                    </p>
                    <p className="text-xl font-extrabold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                    >
                      Cancel Booking
                    </button>
                  ) : booking.status === 'CONFIRMED' && started ? (
                    <span className="text-xs font-medium text-slate-400">
                      Event already started
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {cancelTarget && (
        <ConfirmModal
          title="Cancel Booking?"
          message={`Are you sure you want to cancel ${cancelTarget.tickets} ticket(s) for "${
            cancelTarget.event?.name ?? 'this event'
          }"? Your seats will be released back into availability.`}
          confirmLabel="Cancel Booking"
          loading={cancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
}
