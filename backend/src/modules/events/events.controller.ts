import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { getRouteParam } from '../../utils/request';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  searchEvents,
  updateEvent,
} from './events.service';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.validation';

export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = createEventSchema.parse(req.body);
    const event = await createEvent(input);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
}

export async function listEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const includePast = req.user?.role === Role.ADMIN && req.query.includePast === 'true';
    const events = await listEvents(includePast);
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
}

export async function searchEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = searchEventsSchema.parse(req.query);
    const allowPast = req.user?.role === Role.ADMIN;
    const events = await searchEvents(query, allowPast);
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
}

export async function getEventByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const event = await getEventById(getRouteParam(req, 'id'));
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}

export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = updateEventSchema.parse(req.body);
    const event = await updateEvent(getRouteParam(req, 'id'), input);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}

export async function deleteEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteEvent(getRouteParam(req, 'id'));
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (error) {
    next(error);
  }
}

export async function addSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await addEventSeats(getRouteParam(req, 'id'), seats);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
}
