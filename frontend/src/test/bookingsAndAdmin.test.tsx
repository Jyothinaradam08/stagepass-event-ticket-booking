import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth.api';
import * as bookingsApi from '../api/bookings.api';
import * as eventsApi from '../api/events.api';
import { TOKEN_STORAGE_KEY } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { BookingItem, EventItem } from '../types';

vi.mock('../api/auth.api');
vi.mock('../api/bookings.api');
vi.mock('../api/events.api');

const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString();

describe('My Bookings & Admin Dashboard Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token');
    vi.mocked(authApi.getMeApi).mockResolvedValue({
      id: 'admin-1',
      name: 'Admin',
      email: 'admin@test.com',
      role: 'ADMIN',
    });
  });

  it('displays booking history and allows cancelling eligible upcoming confirmed bookings', async () => {
    const bookings: BookingItem[] = [
      {
        id: 'bk-active',
        userId: 'admin-1',
        eventId: 'ev-1',
        tickets: 2,
        unitPrice: 40,
        totalPrice: 80,
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        event: {
          id: 'ev-1',
          eventCode: 'UP-1',
          name: 'Upcoming Gala',
          venue: 'Grand Hall',
          category: 'Theatre',
          description: null,
          imageUrl: null,
          dateTime: futureDate,
          ticketPrice: 40,
          availableSeats: 50,
        },
      },
      {
        id: 'bk-past',
        userId: 'admin-1',
        eventId: 'ev-2',
        tickets: 1,
        unitPrice: 30,
        totalPrice: 30,
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        event: {
          id: 'ev-2',
          eventCode: 'OLD-1',
          name: 'Past Event',
          venue: 'Old Hall',
          category: 'Workshop',
          description: null,
          imageUrl: null,
          dateTime: pastDate,
          ticketPrice: 30,
          availableSeats: 10,
        },
      },
    ];

    vi.mocked(bookingsApi.getMyBookingsApi).mockResolvedValue(bookings);
    vi.mocked(bookingsApi.cancelBookingApi).mockResolvedValue({
      ...bookings[0],
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString(),
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <MyBookingsPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Upcoming Gala')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
    expect(screen.getByText(/event already started/i)).toBeInTheDocument();

    await user.click(cancelButtons[0]);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const modalCancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    await user.click(modalCancelButtons[modalCancelButtons.length - 1]);

    await waitFor(() => {
      expect(bookingsApi.cancelBookingApi).toHaveBeenCalledWith('bk-active');
      expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    });
  });

  it('allows admin to add seats and delete events from AdminDashboardPage', async () => {
    const adminEvents: EventItem[] = [
      {
        id: 'ev-adm-1',
        eventCode: 'ADM-001',
        name: 'Cloud Conf',
        venue: 'Tech Hub',
        category: 'Conference',
        description: null,
        imageUrl: null,
        dateTime: futureDate,
        ticketPrice: 100,
        availableSeats: 20,
      },
    ];

    vi.mocked(eventsApi.getEventsApi).mockResolvedValue(adminEvents);
    vi.mocked(eventsApi.addSeatsApi).mockResolvedValue({
      ...adminEvents[0],
      availableSeats: 45,
    });
    vi.mocked(eventsApi.deleteEventApi).mockResolvedValue();

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <AdminDashboardPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cloud Conf')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^seats$/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(eventsApi.addSeatsApi).toHaveBeenCalledWith('ev-adm-1', 25);
    });

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await user.click(screen.getByRole('button', { name: /delete event/i }));

    await waitFor(() => {
      expect(eventsApi.deleteEventApi).toHaveBeenCalledWith('ev-adm-1');
      expect(screen.queryByText('Cloud Conf')).not.toBeInTheDocument();
    });
  });
});
