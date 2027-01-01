import { createClient } from "@supabase/supabase-js";

import { supabaseSessionKey } from "./auth/supabaseSession";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
	throw new Error(
		"Missing Supabase environment variables. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env.local file.",
	);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
	auth: { storageKey: supabaseSessionKey(supabaseUrl) },
});

// Type definitions for your database tables
export interface Company {
	id: string;
	name: string;
	symbol: string;
	sector: string | null;
	price: number | null;
	market_cap: number | null;
	change_percent: number | null;
	created_at: string;
}
