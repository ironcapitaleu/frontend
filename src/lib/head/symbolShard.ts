// SPIKE STA-1037.
export const SHARDS = 64;
export function shardOf(symbol: string): number {
	let hash = 0;
	for (const char of symbol) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	return hash % SHARDS;
}
