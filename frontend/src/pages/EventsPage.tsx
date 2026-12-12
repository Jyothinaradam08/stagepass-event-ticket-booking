import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarX2, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { getEventsApi, searchEventsApi } from '../api/events.api';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { BookingItem, EventItem } from '../types';
import { EVENT_CATEGORIES, extractErrorMessage } from '../utils/format';

export function EventsPage() {
  const [urlParams] = useSearchParams();
  const initialCategory = urlParams.get('category') || 'All';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const hasFilters =
        Boolean(searchQuery.trim()) ||
        category !== 'All' ||
        Boolean(startDate) ||
        Boolean(endDate) ||
        Boolean(minPrice) ||
        Boolean(maxPrice);

      const data = hasFilters
        ? await searchEventsApi({
            q: searchQuery,
            category,
            startDate,
            endDate,
            minPrice,
            maxPrice,
          })
        : await getEventsApi();
      setEvents(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load upcoming events'));
    } finally {
      setLoading(false);
    }
  }, [searchQuery, category, startDate, endDate, minPrice, maxPrice]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEvents();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategory('All');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
  };

  const handleBookingSuccess = (booking: BookingItem) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === booking.eventId
          ? { ...ev, availableSeats: Math.max(0, ev.availableSeats - booking.tickets) }
          : ev,
      ),
    );
    setSelectedEvent(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Upcoming Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search by event name or venue, filter by category, dates, and price range.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <SlidersHorizontal className="h-4 w-4 text-brand-600" />
          {showFilters ? 'Hide Filters' : 'Date & Price Filters'}
        </button>
      </div>

      {/* Search & Category Pills */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search events by name or venue"
              placeholder="Search by event name, venue, or event code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {['All', ...EVENT_CATEGORIES].map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {showFilters && (
          <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="filter-start-date"
                className="block text-xs font-semibold text-slate-600"
              >
                From Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="filter-end-date"
                className="block text-xs font-semibold text-slate-600"
              >
                To Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-xs font-semibold text-slate-600"
              >
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                placeholder="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-xs font-semibold text-slate-600"
              >
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                placeholder="500"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <CalendarX2 className="mx-auto h-12 w-12 text-slate-400" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">No matching events found</h2>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing your filters or searching with a different keyword.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBookClick={(ev) => setSelectedEvent(ev)} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
}
