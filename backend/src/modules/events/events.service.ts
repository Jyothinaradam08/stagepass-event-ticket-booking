import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { ConflictError, NotFoundError } from '../../utils/errors';
import { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './events.validation';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string | null;
  imageUrl: string | null;
  dateTime: Date;
  ticketPrice: number;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
}

export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    description: event.description,
    imageUrl: event.imageUrl,
    dateTime: event.dateTime,
    ticketPrice: Number(event.ticketPrice),
    availableSeats: event.availableSeats,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

async function ensureUniqueEventCode(eventCode: string, excludeId?: string): Promise<void> {
  const existing = await prisma.event.findFirst({
    where: {
      eventCode: {
        equals: eventCode,
        mode: 'insensitive',
      },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

  if (existing) {
    throw new ConflictError(`An event with event code "${eventCode}" already exists`);
  }
}

export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  await ensureUniqueEventCode(input.eventCode);

  const event = await prisma.event.create({
    data: {
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      description: input.description ?? null,
      imageUrl: input.imageUrl ?? null,
      dateTime: input.dateTime,
      ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)),
      availableSeats: input.availableSeats,
    },
  });

  return toEventDto(event);
}

export async function listEvents(includePast = false): Promise<EventDto[]> {
  const now = new Date();
  const events = await prisma.event.findMany({
    where: includePast ? undefined : { dateTime: { gt: now } },
    orderBy: { dateTime: 'asc' },
  });

  return events.map(toEventDto);
}

export async function searchEvents(
  query: SearchEventsQuery,
  allowPast = false,
): Promise<EventDto[]> {
  const now = new Date();
  const filters: Prisma.EventWhereInput[] = [];

  if (!allowPast || !query.includePast) {
    filters.push({ dateTime: { gt: now } });
  }

  if (query.q) {
    filters.push({
      OR: [
        { name: { contains: query.q, mode: 'insensitive' } },
        { venue: { contains: query.q, mode: 'insensitive' } },
        { eventCode: { contains: query.q, mode: 'insensitive' } },
      ],
    });
  }

  if (query.name) {
    filters.push({ name: { contains: query.name, mode: 'insensitive' } });
  }

  if (query.venue) {
    filters.push({ venue: { contains: query.venue, mode: 'insensitive' } });
  }

  if (query.category) {
    filters.push({ category: { equals: query.category, mode: 'insensitive' } });
  }

  if (query.startDate) {
    filters.push({ dateTime: { gte: query.startDate } });
  }

  if (query.endDate) {
    filters.push({ dateTime: { lte: query.endDate } });
  }

  if (query.minPrice !== undefined) {
    filters.push({ ticketPrice: { gte: new Prisma.Decimal(query.minPrice.toFixed(2)) } });
  }

  if (query.maxPrice !== undefined) {
    filters.push({ ticketPrice: { lte: new Prisma.Decimal(query.maxPrice.toFixed(2)) } });
  }

  const events = await prisma.event.findMany({
    where: filters.length > 0 ? { AND: filters } : undefined,
    orderBy: { dateTime: 'asc' },
  });

  return events.map(toEventDto);
}

export async function getEventById(id: string): Promise<EventDto> {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  return toEventDto(event);
}

export async function updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  if (input.eventCode) {
    await ensureUniqueEventCode(input.eventCode, id);
  }

  const updated = await prisma.event.update({
    where: { id },
    data: {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
      ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)) }
        : {}),
      ...(input.availableSeats !== undefined ? { availableSeats: input.availableSeats } : {}),
    },
  });

  return toEventDto(updated);
}

export async function deleteEvent(id: string): Promise<void> {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }
  await prisma.event.delete({ where: { id } });
}

export async function addEventSeats(id: string, seats: number): Promise<EventDto> {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  const updated = await prisma.event.update({
    where: { id },
    data: {
      availableSeats: {
        increment: seats,
      },
    },
  });

  return toEventDto(updated);
}
