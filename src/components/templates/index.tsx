import type { ComponentType } from "react";
import type { TemplateId } from "@/lib/types";
import type { TProps } from "./shared";
import { ModernTemplate, MinimalTemplate, ClassicTemplate, CorporateTemplate } from "./tpl-a";
import { ElegantTemplate, CreativeTemplate, FreelancerTemplate, GSTTemplate } from "./tpl-b";

export type { TProps };
export {
  ACCENT_SWATCHES,
  FONT_OPTIONS,
  FONT_STACKS,
  Sheet,
  amountInWords,
  docTitle,
  sheetStyle,
} from "./shared";

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  blurb: string;
  Component: ComponentType<TProps>;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "modern",
    name: "Modern Professional",
    blurb: "Accent rule, open reference grid, clean underline table.",
    Component: ModernTemplate,
  },
  {
    id: "minimal",
    name: "Minimal Clean",
    blurb: "Airy margins, hairline rules, oversized light title.",
    Component: MinimalTemplate,
  },
  {
    id: "classic",
    name: "Classic Business",
    blurb: "Serif letterhead, full-grid table, boxed totals — the tax pad look.",
    Component: ClassicTemplate,
  },
  {
    id: "corporate",
    name: "Corporate Blue",
    blurb: "Full-bleed accent band, tinted bill-to block, filled table head.",
    Component: CorporateTemplate,
  },
  {
    id: "elegant",
    name: "Elegant Black",
    blurb: "Ink header band, borderless rows, serif sign-off.",
    Component: ElegantTemplate,
  },
  {
    id: "creative",
    name: "Creative Studio",
    blurb: "Edge stripe, oversized index numeral, editorial line-item rows.",
    Component: CreativeTemplate,
  },
  {
    id: "freelancer",
    name: "Freelancer",
    blurb: "Personal headline, three-cell meta strip, pay-by-UPI panel.",
    Component: FreelancerTemplate,
  },
  {
    id: "gst",
    name: "GST Business Invoice",
    blurb: "Boxed supplier/buyer panels, HSN/SAC + CGST/SGST/IGST columns.",
    Component: GSTTemplate,
  },
];

export function getTemplate(id: TemplateId): TemplateMeta {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export function TemplateRenderer({ id, ...props }: TProps & { id: TemplateId }) {
  const { Component } = getTemplate(id);
  return <Component {...props} />;
}
