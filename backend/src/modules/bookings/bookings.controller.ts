import { NextFunction, Request, Response } from 'express';
import { bookEventTickets, getUserBookings } from './bookings.service';
import { bookTicketsSchema } from './bookings.validation';

export async function bookTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { tickets } = bookTicketsSchema.parse(req.body);
    const booking = await bookEventTickets(req.user!.userId, req.params.id, tickets);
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
