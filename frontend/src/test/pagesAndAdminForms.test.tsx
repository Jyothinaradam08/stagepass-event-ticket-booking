import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth.api';
import * as bookingsApi from '../api/bookings.api';
import * as eventsApi from '../api/events.api';
import { TOKEN_STORAGE_KEY } from '../api/client';
import { Navbar } from '../components/Navbar';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AddEventPage } from '../pages/AddEventPage';
import { EditEventPage } from '../pages/EditEventPage';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import { HomePage } from '../pages/HomePage';
import { EventItem } from '../types';

vi.mock('../api/auth.api');
vi.mock('../api/events.api');
vi.mock('../api/bookings.api');

const futureDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

const sampleEvent: EventItem = {
  id: 'ev-99',
  eventCode: 'DET-99',
  name: 'Architecture Deep Dive',
  venue: 'Innovation Center',
  category: 'Conference',
  description: 'Full-day architecture conference',
  imageUrl: null,
  dateTime: futureDate,
  ticketPrice: 75,
  availableSeats: 40,
};

describe('HomePage, Navbar, EventDetailsPage, and Admin Event Forms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders guest HomePage and Navbar sign-in links when logged out', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <Navbar />
            <HomePage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/discover live experiences/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /create free account/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /log in/i }).length).toBeGreaterThan(0);
  });

  it('books tickets from EventDetailsPage and displays confirmation', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-token');
    vi.mocked(authApi.getMeApi).mockResolvedValue({
      id: 'u1',
      name: 'Sam',
      email: 'sam@test.com',
      role: 'USER',
    });
    vi.mocked(eventsApi.getEventByIdApi).mockResolvedValue(sampleEvent);
    vi.mocked(bookingsApi.bookTicketsApi).mockResolvedValue({
      id: 'bk-det-1',
      userId: 'u1',
      eventId: 'ev-99',
      tickets: 2,
      unitPrice: 75,
      totalPrice: 150,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/events/ev-99']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/events/:id" element={<EventDetailsPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Architecture Deep Dive')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /book tickets now/i }));

    await waitFor(() => {
      expect(bookingsApi.bookTicketsApi).toHaveBeenCalledWith('ev-99', 2);
      expect(screen.getByText(/booking confirmed!/i)).toBeInTheDocument();
      expect(screen.getByText('38 seats left')).toBeInTheDocument();
    });
  });

  it('creates a new event via AddEventPage and updates an event via EditEventPage', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-token');
    vi.mocked(authApi.getMeApi).mockResolvedValue({
      id: 'adm-1',
      name: 'Admin User',
      email: 'admin@test.com',
      role: 'ADMIN',
    });
    vi.mocked(eventsApi.createEventApi).mockResolvedValue(sampleEvent);
    vi.mocked(eventsApi.getEventByIdApi).mockResolvedValue(sampleEvent);
    vi.mocked(eventsApi.updateEventApi).mockResolvedValue({
      ...sampleEvent,
      name: 'Architecture Deep Dive v2',
    });

    const user = userEvent.setup();

    // Test AddEventPage
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/events/new']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/admin/events/new" element={<AddEventPage />} />
              <Route path="/admin" element={<div>Admin Home</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/unique event code/i), 'DET-99');
    await user.type(screen.getByLabelText(/event name/i), 'Architecture Deep Dive');
    await user.type(screen.getByLabelText(/venue/i), 'Innovation Center');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T10:00');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventsApi.createEventApi).toHaveBeenCalled();
      expect(screen.getByText('Admin Home')).toBeInTheDocument();
    });

    unmount();

    // Test EditEventPage
    render(
      <MemoryRouter initialEntries={['/admin/events/ev-99/edit']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
              <Route path="/admin" element={<div>Admin Home After Edit</div>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Architecture Deep Dive')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Architecture Deep Dive v2');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(eventsApi.updateEventApi).toHaveBeenCalledWith(
        'ev-99',
        expect.objectContaining({ name: 'Architecture Deep Dive v2' }),
      );
      expect(screen.getByText('Admin Home After Edit')).toBeInTheDocument();
    });
  });
});
