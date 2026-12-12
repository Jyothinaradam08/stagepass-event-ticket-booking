import { Booking, BookingStatus, Event, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/errors';
import { EventDto, toEventDto } from '../events/events.service';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event?: EventDto;
}

interface LockedEventRow {
  id: string;
  date_time: Date;
  ticket_price: Prisma.Decimal;
  available_seats: number;
}

export function toBookingDto(booking: Booking & { event?: Event }): BookingDto {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPrice: Number(booking.unitPrice),
    totalPrice: Number(booking.totalPrice),
    status: booking.status,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
    ...(booking.event ? { event: toEventDto(booking.event) } : {}),
  };
}

export async function bookEventTickets(
  userId: string,
  eventId: string,
  tickets: number,
): Promise<BookingDto> {
  return prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw<LockedEventRow[]>`
      SELECT id, date_time, ticket_price, available_seats
      FROM events
      WHERE id = ${eventId}
      FOR UPDATE
    `;

    const lockedEvent = lockedRows[0];
    if (!lockedEvent) {
      throw new NotFoundError('Event not found');
    }

    if (new Date(lockedEvent.date_time) <= new Date()) {
      throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
    }

    if (lockedEvent.available_seats < tickets) {
      throw new ConflictError(
        `Insufficient available seats. Only ${lockedEvent.available_seats} seat(s) remaining`,
      );
    }

    const unitPrice = new Prisma.Decimal(lockedEvent.ticket_price);
    const totalPrice = unitPrice.mul(tickets);

    await tx.event.update({
      where: { id: eventId },
      data: {
        availableSeats: {
          decrement: tickets,
        },
      },
    });

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        unitPrice,
        totalPrice,
        status: BookingStatus.CONFIRMED,
      },
      include: { event: true },
    });

    return toBookingDto(booking);
  });
}

export async function getUserBookings(userId: string): Promise<BookingDto[]> {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });

  return bookings.map(toBookingDto);
}
