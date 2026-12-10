import { CREME, type Picture } from "@/game/rules";

/**
 * The flag, the outline, the photo or the faces of a picture question, as large as the room left,
 * in a cream frame as on the phone. An outline takes the text's colours, in and out of the liquid.
 */
export function Visual({
  image,
  images,
  ink = CREME,
}: {
  image?: Picture | null;
  images?: readonly Picture[] | null;
  /** The text's colour in the liquid. */
  ink?: string;
}) {
  if (images)
    return (
      <div
        className={`visual faces n${images.length}`}
        style={{ "--n": images.length, "--r": images[0].kind === "flag" ? 1.5 : 0.8 } as React.CSSProperties}
      >
        {/* In a row, or two by two when that makes them larger (party.css). */}
        <div className={images[0].kind === "flag" ? "flags" : undefined}>
          {images.map(({ src, ratio, bare }) => (
            // eslint-disable-next-line @next/next/no-img-element -- straight from Commons, already its size
            <img
              key={src}
              src={src}
              alt=""
              className={bare ? "bare" : undefined}
              style={ratio && images[0].kind === "flag" ? ({ "--r": ratio } as React.CSSProperties) : undefined}
            />
          ))}
        </div>
      </div>
    );
  if (!image) return null;
  const { src, kind, ratio = 1, bare } = image;
  return (
    <div className="visual" style={{ "--r": ratio } as React.CSSProperties}>
      {kind === "shape" ? (
        <span
          className="outline"
          data-wet={ink}
          data-dry={CREME}
          style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- an SVG or a Commons thumbnail
        <img src={src} alt="" className={bare ? "bare" : "framed"} />
      )}
    </div>
  );
}
