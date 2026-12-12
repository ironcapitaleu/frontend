import type { ReactNode } from "react";
import {
	Body,
	Button,
	Container,
	Head,
	Heading,
	Html,
	Img,
	Preview,
	Section,
	Text,
} from "@react-email/components";

/**
 * The colors of the email frame, as hex values.
 *
 * Email apps ignore CSS custom properties and `oklch()`, so the frame cannot use the
 * semantic tokens of `src/index.css`. Each value here is the hex form of a light-theme
 * token or a brand color. Ink, muted text, and the border match `--foreground`,
 * `--muted-foreground`, and `--border`. The button is deep champagne, which keeps
 * white text above 4.5:1.
 */
export const EMAIL_COLORS = {
	band: "#0D0D0D",
	bandLine: "#C8B189",
	button: "#8E7246",
	buttonText: "#FFFFFF",
	page: "#ECEBE8",
	body: "#FFFFFF",
	ink: "#1C1914",
	muted: "#5E584F",
	border: "#DCD5C9",
} as const;

const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const MONO = "'Roboto Mono', Menlo, Consolas, 'Courier New', monospace";
const SANS =
	"Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** The props of {@link EmailFrame}. */
export interface EmailFrameProps {
	/** The heading of the email, set in Playfair Display. */
	readonly title: string;
	/** The inbox preview line. Email apps show it after the subject. */
	readonly preview: string;
	/** The main text, above the code. */
	readonly body: string;
	/** The 6-digit sign-in code, set large in a monospace face above the button. */
	readonly code: string;
	/** The text of the button. */
	readonly actionLabel: string;
	/** The address the button opens. */
	readonly actionUrl: string;
	/** The small text under the button: how long the link works, and what to do if the email is unexpected. */
	readonly note: string;
	/**
	 * The origin that serves `/email/logo.png`, `/email/mark.png`, and the Playfair font.
	 * Email apps load each picture from this address, so it is absolute in a sent email.
	 * An empty string makes the paths relative, which Storybook serves from `public/`.
	 */
	readonly assetOrigin: string;
}

/**
 * The frame of every system email: a black band with the champagne logo, a champagne
 * line under the band, a white body with the sign-in code and one deep champagne button,
 * and a footer signed with the small mark.
 *
 * Email apps do not show SVG or CSS gradients, so the logo and the mark are pictures.
 */
export const EmailFrame = ({
	title,
	preview,
	body,
	code,
	actionLabel,
	actionUrl,
	note,
	assetOrigin,
}: EmailFrameProps): ReactNode => (
	<Html lang="en">
		<Head>
			{/* An @font-face rule only. React Email's `Font` sets the family on every element, and only the title uses Playfair. */}
			<style>{`@font-face { font-family: 'Playfair Display'; font-style: normal; font-weight: 400 900; src: url(${assetOrigin}/email/playfair-display.woff2) format('woff2'); }`}</style>
		</Head>
		<Preview>{preview}</Preview>
		<Body
			style={{
				backgroundColor: EMAIL_COLORS.page,
				margin: 0,
				padding: "28px 12px",
				fontFamily: SANS,
				color: EMAIL_COLORS.ink,
			}}
		>
			<Container
				style={{
					maxWidth: "480px",
					backgroundColor: EMAIL_COLORS.body,
					borderRadius: "6px",
					overflow: "hidden",
				}}
			>
				<Section
					style={{
						backgroundColor: EMAIL_COLORS.band,
						borderBottom: `3px solid ${EMAIL_COLORS.bandLine}`,
						padding: "26px",
						textAlign: "center",
					}}
				>
					<Img
						src={`${assetOrigin}/email/logo.png`}
						alt="Arkadic"
						width="180"
						height="34"
						style={{ margin: "0 auto" }}
					/>
				</Section>
				<Section style={{ padding: "32px 32px 28px" }}>
					<Heading
						as="h1"
						style={{
							fontFamily: SERIF,
							fontSize: "26px",
							fontWeight: 500,
							lineHeight: "1.3",
							margin: "0 0 16px",
						}}
					>
						{title}
					</Heading>
					<Text
						style={{
							fontSize: "14px",
							lineHeight: "1.6",
							color: EMAIL_COLORS.muted,
							margin: "0 0 20px",
						}}
					>
						{body}
					</Text>
					<Text
						style={{
							fontFamily: MONO,
							fontSize: "30px",
							fontWeight: 600,
							letterSpacing: "0.3em",
							lineHeight: "1.2",
							color: EMAIL_COLORS.ink,
							backgroundColor: EMAIL_COLORS.page,
							borderRadius: "6px",
							padding: "14px 0 14px 0.3em",
							textAlign: "center",
							margin: "0 0 20px",
						}}
					>
						{code}
					</Text>
					<Button
						href={actionUrl}
						style={{
							backgroundColor: EMAIL_COLORS.button,
							color: EMAIL_COLORS.buttonText,
							borderRadius: "6px",
							fontSize: "14px",
							fontWeight: 500,
							lineHeight: "18px",
							padding: "13px 22px",
						}}
					>
						{actionLabel}
					</Button>
					<Text
						style={{
							fontSize: "12px",
							lineHeight: "1.6",
							color: EMAIL_COLORS.muted,
							margin: "20px 0 0",
						}}
					>
						{note}
					</Text>
				</Section>
				<Section
					style={{
						borderTop: `1px solid ${EMAIL_COLORS.border}`,
						padding: "18px 32px",
					}}
				>
					<Img
						src={`${assetOrigin}/email/mark.png`}
						alt=""
						width="16"
						height="14"
						style={{
							display: "inline-block",
							verticalAlign: "middle",
							marginRight: "10px",
						}}
					/>
					<span
						style={{
							fontSize: "11px",
							color: EMAIL_COLORS.muted,
							verticalAlign: "middle",
						}}
					>
						Arkadic · arkadic.com
					</span>
				</Section>
			</Container>
		</Body>
	</Html>
);
