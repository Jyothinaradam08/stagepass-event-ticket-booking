import request from 'supertest';
import bcrypt from 'bcryptjs';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Role } from '@prisma/client';
import { app } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { disconnectDatabase, resetDatabase } from './helpers/testDb';

describe('Authentication & Authorization API', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password and returns JWT token', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'Alice@Example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(response.body.user.passwordHash).toBeUndefined();
      expect(response.body.user.password).toBeUndefined();

      const savedUser = await prisma.user.findUnique({
        where: { email: 'alice@example.com' },
      });
      expect(savedUser).not.toBeNull();
      expect(savedUser!.passwordHash).not.toBe('StrongPassword123!');
      const isValidHash = await bcrypt.compare('StrongPassword123!', savedUser!.passwordHash);
      expect(isValidHash).toBe(true);
    });

    it('always assigns USER role even if ADMIN role is sent in registration payload', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Privilege Attempt',
        email: 'attempt@example.com',
        password: 'StrongPassword123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      const duplicateResponse = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'StrongPassword123!',
      });

      expect(duplicateResponse.status).toBe(409);
      expect(duplicateResponse.body.message).toMatch(/already/i);
    });

    it('rejects invalid input (bad email, short password, empty name) with 400', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.message).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('CorrectPass123!', 10);
      await prisma.user.create({
        data: {
          name: 'Bob Smith',
          email: 'bob@example.com',
          passwordHash,
          role: Role.USER,
        },
      });
    });

    it('authenticates valid credentials and returns JWT token', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'BOB@example.com',
        password: 'CorrectPass123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'USER',
      });
      expect(response.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/invalid/i);
    });

    it('rejects non-existent user email with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'missing@example.com',
        password: 'CorrectPass123!',
      });

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/invalid/i);
    });
  });

  describe('JWT Authentication & Profile Endpoint (GET /api/auth/me)', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const response = await request(app).get('/api/auth/me');
      expect(response.status).toBe(401);
    });

    it('returns 401 when Bearer token is invalid', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(response.status).toBe(401);
    });

    it('returns logged-in user details for a valid JWT token', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Carol User',
        email: 'carol@example.com',
        password: 'StrongPassword123!',
      });

      const token = registerRes.body.token;
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toMatchObject({
        name: 'Carol User',
        email: 'carol@example.com',
        role: 'USER',
      });
    });
  });
});
