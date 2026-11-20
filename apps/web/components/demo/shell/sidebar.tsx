"use client";

import { BrandMark } from "@ledgerline/ui/brand-mark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ledgerline/ui/dropdown-menu";
import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowUpRight, ChevronsUpDown, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { demoCopy } from "@/content/demo/copy";
import { CLUSTER_IDS } from "@/lib/demo/model";
import { useDemo, useFixList } from "@/lib/demo/store";
import { Kbd } from "../ui/primitives";
import { Guide } from "./guide";
import { NAV_ICONS } from "./nav-icons";
import { useShell } from "./shell-context";

const { nav, workspace, search } = demoCopy;

const noop = () => () => {};
/** ⌘K on Apple platforms, Ctrl K elsewhere. The server renders the Ctrl variant. */
function useShortcutLabel() {
  return useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? search.shortcutMac : search.shortcutOther),
    () => search.shortcutOther,
  );
}

export function isActive(pathname: string, href: string) {
  if (href === "/demo") return pathname === "/demo";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function useCounts() {
  const { fixed } = useDemo();
  const fixList = useFixList();
  return {
    "/demo/failures": CLUSTER_IDS.filter((id) => !fixed.has(id)).length,
    "/demo/fixes": fixList.filter((fix) => fix.status === "open").length,
  } as Record<string, number>;
}

function NavItem({ item, onNavigate }: { item: { label: string; href: string; icon: string }; onNavigate?: () => void }) {
  const pathname = usePathname();
  const counts = useCounts();
  const Icon = NAV_ICONS[item.icon] ?? NAV_ICONS.overview;
  const active = isActive(pathname, item.href);
  const count = counts[item.href];
  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex h-8 items-center gap-2.5 rounded-[6px] px-2 text-[13px] transition-colors duration-(--dur-micro) ease-out",
          active ? "bg-fg/[0.065] font-medium text-fg" : "text-fg-secondary hover:bg-fg/4 hover:text-fg",
        )}
      >
        {Icon ? <Icon aria-hidden strokeWidth={1.5} className={cn("size-4 shrink-0", active ? "text-fg" : "text-fg-muted group-hover:text-fg-secondary")} /> : null}
        <span className="flex-1 truncate">{item.label}</span>
        {item.icon === "live" ? (
          <span aria-label={nav.liveDot} className="mr-1 size-1.5 rounded-full bg-fg motion-safe:animate-pulse-dot" />
        ) : count ? (
          <span className="font-mono text-[11px] text-fg-muted tabular-nums">{count}</span>
        ) : null}
      </Link>
    </li>
  );
}

function WorkspaceMenu() {
  const { reset } = useDemo();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-9 w-full items-center gap-2.5 rounded-control border border-hairline bg-raised px-2.5 text-left transition-colors duration-(--dur-micro) hover:border-hairline-strong data-[state=open]:border-hairline-strong">
        <BrandMark className="h-3 text-fg" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13px] leading-4 font-medium text-fg">{workspace.name}</span>
        </span>
        <ChevronsUpDown aria-hidden strokeWidth={1.5} className="size-3.5 text-fg-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>{workspace.menuLabel}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value="postbox">
          <DropdownMenuRadioItem value="postbox">
            <BrandMark className="h-3 text-fg" />
            <span className="flex-1">{workspace.current}</span>
            <span className="font-mono text-[11px] text-fg-muted">{workspace.currentNote}</span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="h-auto items-start py-2">
          <a href={workspace.addHref}>
            <ArrowUpRight aria-hidden strokeWidth={1.5} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-fg">{workspace.add}</span>
              <span className="text-[12px] text-fg-muted">{workspace.addHint}</span>
            </span>
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={reset} className="h-auto items-start py-2">
          <RotateCcw aria-hidden strokeWidth={1.5} className="mt-0.5" />
          <span className="flex flex-col gap-0.5">
            <span className="text-fg">{workspace.reset}</span>
            <span className="text-[12px] text-fg-muted">{workspace.resetHint}</span>
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SearchButton({ className }: { className?: string }) {
  const { setPaletteOpen } = useShell();
  const shortcut = useShortcutLabel();
  return (
    <button
      type="button"
      onClick={() => setPaletteOpen(true)}
      className={cn(
        "flex h-8 w-full items-center gap-2 rounded-control border border-hairline bg-raised/60 px-2.5 text-[13px] text-fg-muted",
        "transition-colors duration-(--dur-micro) hover:border-hairline-strong hover:text-fg-secondary",
        className,
      )}
    >
      <Search aria-hidden strokeWidth={1.5} className="size-3.5" />
      <span className="flex-1 text-left">{search.label}</span>
      <Kbd>{shortcut}</Kbd>
    </button>
  );
}

/** The app's left column. Also rendered inside the mobile sheet, where links close it. */
export function Sidebar({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  return (
    <div className={cn("flex min-h-0 flex-col gap-4 overflow-y-auto px-3 pt-3 pb-3", className)}>
      <div className="flex flex-col gap-2">
        <WorkspaceMenu />
        <SearchButton />
      </div>
      <nav aria-label={nav.label} className="flex flex-col gap-4">
        <ul className="flex flex-col gap-0.5">
          {nav.main.map((item) => (
            <NavItem key={item.href} item={item} onNavigate={onNavigate} />
          ))}
        </ul>
        <div className="flex flex-col gap-1">
          <p className="px-2 font-mono text-[11px] text-fg-muted">{nav.labTitle}</p>
          <ul className="flex flex-col gap-0.5">
            {nav.lab.map((item) => (
              <NavItem key={item.href} item={item} onNavigate={onNavigate} />
            ))}
          </ul>
        </div>
      </nav>
      <div className="mt-auto flex flex-col gap-3 pt-4">
        <Guide onNavigate={onNavigate} />
        <ul className="flex flex-col gap-0.5">
          {nav.footer.map((item) => (
            <NavItem key={item.href} item={item} onNavigate={onNavigate} />
          ))}
        </ul>
      </div>
    </div>
  );
}
