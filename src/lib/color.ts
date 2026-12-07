/** Red, green and blue as amounts of light, 0 to 1: blended this way, two colours do not turn muddy. */
export type Light = [number, number, number];

export const toLight = (hex: string) =>
  [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as Light;

export const toCss = (light: Light) =>
  `rgb(${light.map((c) => Math.round(c ** (1 / 2.2) * 255)).join(",")})`;

/** `from`, moved towards `to` by `amount` (0 to 1). */
export const blend = (from: Light, to: Light, amount: number) =>
  from.map((c, i) => c + (to[i] - c) * amount) as Light;
