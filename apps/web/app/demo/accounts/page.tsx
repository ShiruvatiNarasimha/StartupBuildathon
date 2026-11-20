import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountsList } from "@/components/demo/accounts/accounts-list";
import { accountsCopy } from "@/content/demo/copy-production";

export const metadata: Metadata = { title: accountsCopy.title };

export default function AccountsPage() {
  return (
    <Suspense>
      <AccountsList />
    </Suspense>
  );
}
