import type { Metadata } from "next";
import { Host } from "@/components/party/Host";
import { COPY } from "@/i18n";

export const metadata: Metadata = {
  title: COPY.fr.room.title,
  description: COPY.fr.room.description,
};

export default function Page() {
  return <Host />;
}
