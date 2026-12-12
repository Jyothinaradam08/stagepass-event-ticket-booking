import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role, User } from '@prisma/client';
import { env } from '../../src/config/env';
import { prisma } from '../../src/lib/prisma';

export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}

export async function createTestUser(options?: {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
}): Promise<{ user: User; token: string }> {
  const name = options?.name ?? 'Test User';
  const email = (options?.email ?? `user-${Date.now()}-${Math.random()}@example.com`).toLowerCase();
  const password = options?.password ?? 'Password123!';
  const role = options?.role ?? Role.USER;

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
    },
  });

  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: '1d' },
  );

  return { user, token };
}
