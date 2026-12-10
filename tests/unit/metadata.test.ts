import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("index.html", "utf8");

describe("static sharing metadata", () => {
  it("declares a large-image Twitter card before JavaScript runs", () => {
    expect(html).toMatch(
      /<meta\s+name="twitter:card"\s+content="summary_large_image"\s*\/?\s*>/,
    );
  });

  it("declares the approved canonical URL and absolute sharing image", () => {
    expect(html).toContain(
      '<link rel="canonical" href="https://hora-do-cafe-app.vercel.app/" />',
    );
    expect(html).toContain(
      '<meta property="og:url" content="https://hora-do-cafe-app.vercel.app/" />',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://hora-do-cafe-app.vercel.app/og-image.png" />',
    );
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta property="og:image:height" content="630" />');
    expect(html).toMatch(/<meta\s+property="og:image:alt"\s+content=/);
    expect(html).toContain('<meta name="twitter:image"');
    expect(html).toContain('content="https://hora-do-cafe-app.vercel.app/og-image.png"');
    expect(html).toMatch(/<meta\s+name="twitter:image:alt"\s+content=/);
  });
});
