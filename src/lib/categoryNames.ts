/** Spelling fixes for category names that were typed wrongly in the database.
 *  Applied wherever a stored name is read, so filters and listings still match. */
const FIXES: [RegExp, string][] = [
  [/\bSenoir\b/g, "Senior"],
  [/\bWadding\b/g, "Wedding"],
  [/\bAccomodations?\b/g, "Accommodation"],
  [/\bsuppy\b/g, "supply"],
  [/\bitnerary\b/g, "itinerary"],
  [/\bDate Annotation\b/g, "Data Annotation"],
  [/\bGas Deliver\b/g, "Gas Delivery"],
  [/\bEssentials deliver\b/g, "Essentials Delivery"],
  [/\s+/g, " "],
];

export const fixCategoryName = (name: string) =>
  FIXES.reduce((text, [wrong, right]) => text.replace(wrong, right), name).trim();
