import { answerCompanyPage } from "../../src/lib/head/server/companyPage";

/**
 * The Pages Function of every address under `/companies/`. It hands the request to
 * `answerCompanyPage`. A request that does not read a page goes to the static files.
 */
export const onRequest = async ({
	request,
	env,
	next,
}: {
	request: Request;
	env: { readonly ASSETS: { fetch(url: URL): Promise<Response> } };
	next: () => Promise<Response>;
}): Promise<Response> => {
	if (request.method !== "GET" && request.method !== "HEAD") {
		return next();
	}
	return answerCompanyPage(new URL(request.url).pathname, {
		loadAsset: (path) => env.ASSETS.fetch(new URL(path, request.url)),
		answerWithoutFunction: next,
	});
};
