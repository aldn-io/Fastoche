import { Fragment } from "react";
import { CREAM, type Picture } from "@/game/rules";
import type { Lang } from "@/i18n";
import { named, vars } from "../ui";

/**
 * The flag, the outline, the photo or the faces of a picture question, as large as the room left,
 * in a cream frame as on the phone. An outline takes the text's colours, in and out of the liquid.
 */
export function Visual({
  image,
  images,
  ink = CREAM,
  lang,
}: {
  image?: Picture | null;
  images?: readonly Picture[] | null;
  /** The text's colour in the liquid. */
  ink?: string;
  /** Of the names under the flags. */
  lang: Lang;
}) {
  if (images)
    return (
      <div
        className={`visual faces n${images.length}`}
        style={vars({ "--n": images.length, "--r": images[0].kind === "flag" ? 1.5 : 0.8 })}
      >
        {/* In a row, or two by two when that makes them larger (party.css). */}
        <div className={images[0].kind === "flag" ? `flags${named(images)}` : undefined}>
          {images.map(({ src, ratio, bare, name }) => {
            const img = (
              // eslint-disable-next-line @next/next/no-img-element -- straight from Commons, already its size
              <img
                src={src}
                alt=""
                className={bare ? "bare" : undefined}
                style={ratio && images[0].kind === "flag" ? vars({ "--r": ratio }) : undefined}
              />
            );
            return name ? (
              <figure key={src}>
                {img}
                <figcaption>{name[lang]}</figcaption>
              </figure>
            ) : (
              <Fragment key={src}>{img}</Fragment>
            );
          })}
        </div>
      </div>
    );
  if (!image) return null;
  const { src, kind, ratio = 1, bare } = image;
  return (
    <div className="visual" style={vars({ "--r": ratio })}>
      {kind === "shape" ? (
        <span
          className="outline"
          data-wet={ink}
          data-dry={CREAM}
          style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- an SVG or a Commons thumbnail
        <img src={src} alt="" className={bare ? "bare" : "framed"} />
      )}
    </div>
  );
}
