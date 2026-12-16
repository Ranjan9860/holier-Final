import assert from "node:assert/strict";
import test from "node:test";

import { swatchBackground, swatchColor, swatchColors } from "./swatches.ts";

test("maps yellow and expanded apparel colours", () => {
  assert.equal(swatchColor("Yellow"), "#e2c044");
  assert.equal(swatchColor(" mustard "), "#c49a38");
  assert.equal(swatchColor("Sage"), "#8d9e8b");
  assert.equal(swatchColor("UnknownShade"), undefined);
});

test("builds single and two-tone backgrounds", () => {
  assert.equal(swatchBackground("Yellow"), "#e2c044");
  assert.equal(
    swatchBackground("Ruby Red & White"),
    "linear-gradient(135deg, #9b111e 50%, #ffffff 50%)",
  );
  assert.equal(swatchBackground("Mocha Mist"), undefined);
});

test("dedupes ruby and red in multi-colour labels", () => {
  assert.deepEqual(swatchColors("Ruby Red & Yellow"), ["#9b111e", "#e2c044"]);
});
