CREATE TABLE public.reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
 rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
 comment text NOT NULL DEFAULT '' CHECK (char_length(comment) <= 1000),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.reviews TO anon, authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can read reviews" ON public.reviews FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Visitors can submit reviews" ON public.reviews FOR INSERT TO anon, authenticated WITH CHECK (char_length(trim(name)) BETWEEN 1 AND 80 AND rating BETWEEN 1 AND 5 AND char_length(comment) <= 1000);
CREATE INDEX reviews_created_at_idx ON public.reviews (created_at DESC);