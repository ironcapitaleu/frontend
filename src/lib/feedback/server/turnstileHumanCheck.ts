import type { HumanCheck } from "./ports";

const SITEVERIFY_URL =
	"https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * A {@link HumanCheck} that asks the Turnstile siteverify endpoint. A refused request, a status
 * other than 200, or an answer without `success: true` fails the check.
 *
 * @param secret - The secret `TURNSTILE_SECRET_KEY` of the widget.
 * @param send - The `fetch` to use. Tests pass a fake.
 */
export function turnstileHumanCheck(
	secret: string,
	send: typeof fetch,
): HumanCheck {
	return {
		verify: async (token, visitorIp) => {
			const form = new FormData();
			form.append("secret", secret);
			form.append("response", token);
			form.append("remoteip", visitorIp);
			try {
				const response = await send(SITEVERIFY_URL, {
					method: "POST",
					body: form,
				});
				if (!response.ok) {
					return false;
				}
				const answer = (await response.json()) as { success?: unknown };
				return answer.success === true;
			} catch {
				return false;
			}
		},
	};
}
