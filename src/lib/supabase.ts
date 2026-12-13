import { createClient } from "@supabase/supabase-js";

// Browser-safe client (publishable/anon key). RLS only allows SELECT — used for Realtime + polling.
export const supabaseClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 20 } } },
);
