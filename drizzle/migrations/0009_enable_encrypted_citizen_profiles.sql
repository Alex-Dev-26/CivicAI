CREATE TABLE IF NOT EXISTS public.citizen_profiles (user_id uuid PRIMARY KEY, ciphertext text NOT NULL, iv text NOT NULL, salt text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON public.citizen_profiles FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.citizen_profiles TO authenticated;
GRANT ALL ON public.citizen_profiles TO service_role;
ALTER TABLE public.citizen_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own encrypted profile" ON public.citizen_profiles FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can insert own encrypted profile" ON public.citizen_profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update own encrypted profile" ON public.citizen_profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete own encrypted profile" ON public.citizen_profiles FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);