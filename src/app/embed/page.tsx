import type { Metadata } from "next";
import { Workspace } from "@/components/Workspace";
import { getLocale } from "@/lib/locale.server";
import { workspaceProps } from "@/lib/workspace-props";

export const metadata: Metadata = {
  title: "Chat",
  robots: { index: false },
};

/** Compact chat loaded in an iframe by `public/widget.js`. */
export default async function Embed() {
  const locale = await getLocale();
  return <Workspace {...workspaceProps(locale)} variant="embed" />;
}
