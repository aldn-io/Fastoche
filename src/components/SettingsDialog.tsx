"use client";

import { type RefObject, useSyncExternalStore } from "react";
import { NUIT } from "@/game/rules";
import { sea } from "@/lib/sea";
import { changeSettings, settingsStore } from "@/lib/settings";
import { Flag } from "./Flag";
import { Sheet } from "./Sheet";

const nothing = () => () => {};

/** The settings few people change, behind a small link on the home screen. */
export function SettingsDialog({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const { lang, tilt, sound } = useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.get,
    settingsStore.server,
  );
  // An iPhone cannot vibrate from a page, and a computer has the call but no motor: both only get the sound.
  const vibrates = useSyncExternalStore(
    nothing,
    () => "vibrate" in navigator && matchMedia("(pointer: coarse)").matches,
    () => false,
  );
  const options = [
    {
      id: "setTilt",
      on: tilt,
      name: "Gyroscope",
      about: "Le liquide penche avec le téléphone.",
      flip: () => {
        changeSettings({ tilt: !tilt });
        if (tilt) sea.lean(0);
      },
    },
    {
      id: "setSound",
      on: sound,
      name: vibrates ? "Son et vibrations" : "Son",
      about: "Le tic-tac, la sonnerie et l'explosion.",
      flip: () => changeSettings({ sound: !sound }),
    },
  ];
  return (
    <Sheet ref={ref} id="settings" title="Réglages">
      <div className="games opts">
        {/* The language a game starts in: the flag still switches it during the game. */}
        <button
          id="setLang"
          className="lang"
          type="button"
          aria-label={lang === "fr" ? "Langue : français" : "Langue : anglais"}
          onClick={() => changeSettings({ lang: lang === "fr" ? "en" : "fr" })}
        >
          <b className="big">Langue</b>
          <Flag lang={lang} edge={NUIT} />
        </button>
        {options.map(({ id, on, name, about, flip }) => (
          <button key={id} id={id} type="button" aria-pressed={on} onClick={flip}>
            <b className="big">{name}</b>
            <span>{about}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
