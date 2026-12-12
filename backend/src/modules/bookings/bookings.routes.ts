import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { getMyBookingsHandler } from './bookings.controller';

const router = Router();

router.use(authenticate);
router.get('/me', getMyBookingsHandler);

export default router;
