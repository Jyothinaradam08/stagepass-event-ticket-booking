import { NextFunction, Request, Response } from 'express';
import { getRouteParam } from '../../utils/request';
import { bookEventTickets, cancelBooking, getUserBookings } from './bookings.service';
import { bookTicketsSchema } from './bookings.validation';

export async function bookTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { tickets } = bookTicketsSchema.parse(req.body);
    const eventId = getRouteParam(req, 'id');
    const booking = await bookEventTickets(req.user!.userId, eventId, tickets);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
}

export async function getMyBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const bookings = await getUserBookings(req.user!.userId);
    res.status(200).json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const bookingId = getRouteParam(req, 'id');
    const booking = await cancelBooking(req.user!.userId, bookingId);
    res.status(200).json({ booking });
  } catch (error) {
    next(error);
  }
}
