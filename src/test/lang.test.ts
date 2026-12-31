import { translate } from "@/lib/lang";
import { TRANSLATIONS } from "@/lib/translations";
import { expect, it } from "vitest";

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();

it("translates, fills in values, and falls back to English", () => {
  expect(translate("Search", "si")).toBe("සොයන්න");
  expect(translate("Page {n} of {total}", "ta", { n: 2, total: 5 })).toBe("பக்கம் 2 / 5");
  expect(translate("Page {n} of {total}", "en", { n: 2, total: 5 })).toBe("Page 2 of 5");
  expect(translate("Not translated", "ta")).toBe("Not translated");
});

it("has both languages, with matching placeholders, for every phrase", () => {
  for (const [english, [si, ta]] of Object.entries(TRANSLATIONS)) {
    expect(si.trim() && ta.trim(), english).toBeTruthy();
    expect(placeholders(si), english).toBe(placeholders(english));
    expect(placeholders(ta), english).toBe(placeholders(english));
  }
});
