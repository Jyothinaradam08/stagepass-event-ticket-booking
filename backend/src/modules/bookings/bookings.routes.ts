import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { cancelBookingHandler, getMyBookingsHandler } from './bookings.controller';

const router = Router();

router.use(authenticate);
router.get('/me', getMyBookingsHandler);
router.post('/:id/cancel', cancelBookingHandler);

export default router;
