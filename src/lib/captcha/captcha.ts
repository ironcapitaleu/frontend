import type { ComponentType, Ref } from "react";

/** What a form can ask of a captcha widget after it renders. */
export interface CaptchaHandle {
	/** Drops the current token and starts a new challenge. */
	reset(): void;
}

/** The props that every captcha widget takes. */
export interface CaptchaWidgetProps {
	/** Gives the form a handle to reset the widget. */
	ref?: Ref<CaptchaHandle>;
	/** Receives the token when the visitor passes the challenge. */
	onToken: (token: string) => void;
	/** Runs when the token expires or the challenge fails. */
	onTokenLost: () => void;
}

/**
 * The app's port for a captcha: a widget that proves a visitor is human and
 * hands the form a token. No vendor or vendor type appears here.
 *
 * The real adapter ({@link turnstileCaptcha}) loads the Cloudflare Turnstile
 * script from the network. Tests and stories inject a fake from
 * `src/test/fixtures/captcha/` instead, so they run offline.
 */
export type CaptchaWidget = ComponentType<CaptchaWidgetProps>;
