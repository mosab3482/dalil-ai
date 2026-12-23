import { Workspace } from "@/components/Workspace";
import { getLocale } from "@/lib/locale.server";
import { workspaceProps } from "@/lib/workspace-props";

export default async function Home() {
  const locale = await getLocale();
  return <Workspace {...workspaceProps(locale)} variant="full" />;
}
