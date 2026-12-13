import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-only admin client (secret/service-role key). Used by API routes, webhooks and Inngest.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
