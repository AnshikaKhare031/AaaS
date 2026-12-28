"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function CatalogUnavailable() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="text-center py-10 text-burgundy">
      <p role="status">{pending ? "Loading pieces…" : "We couldn’t load the collection. Please try again."}</p>
      <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())}
        className="cursor-pointer mt-4 rounded-full bg-burgundy text-cream px-6 py-3 disabled:opacity-60">Try again</button>
    </div>
  );
}
