import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types';
import { formatCurrency, formatDateTime, getEventImage, isEventStarted } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const soldOut = event.availableSeats <= 0;
  const started = isEventStarted(event.dateTime);
  const unavailable = soldOut || started;
  const lowSeats = !soldOut && event.availableSeats <= 15;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/events/${event.id}`} className="relative block h-48 overflow-hidden bg-slate-100">
        <img
          src={getEventImage(event.imageUrl, event.category)}
          alt={event.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-sm">
            {event.category}
          </span>
          <span className="rounded-full bg-slate-900/75 px-2.5 py-1 font-mono text-xs font-medium text-white">
            {event.eventCode}
          </span>
        </div>
        <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-sm font-bold text-slate-900 shadow-sm">
          {formatCurrency(event.ticketPrice)}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link to={`/events/${event.id}`} className="hover:text-brand-600">
          <h3 className="line-clamp-2 text-lg font-bold text-slate-900 transition">
            {event.name}
          </h3>
        </Link>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-brand-500" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-brand-500" />
            {soldOut ? (
              <span className="font-semibold text-rose-600">Sold out</span>
            ) : lowSeats ? (
              <span className="font-semibold text-amber-600">
                Only {event.availableSeats} seats left
              </span>
            ) : (
              <span>{event.availableSeats} seats available</span>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5 pt-2">
          <Link
            to={`/events/${event.id}`}
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Details
          </Link>
          <button
            type="button"
            disabled={unavailable}
            onClick={() => onBookClick(event)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold shadow-sm transition ${
              unavailable
                ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                : 'bg-brand-600 text-white hover:bg-brand-700'
            }`}
          >
            <Ticket className="h-4 w-4" />
            {started ? 'Started' : soldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
