import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

/**
 * Optional client-side UI hint for the authorized admin email.
 * Server-side Supabase RLS policies are the authoritative authorization boundary.
 */
export const AUTHORIZED_ADMIN_EMAIL: string | null =
  import.meta.env.VITE_ADMIN_EMAIL?.trim().toLowerCase() || null;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a singleton Supabase browser client when VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are configured, or null otherwise.
 * Never embeds or accepts a service-role secret.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}
