import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("index.html", "utf8");

describe("static sharing metadata", () => {
  it("declares a large-image Twitter card before JavaScript runs", () => {
    expect(html).toMatch(
      /<meta\s+name="twitter:card"\s+content="summary_large_image"\s*\/?\s*>/,
    );
  });
});
