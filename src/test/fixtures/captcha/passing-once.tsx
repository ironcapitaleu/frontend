import { useEffect } from "react";

import type {
	CaptchaWidget,
	CaptchaWidgetProps,
} from "../../../lib/captcha/captcha";
import { FAKE_CAPTCHA_TOKEN } from "./always-passing";

/** The `onToken` callbacks that {@link passingOnceCaptcha} has already handed a token. */
const passedForms = new WeakSet<CaptchaWidgetProps["onToken"]>();

/**
 * A {@link CaptchaWidget} fake that hands a form {@link FAKE_CAPTCHA_TOKEN} on its first mount
 * only. It knows the form by its `onToken` callback. A later mount hands nothing, like a widget
 * whose check has not finished yet. Use it to check that a form drops a token when the widget
 * unmounts.
 */
export const passingOnceCaptcha: CaptchaWidget = function PassingOnceCaptcha({
	onToken,
}: CaptchaWidgetProps) {
	useEffect(() => {
		if (!passedForms.has(onToken)) {
			passedForms.add(onToken);
			onToken(FAKE_CAPTCHA_TOKEN);
		}
	}, [onToken]);
	return null;
};
