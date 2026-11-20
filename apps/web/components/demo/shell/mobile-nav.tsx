"use client";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@ledgerline/ui/sheet";
import { Menu, Search } from "lucide-react";
import { demoCopy } from "@/content/demo/copy";
import { IconButton } from "../ui/primitives";
import { Sidebar } from "./sidebar";
import { useShell } from "./shell-context";

const { nav, search } = demoCopy;

/** Below 1024px the sidebar folds into a sheet, opened from the page bar. */
export function MobileNav() {
  const { navOpen, setNavOpen } = useShell();
  return (
    <Sheet open={navOpen} onOpenChange={setNavOpen}>
      <SheetTrigger asChild>
        <IconButton aria-label={nav.openMenu} className="size-9 lg:hidden">
          <Menu aria-hidden strokeWidth={1.5} className="size-5!" />
        </IconButton>
      </SheetTrigger>
      <SheetContent closeLabel={nav.closeMenu} aria-describedby={undefined} className="flex max-h-[88dvh] flex-col">
        <SheetTitle className="sr-only">{nav.menuTitle}</SheetTitle>
        <Sidebar className="pt-14" onNavigate={() => setNavOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

export function MobileSearch() {
  const { setPaletteOpen } = useShell();
  return (
    <IconButton aria-label={search.label} onClick={() => setPaletteOpen(true)} className="size-9 lg:hidden">
      <Search aria-hidden strokeWidth={1.5} />
    </IconButton>
  );
}
