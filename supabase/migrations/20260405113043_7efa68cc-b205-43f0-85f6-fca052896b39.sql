
-- Add 'on_the_way' to booking_status enum
ALTER TYPE public.booking_status ADD VALUE IF NOT EXISTS 'on_the_way' AFTER 'accepted';

-- Add is_active column to profiles (default true)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- Add rating column to bookings
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS rating smallint;

-- Update worker matching policy to exclude inactive workers
DROP POLICY IF EXISTS "Workers can view matching bookings" ON public.bookings;
CREATE POLICY "Workers can view matching bookings" ON public.bookings
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.user_type = 'worker'
      AND profiles.profession = bookings.service_type
      AND profiles.is_active = true
  )
);

-- Update worker accept policy to exclude inactive workers
DROP POLICY IF EXISTS "Workers can accept bookings" ON public.bookings;
CREATE POLICY "Workers can accept bookings" ON public.bookings
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.user_type = 'worker'
      AND profiles.profession = bookings.service_type
      AND profiles.is_active = true
  )
);

-- Allow clients to update their own bookings (for rating and confirming completion)
CREATE POLICY "Clients can update own bookings" ON public.bookings
FOR UPDATE USING (auth.uid() = client_id);
