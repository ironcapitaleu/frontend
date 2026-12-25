import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router";

import Footer from "../../../components/Footer";
import { CompanyGatewayProvider } from "../../../contexts/CompanyGatewayContext";
import { CompanySourceProvider } from "../../../contexts/CompanySourceContext";
import { ScreenerSourceProvider } from "../../../contexts/ScreenerSourceContext";
import { SITEMAP_MEMBERS } from "../../../pages/public/sitemap";
import { pageHead } from "../pageHead";
import { withPageHead, withSummary } from "./headHtml";

const PAGES = import.meta.glob<ComponentType>(
	[
		"../../../pages/public/*.tsx",
		"!../../../pages/public/*.test.tsx",
		"!../../../pages/public/*.stories.tsx",
	],
	{ eager: true, import: "default" },
);

/** The HTML of one public page. */
export interface PublicPage {
	/** The path of the page, such as `/about`. */
	readonly path: string;
	/** The whole document, with the head and the text of the page. */
	readonly html: string;
}

/**
 * Returns the HTML of each page of the sitemap, from `appHtml`, the text of the built `index.html`.
 * The build writes them to files, so a reader without JavaScript gets the title and the text of the
 * page.
 *
 * The text comes from the component that a visitor sees, in the state before any data loads. A
 * visitor with JavaScript never sees this copy, because the class `js` hides it and the app
 * replaces it.
 *
 * @throws MissingHtmlPlace when `appHtml` lacks a place that the head or the text needs.
 */
export function publicPages(appHtml: string): PublicPage[] {
	return SITEMAP_MEMBERS.map(({ module, path }) => ({
		path,
		html: withSummary(
			withPageHead(appHtml, pageHead(path)),
			renderPage(path, PAGES[`../../../pages/public/${module}.tsx`]),
		),
	}));
}

function renderPage(path: string, Page: ComponentType): string {
	return renderToStaticMarkup(
		<CompanyGatewayProvider>
			<CompanySourceProvider>
				<ScreenerSourceProvider>
					<StaticRouter location={path}>
						{/* Without JavaScript, the browser would send the contact form as part of the
						    address. A disabled fieldset turns every control off and keeps the links. */}
						<fieldset disabled className="[.js_&]:hidden min-w-0">
							<main>
								<Page />
							</main>
							<Footer onSendFeedback={() => {}} />
						</fieldset>
					</StaticRouter>
				</ScreenerSourceProvider>
			</CompanySourceProvider>
		</CompanyGatewayProvider>,
	);
}
