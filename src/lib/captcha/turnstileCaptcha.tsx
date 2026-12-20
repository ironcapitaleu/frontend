import { useImperativeHandle, useRef } from "react";

import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";

import type { CaptchaWidget, CaptchaWidgetProps } from "./captcha";

/**
 * The Turnstile site key from `VITE_TURNSTILE_SITE_KEY`, or Cloudflare's
 * always-pass test key when that is unset.
 */
const SITE_KEY =
	import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "1x00000000000000000000AA";

/**
 * The {@link CaptchaWidget} that wraps Cloudflare Turnstile. This is the only
 * module that imports the Turnstile package.
 *
 * The widget loads its script from `challenges.cloudflare.com`, so only the
 * running app uses it. Tests and stories inject a fake.
 */
export const turnstileCaptcha: CaptchaWidget = function TurnstileCaptcha({
	ref,
	onToken,
	onTokenLost,
}: CaptchaWidgetProps) {
	const turnstileRef = useRef<TurnstileInstance>(null);
	useImperativeHandle(ref, () => ({
		reset: () => turnstileRef.current?.reset(),
	}));
	return (
		<Turnstile
			ref={turnstileRef}
			siteKey={SITE_KEY}
			onSuccess={onToken}
			onExpire={onTokenLost}
			onError={onTokenLost}
		/>
	);
};
