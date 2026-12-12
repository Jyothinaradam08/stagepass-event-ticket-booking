import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import {
  addSeatsHandler,
  createEventHandler,
  deleteEventHandler,
  getEventByIdHandler,
  listEventsHandler,
  searchEventsHandler,
  updateEventHandler,
} from './events.controller';
import { bookTicketsHandler } from '../bookings/bookings.controller';

const router = Router();

router.use(authenticate);

router.get('/', listEventsHandler);
router.get('/search', searchEventsHandler);
router.get('/:id', getEventByIdHandler);

router.post('/:id/book', bookTicketsHandler);
router.post('/', requireRole(Role.ADMIN), createEventHandler);
router.put('/:id', requireRole(Role.ADMIN), updateEventHandler);
router.delete('/:id', requireRole(Role.ADMIN), deleteEventHandler);
router.post('/:id/add-seats', requireRole(Role.ADMIN), addSeatsHandler);

export default router;
