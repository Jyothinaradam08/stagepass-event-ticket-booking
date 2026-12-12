import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getEventByIdApi, updateEventApi } from '../api/events.api';
import { EventForm } from '../components/EventForm';
import { useToast } from '../context/ToastContext';
import { EventItem, EventPayload } from '../types';
import { extractErrorMessage } from '../utils/format';

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    getEventByIdApi(id)
      .then((data) => {
        if (active) setEvent(data);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load event'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload: EventPayload) => {
    if (!id) return;
    try {
      const updated = await updateEventApi(id, payload);
      showToast(`Updated "${updated.name}"`, 'success');
      navigate('/admin');
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to update event'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Console
      </Link>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Edit Event</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update event details, pricing, schedule, or available seat capacity.
        </p>

        {loading ? (
          <div className="mt-6 h-72 animate-pulse rounded-2xl bg-slate-100" />
        ) : error || !event ? (
          <div className="mt-6 rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-700">
            {error || 'Event not found'}
          </div>
        ) : (
          <div className="mt-6">
            <EventForm
              initialEvent={event}
              submitLabel="Save Changes"
              onSubmit={handleSubmit}
              onCancel={() => navigate('/admin')}
            />
          </div>
        )}
      </div>
    </div>
  );
}
