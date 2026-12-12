-- Enforce domain invariants at the PostgreSQL level
ALTER TABLE "events" ADD CONSTRAINT "events_available_seats_non_negative" CHECK ("available_seats" >= 0);
ALTER TABLE "events" ADD CONSTRAINT "events_ticket_price_non_negative" CHECK ("ticket_price" >= 0);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_tickets_positive" CHECK ("tickets" >= 1);
