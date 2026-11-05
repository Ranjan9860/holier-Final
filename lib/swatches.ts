/** Colour names we can confidently map to a swatch. Anything else is left unmapped, never guessed. */
const SWATCHES: Record<string, string> = {
  black: "#211c1a",
  white: "#ffffff",
  ivory: "#f4eee4",
  cream: "#efe6d6",
  beige: "#d8c4ac",
  nude: "#d9b8a2",
  champagne: "#e6d2b5",
  tan: "#b58f6b",
  brown: "#6b4a36",
  chocolate: "#4a3228",
  grey: "#9a9591",
  gray: "#9a9591",
  navy: "#26324a",
  blue: "#4a6a8f",
  green: "#58745e",
  olive: "#6b6b45",
  red: "#9c3a3a",
  burgundy: "#6e2a35",
  wine: "#6e2a35",
  pink: "#d9a7a7",
  blush: "#e8c9c1",
  rose: "#c98a93",
  purple: "#6c4a78",
  lilac: "#bda6c9",
  ruby: "#9b111e",
  rust: "#a24a2b",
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
