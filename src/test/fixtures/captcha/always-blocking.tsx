import type { CaptchaWidget } from "../../../lib/captcha/captcha";

/**
 * A {@link CaptchaWidget} fake that never hands the form a token. Use it to
 * arrange a form whose challenge has not passed.
 */
export const alwaysBlockingCaptcha: CaptchaWidget =
	function AlwaysBlockingCaptcha() {
		return null;
	};
