/**
 * Delivery zone configuration for SyloTea.
 *
 * Zones are derived from the customer's district.
 * Charges are in BDT (Bangladeshi Taka).
 */

export type DeliveryZone = "sylhet-city" | "sylhet-division" | "dhaka" | "chittagong" | "standard";

export interface DeliveryZoneConfig {
  zone: DeliveryZone;
  label: string;
  charge: number;
  estimatedDays: string;
}

/** Free delivery threshold (BDT) */
export const FREE_DELIVERY_THRESHOLD = 3000;

export const deliveryZones: Record<DeliveryZone, DeliveryZoneConfig> = {
  "sylhet-city": {
    zone: "sylhet-city",
    label: "Sylhet City",
    charge: 60,
    estimatedDays: "1–2 business days",
  },
  "sylhet-division": {
    zone: "sylhet-division",
    label: "Sylhet Division",
    charge: 100,
    estimatedDays: "2–3 business days",
  },
  dhaka: {
    zone: "dhaka",
    label: "Dhaka",
    charge: 120,
    estimatedDays: "3–5 business days",
  },
  chittagong: {
    zone: "chittagong",
    label: "Chattogram",
    charge: 130,
    estimatedDays: "3–5 business days",
  },
  standard: {
    zone: "standard",
    label: "Rest of Bangladesh",
    charge: 150,
    estimatedDays: "4–6 business days",
  },
};

/**
 * District-to-zone mapping.
 * Unlisted districts fall through to "standard".
 */
const districtZoneMap: Record<string, DeliveryZone> = {
  // Sylhet city
  "Sylhet": "sylhet-city",  // handled by upazila check below
  // Sylhet division
  "Moulvibazar": "sylhet-division",
  "Habiganj": "sylhet-division",
  "Sunamganj": "sylhet-division",
  // Dhaka division
  "Dhaka": "dhaka",
  "Gazipur": "dhaka",
  "Narayanganj": "dhaka",
  "Manikganj": "dhaka",
  "Munshiganj": "dhaka",
  "Narsingdi": "dhaka",
  "Faridpur": "dhaka",
  "Kishoreganj": "dhaka",
  "Tangail": "dhaka",
  // Chattogram division
  "Chattogram": "chittagong",
  "Cox's Bazar": "chittagong",
  "Comilla": "chittagong",
  "Feni": "chittagong",
  "Noakhali": "chittagong",
  "Lakshmipur": "chittagong",
  "Chandpur": "chittagong",
  "Bandarban": "chittagong",
  "Khagrachhari": "chittagong",
  "Rangamati": "chittagong",
};

/**
 * Determine the delivery zone given a district and optional upazila.
 * Sylhet Sadar upazila → sylhet-city; rest of Sylhet district → sylhet-division.
 */
export function getDeliveryZone(district: string, upazila?: string): DeliveryZone {
  if (district === "Sylhet") {
    if (upazila === "Sylhet Sadar") return "sylhet-city";
    return "sylhet-division";
  }
  return districtZoneMap[district] ?? "standard";
}

/**
 * Compute delivery charge. Returns 0 if subtotal meets free-delivery threshold.
 */
export function computeDeliveryCharge(district: string, upazila: string, subtotal: number): number {
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0;
  const zone = getDeliveryZone(district, upazila);
  return deliveryZones[zone].charge;
}

/**
 * Get human-readable delivery estimate string.
 */
export function getDeliveryEstimate(district: string, upazila?: string): string {
  const zone = getDeliveryZone(district, upazila ?? "");
  return deliveryZones[zone].estimatedDays;
}
