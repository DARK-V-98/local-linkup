/** Approximate main-town coordinates for each district. Listings store a
 *  district, not an address, so map pins are district-level only. */
export const DISTRICT_COORDS: Record<string, [number, number]> = {
  Colombo: [6.9271, 79.8612], Gampaha: [7.0873, 79.999], Kalutara: [6.5854, 79.9607],
  Kandy: [7.2906, 80.6337], Matale: [7.4675, 80.6234], "Nuwara Eliya": [6.9497, 80.7891],
  Galle: [6.0535, 80.221], Matara: [5.9549, 80.555], Hambantota: [6.1241, 81.1185],
  Jaffna: [9.6615, 80.0255], Kilinochchi: [9.3803, 80.377], Mannar: [8.981, 79.9044],
  Mullaitivu: [9.2671, 80.8142], Vavuniya: [8.7514, 80.4971],
  Batticaloa: [7.731, 81.6747], Ampara: [7.2975, 81.682], Trincomalee: [8.5874, 81.2152],
  Kurunegala: [7.4863, 80.3647], Puttalam: [8.0362, 79.8283],
  Anuradhapura: [8.3114, 80.4037], Polonnaruwa: [7.9403, 81.0188],
  Badulla: [6.9934, 81.055], Monaragala: [6.8728, 81.3507],
  Ratnapura: [6.6828, 80.3992], Kegalle: [7.2513, 80.3464],
};

/** Closest district to a position, or null when it is well outside Sri Lanka. */
export function nearestDistrict(lat: number, lng: number): string | null {
  let best: string | null = null;
  let bestDistance = 1; // about 110 km
  for (const [name, [dLat, dLng]] of Object.entries(DISTRICT_COORDS)) {
    const distance = Math.hypot(lat - dLat, lng - dLng);
    if (distance < bestDistance) { best = name; bestDistance = distance; }
  }
  return best;
}
