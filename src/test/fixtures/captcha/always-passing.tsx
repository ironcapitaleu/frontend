import { useEffect, useImperativeHandle } from "react";

import type {
	CaptchaWidget,
	CaptchaWidgetProps,
} from "../../../lib/captcha/captcha";

/** The token that {@link alwaysPassingCaptcha} hands the form. */
export const FAKE_CAPTCHA_TOKEN = "fake-captcha-token";

/**
 * A {@link CaptchaWidget} fake that passes at once: it hands the form
 * {@link FAKE_CAPTCHA_TOKEN} when it mounts and again on each reset. Use it to
 * arrange a form that is ready to send.
 */
export const alwaysPassingCaptcha: CaptchaWidget =
	function AlwaysPassingCaptcha({ ref, onToken }: CaptchaWidgetProps) {
		useImperativeHandle(ref, () => ({
			reset: () => onToken(FAKE_CAPTCHA_TOKEN),
		}));
		useEffect(() => {
			onToken(FAKE_CAPTCHA_TOKEN);
		}, [onToken]);
		return null;
	};
