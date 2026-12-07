"use client";

import { useLayoutEffect, useRef } from "react";
import { sea } from "@/lib/sea";

export function SeaCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const detach = sea.attach(canvas.current!);
    const touch = (e: PointerEvent) => sea.kick(e.clientX / innerWidth, 25);
    addEventListener("pointerdown", touch);
    return () => {
      removeEventListener("pointerdown", touch);
      detach();
    };
  }, []);
  return <canvas ref={canvas} id="sea" aria-hidden />;
}
