-- The Booking table rebuild in 20261204120000_c2_venues_and_occasions dropped
-- this raw-SQL partial unique index, which Prisma's schema diff does not track.
-- Restore the one-approved-event-per-day guarantee at the database boundary.
CREATE UNIQUE INDEX "Booking_one_approved_per_day"
ON "Booking"("eventDate") WHERE "status" = 'APPROVED';
