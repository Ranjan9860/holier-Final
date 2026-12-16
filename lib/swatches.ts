/** Colour names we can confidently map to a swatch. Anything else is left unmapped, never guessed. */
const SWATCHES: Record<string, string> = {
  black: "#211c1a",
  charcoal: "#3a3837",
  white: "#ffffff",
  ivory: "#f4eee4",
  cream: "#efe6d6",
  sand: "#d6c5ab",
  beige: "#d8c4ac",
  nude: "#d9b8a2",
  champagne: "#e6d2b5",
  khaki: "#b5a67c",
  tan: "#b58f6b",
  taupe: "#8d7f74",
  brown: "#6b4a36",
  chocolate: "#4a3228",
  grey: "#9a9591",
  gray: "#9a9591",
  silver: "#c4c2be",
  navy: "#26324a",
  blue: "#4a6a8f",
  sky: "#8db2ce",
  teal: "#3d7477",
  turquoise: "#4f9b9b",
  green: "#58745e",
  sage: "#8d9e8b",
  mint: "#a8c7b5",
  emerald: "#356850",
  olive: "#6b6b45",
  yellow: "#e2c044",
  lemon: "#e8d56b",
  mustard: "#c49a38",
  gold: "#c9a24b",
  orange: "#c96f3b",
  peach: "#e5b093",
  coral: "#d47362",
  red: "#9c3a3a",
  ruby: "#9b111e",
  maroon: "#6b262f",
  burgundy: "#6e2a35",
  wine: "#6e2a35",
  rust: "#a24a2b",
  pink: "#d9a7a7",
  blush: "#e8c9c1",
  rose: "#c98a93",
  purple: "#6c4a78",
  plum: "#5c3353",
  lilac: "#bda6c9",
  lavender: "#b3a5cb",
};

export const swatchColor = (name: string): string | undefined => SWATCHES[name.trim().toLowerCase()];

/**
 * Colours named in a variant label, in order, max two — "Ruby Red & White" → [ruby, white].
 * Words we can't map are ignored; an empty result means "show the photo or a text chip instead".
 */
export const swatchColors = (label: string): string[] => {
  const found: string[] = [];
  for (const word of label.toLowerCase().split(/[^a-z]+/)) {
    const hex = SWATCHES[word];
    if (hex && !found.includes(hex)) found.push(hex);
  }
  // "Ruby Red": ruby and red are the same colour family — keep the first
  const reds = ["#9b111e", "#9c3a3a"];
  const deduped = found.filter((hex, index) => !(reds.includes(hex) && found.findIndex((h) => reds.includes(h)) !== index));
  return deduped.slice(0, 2);
};

/** CSS background value for a colour label (solid hex or 50/50 two-tone split), or undefined if unmapped. */
export const swatchBackground = (label: string): string | undefined => {
  const named = swatchColors(label);
  if (named.length === 1) return named[0];
  if (named.length === 2) return `linear-gradient(135deg, ${named[0]} 50%, ${named[1]} 50%)`;
  return undefined;
};
