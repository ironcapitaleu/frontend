import { createClient } from "@supabase/supabase-js";

import { supabaseConfig } from "./auth/supabaseConfig";
import { supabaseSessionKey } from "./auth/supabaseSession";

const { url, anonKey } = supabaseConfig();

export const supabase = createClient(url, anonKey, {
	auth: { storageKey: supabaseSessionKey(url) },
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
