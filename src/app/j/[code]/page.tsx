import type { Metadata } from "next";
import { Player } from "@/components/party/Player";
import { COPY } from "@/i18n";

export const metadata: Metadata = { title: COPY.fr.player.title };

export default async function Page({ params }: PageProps<"/j/[code]">) {
  const { code } = await params;
  return <Player code={code.toUpperCase()} />;
}
