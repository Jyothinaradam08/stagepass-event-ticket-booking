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
import { EventsPage } from '../pages/EventsPage';
import { EventItem } from '../types';

vi.mock('../api/auth.api');
vi.mock('../api/events.api');
vi.mock('../api/bookings.api');

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'ev-1',
    eventCode: 'CON-101',
    name: 'Indie Rock Live',
    venue: 'Star Arena',
    category: 'Concert',
    description: 'Live indie music night',
    imageUrl: null,
    dateTime: futureDate,
    ticketPrice: 50,
    availableSeats: 20,
  },
  {
    id: 'ev-2',
    eventCode: 'TECH-202',
    name: 'Sold Out Tech Conf',
    venue: 'Expo Center',
    category: 'Conference',
    description: null,
    imageUrl: null,
    dateTime: futureDate,
    ticketPrice: 120,
    availableSeats: 0,
  },
  {
    id: 'ev-3',
    eventCode: 'PAST-303',
    name: 'Already Started Workshop',
    venue: 'Studio 5',
    category: 'Workshop',
    description: null,
    imageUrl: null,
    dateTime: pastDate,
    ticketPrice: 30,
    availableSeats: 10,
  },
];

describe('Events Dashboard & Ticket Booking Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token');
    vi.mocked(authApi.getMeApi).mockResolvedValue({
      id: 'u1',
      name: 'Alex',
      email: 'alex@test.com',
      role: 'USER',
    });
    vi.mocked(eventsApi.getEventsApi).mockResolvedValue(sampleEvents);
    vi.mocked(eventsApi.searchEventsApi).mockResolvedValue([sampleEvents[0]]);
  });

  it('lists events, disables Book button for sold-out and started events, and filters by category', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <EventsPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Indie Rock Live')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /^sold out$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^started$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^book$/i })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Concert' }));

    await waitFor(() => {
      expect(eventsApi.searchEventsApi).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'Concert' }),
      );
    });
  });

  it('opens booking modal, updates ticket quantity and total price, and updates seats on booking', async () => {
    vi.mocked(bookingsApi.bookTicketsApi).mockResolvedValue({
      id: 'bk-1',
      userId: 'u1',
      eventId: 'ev-1',
      tickets: 2,
      unitPrice: 50,
      totalPrice: 100,
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <EventsPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Indie Rock Live')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^book$/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /increase ticket quantity/i }));
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsApi.bookTicketsApi).toHaveBeenCalledWith('ev-1', 2);
      expect(screen.getByText('18 seats available')).toBeInTheDocument();
    });
  });
});
