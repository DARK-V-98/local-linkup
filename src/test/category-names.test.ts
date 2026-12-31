import { fixCategoryName } from "@/lib/categoryNames";
import { expect, it } from "vitest";

it("corrects misspelled stored category names", () => {
  expect(fixCategoryName("Senoir Citizen Medical Escort & Companion Services")).toBe("Senior Citizen Medical Escort & Companion Services");
  expect(fixCategoryName("Hotels & Accomodations Service")).toBe("Hotels & Accommodation Service");
  expect(fixCategoryName("Quick Grocery & Daily Essentials deliver")).toBe("Quick Grocery & Daily Essentials Delivery");
  expect(fixCategoryName("Pet Grooming &  Mobile Veterinary services")).toBe("Pet Grooming & Mobile Veterinary services");
});

it("leaves correct names alone", () => {
  for (const name of ["Delivery", "Wedding Decor & Floral", "Gas Delivery & Repair", "Technology"]) expect(fixCategoryName(name)).toBe(name);
});
