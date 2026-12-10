"use client";

import { type RefObject, useSyncExternalStore } from "react";
import { COPY } from "@/i18n";
import { NIGHT } from "@/game/rules";
import { sea } from "@/lib/sea";
import { changeSettings, useSettings } from "@/lib/settings";
import { Flag } from "./Flag";
import { Sheet } from "./Sheet";

const nothing = () => () => {};

/** The settings few people change, behind a small link on the home screen. */
export function SettingsDialog({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const { lang, tilt, sound } = useSettings();
  const t = COPY[lang].settingsSheet;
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
      name: t.tilt,
      about: t.tiltAbout,
      flip: () => {
        changeSettings({ tilt: !tilt });
        if (tilt) sea.lean(0);
      },
    },
    {
      id: "setSound",
      on: sound,
      name: vibrates ? t.soundAndBuzz : t.sound,
      about: t.soundAbout,
      flip: () => changeSettings({ sound: !sound }),
    },
  ];
  return (
    <Sheet ref={ref} id="settings" title={t.title}>
      <div className="games opts">
        {/* The language a game starts in: the flag still switches it during the game. */}
        <button
          id="setLang"
          className="lang"
          type="button"
          aria-label={`${t.lang}: ${COPY[lang].langName[lang]}`}
          onClick={() => changeSettings({ lang: lang === "fr" ? "en" : "fr" })}
        >
          <b className="big">{t.lang}</b>
          <Flag lang={lang} edge={NIGHT} />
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
