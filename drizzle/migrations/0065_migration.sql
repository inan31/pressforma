ALTER TABLE public.phone_otps ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'bd';
CREATE INDEX IF NOT EXISTS phone_otps_provider_created_idx ON public.phone_otps(provider, created_at);