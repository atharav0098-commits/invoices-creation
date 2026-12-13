"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { InvoiceEditor } from "@/components/invoice/InvoiceEditor";
import { useApp, useDraft, createInvoice } from "@/lib/store";

export default function EditInvoicePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const data = useApp((s) => s.data);
  const hydrated = useApp((s) => s.hydrated);
  const start = useDraft((s) => s.start);
  const draftId = useDraft((s) => s.draft?.id);
  const dirty = useDraft((s) => s.dirty);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (draftId === id) return;
    const found = data.invoices.find((i) => i.id === id);
    if (found) {
      start(found);
      setMissing(false);
    } else if (id.startsWith("new-")) {
      start(createInvoice({ settings: data.settings, business: data.business }));
      setMissing(false);
    } else {
      setMissing(true);
    }
  }, [hydrated, id, draftId, data.invoices, data.settings, data.business, start]);

  useEffect(() => {
    if (missing && hydrated) {
      const t = setTimeout(() => router.replace("/app/invoices"), 1400);
      return () => clearTimeout(t);
    }
  }, [missing, hydrated, router]);

  void dirty;

  if (missing) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
        <p className="text-[15px] font-semibold text-ink">That invoice no longer exists.</p>
        <p className="text-[13px] text-muted">Taking you back to your invoice list…</p>
      </div>
    );
  }

  return <InvoiceEditor mode="edit" />;
}
