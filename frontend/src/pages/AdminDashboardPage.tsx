import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Plus, PlusCircle, Search, Trash2 } from 'lucide-react';
import { deleteEventApi, getEventsApi } from '../api/events.api';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';
import { EventItem } from '../types';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  isEventStarted,
} from '../utils/format';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [includePast, setIncludePast] = useState(true);
  const [filterText, setFilterText] = useState('');

  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEventsApi(includePast);
      setEvents(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin events'));
    } finally {
      setLoading(false);
    }
  }, [includePast]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.name.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        ev.eventCode.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q),
    );
  }, [events, filterText]);

  const stats = useMemo(() => {
    const upcoming = events.filter((ev) => !isEventStarted(ev.dateTime));
    const totalSeats = upcoming.reduce((sum, ev) => sum + ev.availableSeats, 0);
    const soldOut = upcoming.filter((ev) => ev.availableSeats === 0).length;
    return {
      total: events.length,
      upcoming: upcoming.length,
      totalSeats,
      soldOut,
    };
  }, [events]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEventApi(deleteTarget.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name}"`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete event'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Admin Event Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, delete events, and manage real-time seat inventory.
          </p>
        </div>
        <Link
          to="/admin/events/new"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add New Event
        </Link>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Events</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Upcoming Events</p>
          <p className="mt-2 text-2xl font-extrabold text-brand-600">{stats.upcoming}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Upcoming Open Seats</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">{stats.totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Sold-Out Upcoming</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">{stats.soldOut}</p>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Filter admin events"
            placeholder="Filter by code, name, venue, or category..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={includePast}
            onChange={(e) => setIncludePast(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Include past events
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    No events match your filter.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev) => {
                  const past = isEventStarted(ev.dateTime);
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                            {ev.eventCode}
                          </span>
                          {past && (
                            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                              Past
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-bold text-slate-900">{ev.name}</p>
                        <p className="text-xs text-slate-500">{ev.venue}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                          {ev.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{formatDateTime(ev.dateTime)}</td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {formatCurrency(ev.ticketPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`font-bold ${
                            ev.availableSeats === 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {ev.availableSeats}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSeatTarget(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Seats
                          </button>
                          <Link
                            to={`/admin/events/${ev.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {seatTarget && (
        <AddSeatsModal
          event={seatTarget}
          onClose={() => setSeatTarget(null)}
          onUpdated={(updated) => {
            setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
            setSeatTarget(null);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Delete Event?"
          message={`Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.eventCode})? This cannot be undone.`}
          confirmLabel="Delete Event"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
