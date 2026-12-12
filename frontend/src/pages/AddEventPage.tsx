import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createEventApi } from '../api/events.api';
import { EventForm } from '../components/EventForm';
import { useToast } from '../context/ToastContext';
import { EventPayload } from '../types';
import { extractErrorMessage } from '../utils/format';

export function AddEventPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleSubmit = async (payload: EventPayload) => {
    try {
      const created = await createEventApi(payload);
      showToast(`Created "${created.name}" (${created.eventCode})`, 'success');
      navigate('/admin');
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to create event'));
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
        <h1 className="text-2xl font-extrabold text-slate-900">Create New Event</h1>
        <p className="mt-1 text-sm text-slate-600">
          Add an event with a unique event code, schedule, pricing, and initial seat allocation.
        </p>

        <div className="mt-6">
          <EventForm
            submitLabel="Create Event"
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin')}
          />
        </div>
      </div>
    </div>
  );
}
