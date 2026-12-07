"use client";

import { useState } from "react";
import { sea } from "@/lib/sea";
import { Game } from "./Game";
import { SeaCanvas } from "./SeaCanvas";
import { Showcase } from "./Showcase";

/** The game on a phone; on a computer, the page that sends you to your phone (globals.css chooses). */
export function Home() {
  const [here, setHere] = useState(false);
  return (
    <div className={here ? "home here" : "home"}>
      {/* First, so that the liquid is ready when a screen measures itself. */}
      <SeaCanvas />
      {!here && (
        <Showcase
          onPlay={() => {
            sea.drain();
            setHere(true);
          }}
        />
      )}
      {/* A new game once it shows, so that it measures itself and makes its entrance. */}
      <div className="game" key={String(here)}>
        <Game />
      </div>
    </div>
  );
}
