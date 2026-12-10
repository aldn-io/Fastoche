"use client";

import { type FormEvent, type RefObject, useEffect, useRef, useState } from "react";
import { destination } from "@/party/scan";
import { Sheet } from "./Sheet";

/** How often a frame is read: often enough to feel instant, rarely enough to stay cool. */
const EVERY = 150;
/** Frames are read this wide at most: a QR code on a screen does not need more. */
const WIDTH = 640;

/**
 * Scans the QR code of a big screen without leaving the app: on an iPhone, a site added to the home
 * screen would otherwise open the camera's link in Safari. The code can be typed too.
 */
export function ScanDialog({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState("");
  const [code, setCode] = useState("");

  // The camera only while the sheet is open.
  useEffect(() => {
    const dialog = ref.current!;
    const watch = new MutationObserver(() => setOn(dialog.open));
    watch.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    return () => watch.disconnect();
  }, [ref]);

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null;
    let timer = 0;
    let stop = false;
    const go = (to: string) => {
      stop = true;
      location.assign(to);
    };
    (async () => {
      setProblem("");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      } catch {
        return setProblem("Pas d'accès à la caméra. Tape le code affiché sur l'écran.");
      }
      if (stop) return stream.getTracks().forEach((t) => t.stop());
      const node = video.current!;
      node.srcObject = stream;
      await node.play().catch(() => {});
      // Loaded now only: nobody needs it until they scan.
      const { default: jsQR } = await import("jsqr");
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      const read = () => {
        if (stop) return;
        const { videoWidth: w, videoHeight: h } = node;
        if (w && h) {
          const scale = Math.min(1, WIDTH / w);
          canvas.width = Math.round(w * scale);
          canvas.height = Math.round(h * scale);
          context.drawImage(node, 0, 0, canvas.width, canvas.height);
          const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
          const found = jsQR(data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
          if (found?.data) {
            const to = destination(found.data, location.origin);
            if (to) return go(to);
            setProblem("Ce QR code n'est pas une partie Fastoche.");
          }
        }
        timer = window.setTimeout(read, EVERY);
      };
      read();
    })();
    return () => {
      stop = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);

  const typed = (e: FormEvent) => {
    e.preventDefault();
    const to = destination(code, location.origin);
    if (to) location.assign(to);
    else setProblem("Le code a quatre lettres, sans I ni O.");
  };

  return (
    <Sheet ref={ref} id="scan" title="Scanner">
      <p>Le QR code d&apos;une partie sur grand écran.</p>
      <div className="viewfinder">
        <video ref={video} muted playsInline aria-label="Caméra" />
      </div>
      {problem && <p className="why">{problem}</p>}
      <form className="typed" onSubmit={typed}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
          placeholder="Code"
          aria-label="Code de la partie"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="link" disabled={code.length < 4}>
          Rejoindre
        </button>
      </form>
    </Sheet>
  );
}
