import type { WorkspaceProps } from "@/components/Workspace";
import type { Locale } from "./i18n";
import { kb, sourceSummaries } from "./kb";

/** Localised, serialisable props for the chat workspace (server side). */
export function workspaceProps(locale: Locale): Omit<WorkspaceProps, "variant"> {
  const c = kb.company;
  const ar = locale === "ar";
  return {
    locale,
    company: {
      name: ar ? c.name_ar : c.name,
      shortName: ar ? c.short_name_ar : c.short_name,
      tagline: ar ? c.tagline_ar : c.tagline,
    },
    assistantName: ar ? kb.assistant.name_ar : kb.assistant.name,
    sources: sourceSummaries,
  };
}
