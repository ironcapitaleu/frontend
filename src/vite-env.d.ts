/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** `off` builds the site without accounts. */
	readonly VITE_ACCOUNTS?: string;
	/** The address of the Arkadic API, without a slash at the end. Without it, the site hides the API keys and the usage. */
	readonly VITE_API_URL?: string;
}
