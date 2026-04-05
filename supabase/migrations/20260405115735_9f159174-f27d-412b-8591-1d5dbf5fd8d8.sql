
-- Add 'reassigned' to booking_status enum
ALTER TYPE public.booking_status ADD VALUE IF NOT EXISTS 'reassigned';

-- Add column to track when a booking was last assigned to a worker (for timeout logic)
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS assigned_at timestamptz;

-- Add column to track rejected worker IDs so we don't reassign to them
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS rejected_workers uuid[] DEFAULT '{}';
