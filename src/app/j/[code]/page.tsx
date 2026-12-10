import type { Metadata } from "next";
import { Player } from "@/components/party/Player";

export const metadata: Metadata = { title: "Fastoche, à toi de répondre" };

export default async function Page({ params }: PageProps<"/j/[code]">) {
  const { code } = await params;
  return <Player code={code.toUpperCase()} />;
}
