import type { CreatedApiKey } from "./gateway";

/**
 * The terminal command that removes the connection of {@link connectCommand}.
 * Claude Code refuses to add a second connection with the same name.
 */
export const DISCONNECT_COMMAND = "claude mcp remove --scope user arkadic";

/**
 * Returns the terminal command that connects Claude Code to the MCP server of
 * Arkadic with the new key. The command contains the full key, so never store
 * or log it.
 */
export function connectCommand({
	secret,
	mcpUrl,
}: Pick<CreatedApiKey, "secret" | "mcpUrl">): string {
	// Without `--scope user`, the connection works only in the current folder.
	return `claude mcp add --transport http --scope user arkadic "${mcpUrl}" --header "Authorization: Bearer ${secret}"`;
}
