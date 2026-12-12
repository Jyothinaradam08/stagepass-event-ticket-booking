import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { app } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { createTestUser, disconnectDatabase, resetDatabase } from './helpers/testDb';

function futureIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events Management & Search API', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    const admin = await createTestUser({
      name: 'Admin User',
      email: 'admin@test.local',
      role: Role.ADMIN,
    });
    const regularUser = await createTestUser({
      name: 'Regular User',
      email: 'user@test.local',
      role: Role.USER,
    });
    adminToken = admin.token;
    userToken = regularUser.token;
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDatabase();
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create a new event', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-101',
          name: 'Symphony Under Stars',
          venue: 'City Amphitheatre',
          category: 'Concert',
          description: 'Live orchestral performance',
          dateTime: futureIso(10),
          ticketPrice: 75.5,
          availableSeats: 200,
        });

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({
        eventCode: 'CON-101',
        name: 'Symphony Under Stars',
        venue: 'City Amphitheatre',
        category: 'Concert',
        ticketPrice: 75.5,
        availableSeats: 200,
      });
      expect(response.body.event.id).toBeDefined();
    });

    it('forbids regular USER from creating an event (403)', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-102',
          name: 'Unauthorized Event',
          venue: 'Hall B',
          category: 'Concert',
          dateTime: futureIso(5),
          ticketPrice: 30,
          availableSeats: 50,
        });

      expect(response.status).toBe(403);
    });

    it('rejects unauthenticated requests with 401', async () => {
      const response = await request(app).post('/api/events').send({
        eventCode: 'CON-103',
      });
      expect(response.status).toBe(401);
    });

    it('rejects duplicate eventCode with clear 409 error', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TECH-001',
          name: 'Tech Conf Day 1',
          venue: 'Main Hall',
          category: 'Conference',
          dateTime: futureIso(15),
          ticketPrice: 120,
          availableSeats: 100,
        });

      const dupResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TECH-001',
          name: 'Tech Conf Duplicate',
          venue: 'Side Hall',
          category: 'Conference',
          dateTime: futureIso(20),
          ticketPrice: 90,
          availableSeats: 50,
        });

      expect(dupResponse.status).toBe(409);
      expect(dupResponse.body.message).toMatch(/event code/i);
    });
  });

  describe('GET /api/events & GET /api/events/:id', () => {
    it('requires authentication to list events', async () => {
      const response = await request(app).get('/api/events');
      expect(response.status).toBe(401);
    });

    it('lists only upcoming events ordered chronologically', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-001',
            name: 'Past Meetup',
            venue: 'Old Hall',
            category: 'Workshop',
            dateTime: new Date(pastIso(2)),
            ticketPrice: 20,
            availableSeats: 30,
          },
          {
            eventCode: 'UP-002',
            name: 'Later Concert',
            venue: 'Arena',
            category: 'Concert',
            dateTime: new Date(futureIso(12)),
            ticketPrice: 60,
            availableSeats: 100,
          },
          {
            eventCode: 'UP-001',
            name: 'Sooner Workshop',
            venue: 'Studio',
            category: 'Workshop',
            dateTime: new Date(futureIso(3)),
            ticketPrice: 40,
            availableSeats: 25,
          },
        ],
      });

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.events).toHaveLength(2);
      expect(response.body.events[0].eventCode).toBe('UP-001');
      expect(response.body.events[1].eventCode).toBe('UP-002');
    });

    it('fetches a single event by id', async () => {
      const created = await prisma.event.create({
        data: {
          eventCode: 'SINGLE-01',
          name: 'Solo Recital',
          venue: 'Chamber Hall',
          category: 'Concert',
          dateTime: new Date(futureIso(8)),
          ticketPrice: 50,
          availableSeats: 80,
        },
      });

      const response = await request(app)
        .get(`/api/events/${created.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.event.eventCode).toBe('SINGLE-01');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRCH-1',
            name: 'Jazz Night Live',
            venue: 'Blue Note Club',
            category: 'Concert',
            dateTime: new Date(futureIso(5)),
            ticketPrice: 45,
            availableSeats: 100,
          },
          {
            eventCode: 'SRCH-2',
            name: 'React & TypeScript Summit',
            venue: 'Tech Park Auditorium',
            category: 'Conference',
            dateTime: new Date(futureIso(15)),
            ticketPrice: 150,
            availableSeats: 200,
          },
          {
            eventCode: 'SRCH-3',
            name: 'City Marathon Expo',
            venue: 'Central Stadium',
            category: 'Sports',
            dateTime: new Date(futureIso(25)),
            ticketPrice: 25,
            availableSeats: 500,
          },
        ],
      });
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('SRCH-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=Auditorium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('SRCH-2');

      const byCategory = await request(app)
        .get('/api/events/search?category=Sports')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('SRCH-3');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('SRCH-1');

      const byDate = await request(app)
        .get(`/api/events/search?startDate=${futureIso(10)}&endDate=${futureIso(20)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.events).toHaveLength(1);
      expect(byDate.body.events[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to update an event and rejects duplicate eventCode on update', async () => {
      const e1 = await prisma.event.create({
        data: {
          eventCode: 'UPD-1',
          name: 'Event One',
          venue: 'Venue 1',
          category: 'Theatre',
          dateTime: new Date(futureIso(10)),
          ticketPrice: 35,
          availableSeats: 60,
        },
      });
      await prisma.event.create({
        data: {
          eventCode: 'UPD-2',
          name: 'Event Two',
          venue: 'Venue 2',
          category: 'Theatre',
          dateTime: new Date(futureIso(12)),
          ticketPrice: 40,
          availableSeats: 80,
        },
      });

      const updateRes = await request(app)
        .put(`/api/events/${e1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event One Updated', ticketPrice: 42.5 });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.event.name).toBe('Event One Updated');
      expect(updateRes.body.event.ticketPrice).toBe(42.5);

      const dupCodeRes = await request(app)
        .put(`/api/events/${e1.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-2' });

      expect(dupCodeRes.status).toBe(409);
      expect(dupCodeRes.body.message).toMatch(/event code/i);
    });

    it('allows ADMIN to add seats and rejects non-admin or invalid seat counts', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEAT-1',
          name: 'Seat Test',
          venue: 'Arena',
          category: 'Sports',
          dateTime: new Date(futureIso(9)),
          ticketPrice: 50,
          availableSeats: 20,
        },
      });

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(forbiddenRes.status).toBe(403);

      const invalidRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalidRes.status).toBe(400);

      const addRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(addRes.status).toBe(200);
      expect(addRes.body.event.availableSeats).toBe(70);
    });

    it('allows ADMIN to delete an event and forbids regular USER', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'Delete Test',
          venue: 'Hall',
          category: 'Workshop',
          dateTime: new Date(futureIso(6)),
          ticketPrice: 25,
          availableSeats: 40,
        },
      });

      const forbiddenRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbiddenRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.status).toBe(200);

      const checkDb = await prisma.event.findUnique({ where: { id: event.id } });
      expect(checkDb).toBeNull();
    });
  });
});
