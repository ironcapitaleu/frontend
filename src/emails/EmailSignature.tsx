import type { ReactElement } from "react";
import { Body, Head, Html, Img } from "@react-email/components";
import { render } from "@react-email/render";

import { PRODUCTION_ASSET_ORIGIN } from "./authEmails";
import { EMAIL_COLORS, EMAIL_SANS } from "./EmailFrame";

/**
 * The size of the stone mark in the signature, in CSS pixels. The PNG holds three times as
 * many. Run `npm run emails:mark` after a change, so the PNG keeps the size.
 */
export const EMAIL_MARK_SIZE = { width: 44, height: 37 } as const;

/** The props of {@link EmailSignature}. */
export interface EmailSignatureProps {
	/** The full name of the sender, on the first line. */
	readonly name: string;
	/** The role of the sender, on the second line before the company name. */
	readonly role: string;
	/**
	 * The origin that serves `/email/mark-stone.png`. Gmail loads the mark from this address, so
	 * it is absolute in a pasted signature. An empty string makes the path relative, which
	 * Storybook serves from `public/`.
	 */
	readonly assetOrigin?: string;
}

/**
 * The Gmail signature of a person at Arkadic: the stone mark, a thin rule, and two lines,
 * the name in ink and the role with the company name in muted text. The sender cannot know
 * whether the reader's inbox is light or dark, and Gmail recolors text but not pictures,
 * so the mark takes the stone grey that reads on both.
 *
 * It is a page that declares UTF-8, so a name with accents survives the copy. The
 * signature itself is a table with inline styles, since Gmail drops style sheets and web
 * fonts from a pasted signature.
 */
export const EmailSignature = ({
	name,
	role,
	assetOrigin = PRODUCTION_ASSET_ORIGIN,
}: EmailSignatureProps): ReactElement => (
	<Html lang="en">
		<Head />
		<Body style={{ margin: 0 }}>
			<table
				role="presentation"
				cellPadding={0}
				cellSpacing={0}
				style={{ borderCollapse: "collapse", fontFamily: EMAIL_SANS }}
			>
				<tbody>
					<tr>
						<td style={{ verticalAlign: "middle", padding: "0 12px 0 0" }}>
							<Img
								src={`${assetOrigin}/email/mark-stone.png`}
								alt=""
								width={String(EMAIL_MARK_SIZE.width)}
								height={String(EMAIL_MARK_SIZE.height)}
							/>
						</td>
						<td
							style={{
								verticalAlign: "middle",
								borderLeft: `1px solid ${EMAIL_COLORS.border}`,
								padding: "0 0 0 12px",
							}}
						>
							<div
								style={{
									fontSize: "14px",
									fontWeight: 600,
									lineHeight: "20px",
									color: EMAIL_COLORS.ink,
								}}
							>
								{name}
							</div>
							<div
								style={{
									fontSize: "12px",
									lineHeight: "18px",
									color: EMAIL_COLORS.muted,
								}}
							>
								{`${role}, Arkadic`}
							</div>
						</td>
					</tr>
				</tbody>
			</table>
		</Body>
	</Html>
);

/**
 * Renders the signature to an HTML page. Open the page in a browser, select all, copy,
 * and paste the copy into the signature box of Gmail.
 *
 * @param props - See {@link EmailSignatureProps}.
 * @returns The HTML of the page.
 */
export const renderEmailSignature = async (
	props: EmailSignatureProps,
): Promise<string> => render(<EmailSignature {...props} />);
