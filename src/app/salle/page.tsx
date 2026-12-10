import type { Metadata } from "next";
import { Host } from "@/components/party/Host";

export const metadata: Metadata = {
  title: "Fastoche, sur grand écran",
  description: "Le quiz sur grand écran : chacun répond sur son téléphone.",
};

export default function Page() {
  return <Host />;
}
