import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { bookTicketsApi } from '../api/bookings.api';
import { getEventByIdApi } from '../api/events.api';
import { useToast } from '../context/ToastContext';
import { BookingItem, EventItem } from '../types';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  getEventImage,
  isEventStarted,
} from '../utils/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tickets, setTickets] = useState(1);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    getEventByIdApi(id)
      .then((data) => {
        if (active) setEvent(data);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load event details'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-rose-600">{error || 'Event not found'}</p>
        <Link
          to="/events"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const soldOut = event.availableSeats <= 0;
  const started = isEventStarted(event.dateTime);
  const unavailable = soldOut || started;
  const maxSeats = Math.max(1, event.availableSeats);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookingSubmitting(true);
    try {
      const booking = await bookTicketsApi(event.id, tickets);
      setConfirmedBooking(booking);
      setEvent((prev) =>
        prev
          ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - booking.tickets) }
          : prev,
      );
      setTickets(1);
      showToast(`Confirmed ${booking.tickets} ticket(s) for ${event.name}!`, 'success');
    } catch (err) {
      const message = extractErrorMessage(err, 'Could not complete booking');
      setBookingError(message);
      showToast(message, 'error');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Left: Details */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <div className="relative h-72 w-full bg-slate-100 sm:h-80">
            <img
              src={getEventImage(event.imageUrl, event.category)}
              alt={event.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute left-5 top-5 flex gap-2">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow">
                {event.category}
              </span>
              <span className="rounded-full bg-slate-900/80 px-3 py-1 font-mono text-xs font-semibold text-white">
                {event.eventCode}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <h1 className="text-3xl font-extrabold text-slate-900">{event.name}</h1>

            <div className="mt-5 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-5 w-5 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Date & Time</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDateTime(event.dateTime)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-5 w-5 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Venue</p>
                  <p className="text-sm font-semibold text-slate-900">{event.venue}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-5 w-5 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Availability</p>
                  <p
                    className={`text-sm font-bold ${
                      soldOut ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {soldOut ? 'Sold Out' : `${event.availableSeats} seats left`}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-lg font-bold text-slate-900">About This Event</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {event.description ||
                  'Join fellow attendees for an unforgettable live experience. Instant digital booking confirmation and pre-event cancellation flexibility included.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Booking Card */}
        <div className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/40">
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
            <span className="text-sm font-medium text-slate-600">Ticket Price</span>
            <span className="text-3xl font-extrabold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          {confirmedBooking && (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                Booking Confirmed!
              </div>
              <p className="mt-1 text-xs text-emerald-700">
                Reserved {confirmedBooking.tickets} ticket(s) for{' '}
                <strong>{formatCurrency(confirmedBooking.totalPrice)}</strong>.
              </p>
              <Link
                to="/bookings"
                className="mt-3 inline-block text-xs font-bold text-emerald-800 underline"
              >
                Go to My Bookings →
              </Link>
            </div>
          )}

          <form onSubmit={handleBook} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="detail-ticket-qty"
                className="block text-sm font-semibold text-slate-700"
              >
                Select Tickets
              </label>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  disabled={unavailable}
                  aria-label="Decrease tickets"
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="detail-ticket-qty"
                  type="number"
                  disabled={unavailable}
                  min={1}
                  max={maxSeats}
                  value={tickets}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) {
                      setTickets(Math.min(maxSeats, Math.max(1, parsed)));
                    }
                  }}
                  className="h-11 flex-1 rounded-xl border border-slate-300 text-center text-base font-bold text-slate-900 focus:border-brand-500 focus:outline-none disabled:bg-slate-100"
                />
                <button
                  type="button"
                  disabled={unavailable}
                  aria-label="Increase tickets"
                  onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {tickets} × {formatCurrency(event.ticketPrice)}
                </span>
                <span>{formatCurrency(tickets * event.ticketPrice)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(tickets * event.ticketPrice)}</span>
              </div>
            </div>

            {bookingError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
              >
                {bookingError}
              </div>
            )}

            <button
              type="submit"
              disabled={unavailable || bookingSubmitting}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold shadow-sm transition ${
                unavailable
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                  : 'bg-brand-600 text-white hover:bg-brand-700'
              }`}
            >
              <Ticket className="h-4 w-4" />
              {started
                ? 'Event Has Already Started'
                : soldOut
                  ? 'Sold Out'
                  : bookingSubmitting
                    ? 'Reserving Seats...'
                    : 'Book Tickets Now'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
