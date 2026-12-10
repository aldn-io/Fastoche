import type { MetadataRoute } from "next";
import { NIGHT } from "@/game/rules";

/** Lets a phone add the game to its home screen and open it without the browser's bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fastoche",
    short_name: "Fastoche",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: NIGHT,
    theme_color: NIGHT,
    icons: [
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
