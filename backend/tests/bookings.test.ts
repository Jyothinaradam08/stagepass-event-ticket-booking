import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { BookingStatus, Role } from '@prisma/client';
import { app } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { createTestUser, disconnectDatabase, resetDatabase } from './helpers/testDb';

function futureDate(daysAhead: number): Date {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
}

function pastDate(daysAgo: number): Date {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

describe('Bookings & Cancellation API', () => {
  let adminToken: string;
  let userToken: string;
  let userId: string;
  let otherUserToken: string;

  beforeEach(async () => {
    await resetDatabase();
    const admin = await createTestUser({
      name: 'Admin User',
      email: 'admin@booking.test',
      role: Role.ADMIN,
    });
    const user = await createTestUser({
      name: 'Primary User',
      email: 'user1@booking.test',
      role: Role.USER,
    });
    const otherUser = await createTestUser({
      name: 'Other User',
      email: 'user2@booking.test',
      role: Role.USER,
    });

    adminToken = admin.token;
    userToken = user.token;
    userId = user.user.id;
    otherUserToken = otherUser.token;
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDatabase();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates snapshot totalPrice, reduces availableSeats, and persists booking', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-001',
          name: 'Rock Festival',
          venue: 'Main Arena',
          category: 'Concert',
          dateTime: futureDate(10),
          ticketPrice: 49.99,
          availableSeats: 20,
        },
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(response.status).toBe(201);
      expect(response.body.booking).toMatchObject({
        userId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 149.97,
        status: BookingStatus.CONFIRMED,
      });
      expect(response.body.booking.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent!.availableSeats).toBe(17);

      // Updating event ticketPrice later must NOT alter existing booking totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99.0 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(149.97);
    });

    it('rejects invalid ticket counts (0, negative, decimal, non-numeric) without reducing seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-002',
          name: 'Validation Concert',
          venue: 'Hall 1',
          category: 'Concert',
          dateTime: futureDate(5),
          ticketPrice: 30,
          availableSeats: 10,
        },
      });

      for (const badPayload of [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        { tickets: '2' },
      ]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(badPayload);
        expect(res.status).toBe(400);
      }

      const untouched = await prisma.event.findUnique({ where: { id: event.id } });
      expect(untouched!.availableSeats).toBe(10);
    });

    it('rejects booking when requested tickets exceed available seats and keeps seats unchanged', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-003',
          name: 'Small Workshop',
          venue: 'Studio B',
          category: 'Workshop',
          dateTime: futureDate(7),
          ticketPrice: 25,
          availableSeats: 4,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/available seats|insufficient/i);

      const untouched = await prisma.event.findUnique({ where: { id: event.id } });
      expect(untouched!.availableSeats).toBe(4);

      const bookingCount = await prisma.booking.count({ where: { eventId: event.id } });
      expect(bookingCount).toBe(0);
    });

    it('rejects booking for past events', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BK-PAST',
          name: 'Past Conference',
          venue: 'Old Expo',
          category: 'Conference',
          dateTime: pastDate(1),
          ticketPrice: 50,
          availableSeats: 30,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/past|started/i);

      const untouched = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(untouched!.availableSeats).toBe(30);
    });

    it('prevents overbooking under concurrent booking requests using database locking', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-CONC',
          name: 'High Demand Show',
          venue: 'VIP Lounge',
          category: 'Concert',
          dateTime: futureDate(12),
          ticketPrice: 100,
          availableSeats: 5,
        },
      });

      // Fire 5 simultaneous booking requests of 2 tickets each (10 total requested for 5 seats)
      const attempts = Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 }),
      );

      const results = await Promise.all(attempts);
      const successes = results.filter((r) => r.status === 201);
      const conflicts = results.filter((r) => r.status === 409);

      expect(successes).toHaveLength(2);
      expect(conflicts).toHaveLength(3);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent!.availableSeats).toBe(1);

      const bookings = await prisma.booking.findMany({ where: { eventId: event.id } });
      expect(bookings).toHaveLength(2);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-MINE',
          name: 'Theatre Premiere',
          venue: 'Grand Theatre',
          category: 'Theatre',
          dateTime: futureDate(14),
          ticketPrice: 60,
          availableSeats: 50,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0].tickets).toBe(2);
      expect(res.body.bookings[0].event.eventCode).toBe('BK-MINE');
    });

    it('cancels a booking owned by the user, marks CANCELLED, and restores seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-CANC',
          name: 'Cancellable Event',
          venue: 'Hall C',
          category: 'Sports',
          dateTime: futureDate(8),
          ticketPrice: 40,
          availableSeats: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe(BookingStatus.CANCELLED);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent!.availableSeats).toBe(10);
    });

    it('forbids another user (including admin) from cancelling someone else booking (403)', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-OWN',
          name: 'Ownership Check',
          venue: 'Studio',
          category: 'Workshop',
          dateTime: futureDate(6),
          ticketPrice: 35,
          availableSeats: 15,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherCancel.status).toBe(403);

      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);

      const untouched = await prisma.event.findUnique({ where: { id: event.id } });
      expect(untouched!.availableSeats).toBe(13);
    });

    it('prevents cancelling a booking twice and does not restore seats twice', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-DBL',
          name: 'Double Cancel Check',
          venue: 'Hall D',
          category: 'Concert',
          dateTime: futureDate(10),
          ticketPrice: 50,
          availableSeats: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.booking.id;

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(firstCancel.status).toBe(200);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.message).toMatch(/already cancelled/i);

      const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(finalEvent!.availableSeats).toBe(10);
    });

    it('prevents cancelling a booking after the event has started', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BK-STARTED',
          name: 'Already Started Event',
          venue: 'Hall E',
          category: 'Conference',
          dateTime: pastDate(1),
          ticketPrice: 80,
          availableSeats: 20,
        },
      });

      const existingBooking = await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          unitPrice: 80,
          totalPrice: 160,
          status: BookingStatus.CONFIRMED,
        },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${existingBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.message).toMatch(/started|past/i);

      const untouchedBooking = await prisma.booking.findUnique({
        where: { id: existingBooking.id },
      });
      expect(untouchedBooking!.status).toBe(BookingStatus.CONFIRMED);
    });
  });
});
