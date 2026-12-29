import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

for (const [file, button] of [["confirmation", "Verify my email"], ["recovery", "Reset password"]]) {
  test(file + " has one Supabase action and local brand assets", () => {
    const html = readFileSync(new URL("../supabase/templates/" + file + ".html", import.meta.url), "utf8");
    const links = Array.from(html.matchAll(/href="([^"]+)"/g), match => match[1]);
    assert.deepEqual(links, ["{{ .ConfirmationURL }}", "mailto:support.aascreation.in@gmail.com"]);
    assert.ok(html.includes(button));
    assert.doesNotMatch(html, /localhost|example\.com|<script|\.TokenHash|\.RedirectTo/);
    const images = Array.from(html.matchAll(/src="{{ .SiteURL }}(\/images\/[^"]+)"/g), match => match[1]);
    assert.equal(images.length, 2);
    for (const image of images) assert.ok(existsSync(new URL("../public" + image, import.meta.url)));
  });
}
