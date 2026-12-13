"use client";

import { useEffect, useRef } from "react";
import { InvoiceEditor } from "@/components/invoice/InvoiceEditor";
import { useApp, useDraft, createInvoice } from "@/lib/store";

export default function NewInvoicePage() {
  const data = useApp((s) => s.data);
  const hydrated = useApp((s) => s.hydrated);
  const start = useDraft((s) => s.start);
  const draftId = useDraft((s) => s.draft?.id);
  const dirty = useDraft((s) => s.dirty);
  const created = useRef(false);

  useEffect(() => {
    if (!hydrated || created.current) return;
    // Keep an unsaved draft alive when the user navigates back to this screen.
    if (draftId && dirty) {
      created.current = true;
      return;
    }
    const nums = data.invoices
      .map((i) => parseInt(i.number.replace(/\D/g, ""), 10))
      .filter((n) => Number.isFinite(n));
    const nextNumber = Math.max(data.settings.nextNumber, ...(nums.length ? nums : [0])) + 1;
    start(
      createInvoice({
        settings: { ...data.settings, nextNumber },
        business: data.business,
      }),
    );
    created.current = true;
  }, [hydrated, draftId, dirty, data.invoices, data.settings, data.business, start]);

  return <InvoiceEditor mode="create" />;
}
