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
 * The colors of the email frame. Ink, muted text, and the border are the hex forms of
 * `--foreground`, `--muted-foreground`, and `--border` in the light theme. Stone is the
 * mark on a background the sender cannot know: about 4:1 on white and on dark grey.
 */
export const EMAIL_COLORS = {
	band: "#0D0D0D",
	button: "#181613",
	buttonText: "#FFFFFF",
	page: "#ECEBE8",
	body: "#FFFFFF",
	ink: "#181613",
	muted: "#5F5A55",
	border: "#DBD9D4",
	stone: "#857F79",
} as const;

const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
const MONO = "'Roboto Mono', Menlo, Consolas, 'Courier New', monospace";
/** The sans-serif stack of the emails: Inter where it is installed, else the system face. */
export const EMAIL_SANS =
	"Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** The button of an email. */
export interface EmailAction {
	/** The text of the button. */
	readonly label: string;
	/** The address the button opens. */
	readonly url: string;
}

/** The props of {@link EmailFrame}. */
export interface EmailFrameProps {
	/** The heading of the email, set in Playfair Display. */
	readonly title: string;
	/** The inbox preview line. Email apps show it after the subject. */
	readonly preview: string;
	/** The main text, above the code and the button. */
	readonly body: string;
	/** The 6-digit code, set large in a monospace face above the button. An email without it shows no code. */
	readonly code?: string;
	/** The button. An email without it shows no button. */
	readonly action?: EmailAction;
	/** The small text at the end: how long the code or link works, and what to do if the email is unexpected. */
	readonly note: string;
	/**
	 * The origin that serves `/email/logo.png`, `/email/mark.png`, and the Playfair font.
	 * Email apps load each picture from this address, so it is absolute in a sent email.
	 * An empty string makes the paths relative, which Storybook serves from `public/`.
	 */
	readonly assetOrigin: string;
}

/**
 * The frame of every system email: a black band with the white logo, a white body with
 * an optional code and an optional ink button, and a footer signed with the small ink mark.
 *
 * Email apps do not show SVG or CSS gradients, so the logo and the mark are pictures.
 */
export const EmailFrame = ({
	title,
	preview,
	body,
	code,
	action,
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
				fontFamily: EMAIL_SANS,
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
					{code !== undefined && (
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
					)}
					{action !== undefined && (
						<Button
							href={action.url}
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
							{action.label}
						</Button>
					)}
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
