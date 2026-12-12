import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, ShieldCheck, Sparkles, Ticket, Zap } from 'lucide-react';
import { getEventsApi } from '../api/events.api';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import { BookingItem, EventItem } from '../types';
import { EVENT_CATEGORIES } from '../utils/format';

export function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [featuredEvents, setFeaturedEvents] = useState<EventItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setFeaturedEvents([]);
      return;
    }

    let active = true;
    setLoadingEvents(true);
    getEventsApi()
      .then((events) => {
        if (active) setFeaturedEvents(events.slice(0, 3));
      })
      .catch(() => {
        if (active) setFeaturedEvents([]);
      })
      .finally(() => {
        if (active) setLoadingEvents(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleBookingSuccess = (booking: BookingItem) => {
    setFeaturedEvents((prev) =>
      prev.map((ev) =>
        ev.id === booking.eventId
          ? { ...ev, availableSeats: Math.max(0, ev.availableSeats - booking.tickets) }
          : ev,
      ),
    );
    setSelectedEvent(null);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-brand-900 py-20 text-white sm:py-28">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              Instant Seat Reservations · Zero Overbooking
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Discover live experiences and{' '}
              <span className="bg-gradient-to-r from-indigo-300 to-sky-300 bg-clip-text text-transparent">
                lock your seats
              </span>{' '}
              in seconds.
            </h1>

            <p className="mt-6 max-w-2xl text-lg text-slate-300">
              Explore upcoming concerts, engineering summits, championship sports, theatre
              premieres, and hands-on workshops — backed by real-time transactional seat locking.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/events"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-brand-500/25 transition hover:bg-brand-400"
                  >
                    Browse Upcoming Events
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                  <Link
                    to="/bookings"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    View My Bookings
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-2 rounded-xl border border-indigo-300/30 bg-indigo-500/20 px-5 py-3.5 text-base font-semibold text-indigo-100 transition hover:bg-indigo-500/30"
                    >
                      Admin Console
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-brand-500/25 transition hover:bg-brand-400"
                  >
                    Create Free Account
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-2.5">
              {EVENT_CATEGORIES.map((category) => (
                <Link
                  key={category}
                  to={
                    isAuthenticated ? `/events?category=${encodeURIComponent(category)}` : '/login'
                  }
                  className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/15"
                >
                  {category}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Zap className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Atomic Seat Locking</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              PostgreSQL row-level transactions prevent double booking and race conditions even
              during high-traffic ticket drops.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Ticket className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Locked-In Ticket Pricing</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every confirmed booking records an immutable snapshot of the ticket price at checkout
              time for transparent billing.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <CalendarCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Flexible Pre-Event Cancels</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Plans changed? Cancel eligible bookings anytime before the event starts and seats are
              restored immediately.
            </p>
          </div>
        </div>
      </section>

      {/* Live Preview when Signed In */}
      {isAuthenticated ? (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Upcoming Highlights</h2>
              <p className="mt-1 text-sm text-slate-600">
                Ready-to-book upcoming events sorted by earliest start date.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              See all events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingEvents ? (
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                />
              ))}
            </div>
          ) : featuredEvents.length > 0 ? (
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {featuredEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onBookClick={(ev) => setSelectedEvent(ev)}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-medium text-slate-600">
                No upcoming events available right now.
              </p>
            </div>
          )}
        </section>
      ) : (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-sky-50 p-8 sm:flex-row sm:p-10">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700">
                <ShieldCheck className="h-5 w-5" />
                Protected Event Marketplace
              </div>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
                Sign in to explore live schedules and reserve seats
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Create a free attendee account in seconds to search events by category, date, or
                budget, and manage all your bookings in one dashboard.
              </p>
            </div>
            <div className="flex shrink-0 gap-3">
              <Link
                to="/login"
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                Register Now
              </Link>
            </div>
          </div>
        </section>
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
