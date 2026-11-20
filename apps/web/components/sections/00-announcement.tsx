import { ArrowRight } from "lucide-react";
import { landing } from "@/content/landing";
import { DismissAnnouncement } from "./dismiss-announcement";

const { announcement } = landing;

export function Announcement() {
  const text = announcement.text.replace(/\s*→$/, "");
  return (
    <div
      id={announcement.id}
      data-surface="ink"
      className="relative flex min-h-10 items-center justify-center border-b border-hairline bg-surface py-2 pr-12 pl-4 in-data-[announcement=dismissed]:hidden"
    >
      <a
        href={announcement.href}
        className="group inline-flex items-center gap-1.5 rounded-[4px] text-center font-mono text-xs leading-4 text-fg-secondary transition-colors duration-(--dur-micro) hover:text-fg sm:text-[13px]"
      >
        <span>{text}</span>
        <ArrowRight
          aria-hidden
          strokeWidth={1.5}
          className="size-3.5 shrink-0 transition-transform duration-(--dur-micro) ease-out motion-safe:group-hover:translate-x-[3px]"
        />
      </a>
      <DismissAnnouncement label={announcement.dismiss} />
    </div>
  );
}
