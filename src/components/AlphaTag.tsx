import { useRef, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Link } from "react-router";

import { TextLink } from "./ui/text";
import { useSendFeedback } from "../contexts/SendFeedbackContext";

const linkClass =
	"cursor-pointer py-2.5 text-left text-lg underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring";

/**
 * The tag "Alpha" beside the brand mark. A press opens a note under it. The note says what alpha
 * means. It links to the list of what is missing on the About page, and has a button that opens the
 * feedback panel. The link, the button, a press outside, or the Escape key closes it.
 */
export function AlphaTag() {
	const [isOpen, setIsOpen] = useState(false);
	const sendFeedback = useSendFeedback();
	const followedLink = useRef(false);

	const setOpen = (open: boolean) => {
		if (open) followedLink.current = false;
		setIsOpen(open);
	};
	const followLink = () => {
		followedLink.current = true;
		setIsOpen(false);
	};

	return (
		<Popover.Root open={isOpen} onOpenChange={setOpen}>
			<Popover.Trigger className="btn-tactile relative cursor-pointer rounded-full border border-muted-foreground/60 px-2 py-0.5 text-sm font-medium text-muted-foreground outline-none after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring data-popup-open:text-foreground">
				Alpha
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner
					side="bottom"
					align="start"
					alignOffset={-6}
					sideOffset={14}
					collisionPadding={16}
					className="isolate z-50"
				>
					<Popover.Popup
						// The link moves the focus to the part of the page that it names.
						finalFocus={() => !followedLink.current}
						className="flex print:hidden w-80 max-w-(--available-width) origin-(--transform-origin) flex-col gap-2 rounded-lg bg-popover p-4.5 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
					>
						<Popover.Title className="font-classic text-18 font-semibold">
							Arkadic is in alpha
						</Popover.Title>
						<Popover.Description className="text-left text-lg text-muted-foreground">
							Features change, and some figures can be missing or wrong. Check
							the filing before you rely on a number.
						</Popover.Description>
						<div className="flex flex-wrap gap-x-5">
							<TextLink
								render={<Link to="/about#missing" onClick={followLink} />}
								className={linkClass}
							>
								What is still missing
							</TextLink>
							<TextLink
								render={
									<button
										type="button"
										onClick={() => {
											setIsOpen(false);
											sendFeedback();
										}}
									/>
								}
								className={linkClass}
							>
								Send feedback
							</TextLink>
						</div>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
