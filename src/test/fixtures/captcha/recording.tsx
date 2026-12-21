import type {
	CaptchaWidget,
	CaptchaWidgetProps,
} from "../../../lib/captcha/captcha";

/** The `onToken` of the last render of {@link recordingCaptcha}. */
let latestOnToken: CaptchaWidgetProps["onToken"] | null = null;

/**
 * A {@link CaptchaWidget} fake that hands no token itself. It keeps the `onToken` of its last
 * render, so a test can hand a token at any time with {@link handRecordedToken}, also after the
 * widget unmounted.
 */
export const recordingCaptcha: CaptchaWidget = function RecordingCaptcha({
	onToken,
}: CaptchaWidgetProps) {
	latestOnToken = onToken;
	return null;
};

/**
 * Hands `token` to the form that rendered {@link recordingCaptcha} last.
 *
 * @param token - The token to hand over.
 */
export function handRecordedToken(token: string): void {
	latestOnToken?.(token);
}
