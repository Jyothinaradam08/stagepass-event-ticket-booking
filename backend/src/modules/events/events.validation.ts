import { z } from 'zod';

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === '' ? undefined : val))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: 'Image URL must be a valid URL' },
  );

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code cannot exceed 50 characters'),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(150),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(150),
  category: z.string().trim().min(2, 'Category must be at least 2 characters').max(60),
  description: z.string().trim().max(2000).optional(),
  imageUrl: optionalUrlSchema,
  dateTime: z.coerce.date({ invalid_type_error: 'Please provide a valid date and time' }),
  ticketPrice: z.coerce
    .number({ invalid_type_error: 'Ticket price must be a number' })
    .min(0, 'Ticket price cannot be negative'),
  availableSeats: z.coerce
    .number({ invalid_type_error: 'Available seats must be a number' })
    .int('Available seats must be a whole number')
    .min(0, 'Available seats cannot be negative'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

export const searchEventsSchema = z.object({
  q: z.string().trim().optional(),
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
