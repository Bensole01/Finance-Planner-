import { createClient, type SupabaseClient } from '@supabase/supabase-js';
export function getSupabaseClient():SupabaseClient|null {
 const url=import.meta.env.VITE_SUPABASE_URL as string|undefined;
 const key=(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string|undefined)||(import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined);
 if(!url||!key)return null;
 return createClient(url,key);
}
