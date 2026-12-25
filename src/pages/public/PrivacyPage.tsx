import { Link } from "react-router";

import { Heading } from "@/components/ui/heading";
import { Container, Section } from "@/components/ui/section";
import { Text, TextLink } from "@/components/ui/text";

function HeroSection() {
	return (
		<Section spacing="lg" divider="bottom" className="text-center">
			<Container className="flex flex-col gap-3">
				<Heading level={1} variant="page">
					Privacy Policy
				</Heading>
				<Text font="sans" size="sm">
					Last updated: 25 December 2026
				</Text>
			</Container>
		</Section>
	);
}

function WhoWeAreSection() {
	return (
		<Section>
			<Container className="flex flex-col gap-6">
				<Heading variant="section">Who We Are</Heading>
				<Text>
					Arkadic is the data controller responsible for the personal data you
					provide through this website. We are based in Zürich, Switzerland. You
					can reach us at{" "}
					<TextLink href="mailto:contact@ironcapital.eu">
						contact@ironcapital.eu
					</TextLink>
					.
				</Text>
			</Container>
		</Section>
	);
}

function DataWeCollectSection() {
	return (
		<Section divider="top">
			<Container className="flex flex-col gap-6">
				<Heading variant="section">Data We Collect</Heading>
				<Text>
					Our <TextLink render={<Link to="/contact" />}>contact form</TextLink>{" "}
					takes no messages at the moment. Everything this policy says about the
					form applies from the day it takes messages. From that day, we collect
					the following personal data from it:
				</Text>
				<Text render={<ul />} className="list-disc pl-5 flex flex-col gap-2">
					<li>
						<strong className="text-foreground font-medium">Full name</strong> —
						to address you by name in our reply.
					</li>
					<li>
						<strong className="text-foreground font-medium">
							Email address
						</strong>{" "}
						— to send you a response.
					</li>
					<li>
						<strong className="text-foreground font-medium">
							Message content
						</strong>{" "}
						— the subject and body of your inquiry.
					</li>
				</Text>
				<FeedbackReportData />
				<VisitData />
				<Text>
					We collect no other personal data through this website unless you
					explicitly provide it.
				</Text>
			</Container>
		</Section>
	);
}

/** What a feedback report carries. The panel sends the facts of the page without showing them. */
function FeedbackReportData() {
	return (
		<>
			<Text>
				When you send a report through the Feedback button, the report carries
				the following data:
			</Text>
			<Text render={<ul />} className="list-disc pl-5 flex flex-col gap-2">
				<li>
					<strong className="text-foreground font-medium">
						Your answers and notes
					</strong>{" "}
					— what you chose and wrote in the panel.
				</li>
				<li>
					<strong className="text-foreground font-medium">Screenshots</strong> —
					the screenshots you add, and a screenshot of each value or area you
					mark on a page. A screenshot shows what the page showed you.
				</li>
				<li>
					<strong className="text-foreground font-medium">Marks</strong> — for
					each mark, the address of the page, the text you marked, where on the
					page it sits, the kind, the name and the note you gave it, and the
					theme, the size of the window, and the time when you marked it.
				</li>
				<li>
					<strong className="text-foreground font-medium">
						Facts of the page
					</strong>{" "}
					— the address and title of the page, the page where you began the
					report, the theme, the size of the window, the language and the
					browser (user agent) you use, and the time you sent the report. They
					tell us where a problem appeared and how to show it again.
				</li>
			</Text>
			<Text>
				A report asks for no name and no email address. To limit how many
				reports one visitor sends, we keep a counter under a keyed hash of your
				IP address. The counter does not hold the address, and it expires one
				day after your last report.
			</Text>
		</>
	);
}

/** What Cloudflare Web Analytics records. A setting of the Cloudflare dashboard adds its script. */
function VisitData() {
	return (
		<>
			<Text>
				We also count the visits to this website. For each page view, Cloudflare
				Web Analytics records the following data:
			</Text>
			<Text
				render={<ul aria-label="Data of a page view" />}
				className="list-disc pl-5 flex flex-col gap-2"
			>
				<li>
					the address of the page and of the first page of your visit, without
					the part after a question mark
				</li>
				<li>the page that led you here</li>
				<li>your country</li>
				<li>your browser, your operating system, and your type of device</li>
				<li>
					how fast the page loaded and reacted to you, how much its layout
					moved, and which parts of the page caused a delay or a movement
				</li>
				<li>how much memory the page used in your browser</li>
			</Text>
		</>
	);
}

function PurposeSection() {
	return (
		<Section divider="top">
			<Container className="flex flex-col gap-6">
				<Heading variant="section">Purpose & Legal Basis</Heading>
				<Text>
					We process the data of the contact form solely to respond to your
					inquiry. The legal basis for this processing is your explicit consent,
					given when you check the consent checkbox on the contact form (Art.
					6(1)(a) GDPR and nDSG Art. 31).
				</Text>
				<Text>
					You may withdraw your consent at any time by contacting us at{" "}
					<TextLink href="mailto:contact@ironcapital.eu">
						contact@ironcapital.eu
					</TextLink>
					. Withdrawal does not affect the lawfulness of any processing carried
					out before the withdrawal.
				</Text>
				<Text>
					We process feedback reports to find and fix problems on this website.
					The legal basis is our legitimate interest in a website that works
					(Art. 6(1)(f) GDPR and nDSG Art. 31).
				</Text>
				<Text>
					We count visits to learn which pages people use and how fast they
					load. The legal basis is our legitimate interest in improving this
					website (Art. 6(1)(f) GDPR and nDSG Art. 31).
				</Text>
			</Container>
		</Section>
	);
}

function ThirdPartyProcessorsSection() {
	return (
		<Section divider="top">
			<Container className="flex flex-col gap-6">
				<Heading variant="section">Third-Party Processors</Heading>
				<Text>
					We use the following third-party services to operate the contact form
					and the feedback reports, and to count visits:
				</Text>
				<div className="flex flex-col gap-5">
					<div className="flex flex-col gap-2">
						<Heading level={3} variant="subsection">
							Resend
						</Heading>
						<Text size="sm">
							We use{" "}
							<TextLink
								href="https://resend.com"
								target="_blank"
								rel="noopener noreferrer"
							>
								Resend
							</TextLink>{" "}
							to deliver your message to our inbox. Your name, email address,
							and message are transmitted to Resend's servers. Resend processes
							data under standard contractual clauses (SCCs) where applicable.
							See the{" "}
							<TextLink
								href="https://resend.com/legal/privacy-policy"
								target="_blank"
								rel="noopener noreferrer"
							>
								Resend Privacy Policy
							</TextLink>{" "}
							for full details.
						</Text>
					</div>
					<div className="flex flex-col gap-2">
						<Heading level={3} variant="subsection">
							Linear
						</Heading>
						<Text size="sm">
							We use{" "}
							<TextLink
								href="https://linear.app"
								target="_blank"
								rel="noopener noreferrer"
							>
								Linear
							</TextLink>{" "}
							to store each feedback report as a ticket for our team, with its
							screenshots. See the{" "}
							<TextLink
								href="https://linear.app/privacy"
								target="_blank"
								rel="noopener noreferrer"
							>
								Linear Privacy Policy
							</TextLink>{" "}
							for full details.
						</Text>
					</div>
					<div className="flex flex-col gap-2">
						<Heading level={3} variant="subsection">
							Cloudflare Turnstile
						</Heading>
						<Text size="sm">
							We use{" "}
							<TextLink
								href="https://www.cloudflare.com/products/turnstile/"
								target="_blank"
								rel="noopener noreferrer"
							>
								Cloudflare Turnstile
							</TextLink>{" "}
							to protect the contact form and the feedback reports from
							automated submissions. Turnstile processes your IP address and
							browser signals (user agent, interaction patterns) for bot
							detection purposes. No CAPTCHA image is shown. Turnstile does not
							have access to your name, email, message content, or report.
							Cloudflare's own retention practices are governed by the{" "}
							<TextLink
								href="https://www.cloudflare.com/privacypolicy/"
								target="_blank"
								rel="noopener noreferrer"
							>
								Cloudflare Privacy Policy
							</TextLink>
							, which we do not control.
						</Text>
					</div>
					<div className="flex flex-col gap-2">
						<Heading level={3} variant="subsection">
							Cloudflare Web Analytics
						</Heading>
						<Text size="sm">
							We use{" "}
							<TextLink
								href="https://developers.cloudflare.com/web-analytics/about/"
								target="_blank"
								rel="noopener noreferrer"
							>
								Cloudflare Web Analytics
							</TextLink>{" "}
							to count the visits to this website. Your browser loads a script
							from Cloudflare and sends the data of each page view to
							Cloudflare. Cloudflare receives your IP address with these
							requests, as every server does. According to Cloudflare, it does
							not store the address, and the script stores nothing on your
							device and reads no cookies. Cloudflare can process the data in
							another country. See the{" "}
							<TextLink
								href="https://www.cloudflare.com/privacypolicy/"
								target="_blank"
								rel="noopener noreferrer"
							>
								Cloudflare Privacy Policy
							</TextLink>{" "}
							for full details.
						</Text>
					</div>
				</div>
			</Container>
		</Section>
	);
}

function RetentionSection() {
	return (
		<Section divider="top">
			<Container className="flex flex-col gap-6">
				<Heading variant="section">Data Retention</Heading>
				<Text>
					We retain the personal data you submit through the contact form for a
					maximum of{" "}
					<strong className="text-foreground font-medium">90 days</strong> from
					the date of submission. After this period, we permanently delete the
					data from our systems (inbox and any copies). This period covers the
					data that Arkadic directly holds. Third-party processors listed above
					retain data according to their own policies, which we do not control.
				</Text>
				<Text>
					We retain a feedback report, with its screenshots, for a maximum of{" "}
					<strong className="text-foreground font-medium">12 months</strong>{" "}
					from the date you send it. After this period, we delete it. Linear
					removes a deleted report for good within 30 days.
				</Text>
				<Text>
					We can see the visit statistics of the last{" "}
					<strong className="text-foreground font-medium">6 months</strong>.
				</Text>
			</Container>
		</Section>
	);
}

function YourRightsSection() {
	return (
		<Section divider="top">
			<Container className="flex flex-col gap-6">
				<Heading variant="section">Your Rights</Heading>
				<Text>
					Under the GDPR and the Swiss Federal Act on Data Protection (nDSG),
					you have the following rights regarding your personal data:
				</Text>
				<Text render={<ul />} className="list-disc pl-5 flex flex-col gap-2">
					<li>
						<strong className="text-foreground font-medium">Access</strong> —
						request a copy of the data we hold about you.
					</li>
					<li>
						<strong className="text-foreground font-medium">
							Rectification
						</strong>{" "}
						— ask us to correct inaccurate or incomplete data.
					</li>
					<li>
						<strong className="text-foreground font-medium">Erasure</strong> —
						request deletion of your data ("right to be forgotten").
					</li>
					<li>
						<strong className="text-foreground font-medium">Restriction</strong>{" "}
						— ask us to limit how we use your data.
					</li>
					<li>
						<strong className="text-foreground font-medium">Portability</strong>{" "}
						— receive your data in a structured, machine-readable format.
					</li>
					<li>
						<strong className="text-foreground font-medium">Objection</strong> —
						object to the processing of your data.
					</li>
					<li>
						<strong className="text-foreground font-medium">
							Lodge a complaint
						</strong>{" "}
						— file a complaint with the Swiss Federal Data Protection and
						Information Commissioner (
						<TextLink
							href="https://www.edoeb.admin.ch"
							target="_blank"
							rel="noopener noreferrer"
						>
							FDPIC
						</TextLink>
						) or your local EU supervisory authority.
					</li>
				</Text>
			</Container>
		</Section>
	);
}

function ContactSection() {
	return (
		<Section divider="top">
			<Container className="flex flex-col gap-6">
				<Heading variant="section">Contact Us</Heading>
				<Text>
					For any questions about this Privacy Policy or to exercise your data
					rights, please contact us at{" "}
					<TextLink href="mailto:contact@ironcapital.eu">
						contact@ironcapital.eu
					</TextLink>
					.
				</Text>
			</Container>
		</Section>
	);
}

function PrivacyPage() {
	return (
		<>
			<HeroSection />
			<WhoWeAreSection />
			<DataWeCollectSection />
			<PurposeSection />
			<ThirdPartyProcessorsSection />
			<RetentionSection />
			<YourRightsSection />
			<ContactSection />
		</>
	);
}

export default PrivacyPage;
