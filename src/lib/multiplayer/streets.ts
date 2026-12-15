/** Famous Manila streets: every open table is named after one (the table code is its slug). */
export const MANILA_STREETS: string[] = [
  "Tandang Sora", "Roxas Boulevard", "Taft Avenue", "Quezon Avenue", "España Boulevard", "Recto Avenue",
  "Escolta", "Ayala Avenue", "EDSA", "Katipunan Avenue", "Aurora Boulevard", "Rizal Avenue",
  "Pedro Gil", "Quirino Avenue", "Bonifacio Drive", "Padre Faura", "Mabini Street", "Kalaw Avenue",
  "Del Pilar Street", "Dewey Boulevard", "Commonwealth Avenue", "Timog Avenue", "Kamuning Road", "Maginhawa Street",
  "Banawe Street", "Araneta Avenue", "Shaw Boulevard", "Ortigas Avenue", "Buendia Avenue", "Makati Avenue",
  "Paseo de Roxas", "Legarda Street", "Lacson Avenue", "Morayta Street", "Dapitan Street", "Nicanor Reyes",
  "Calle Real", "Ongpin Street", "Juan Luna Street", "Divisoria", "Hidalgo Street", "Kalayaan Avenue",
  "Gil Puyat Avenue", "Mindanao Avenue", "Macapagal Boulevard", "Jones Bridge", "Session Road", "Burgos Street",
  "Pasong Tamo", "Nagtahan", "Sampaloc", "Tondo",
];

export const streetCode = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const BY_CODE = new Map(MANILA_STREETS.map((s) => [streetCode(s), s]));

/** The street name for a table code, or null for a plain code. */
export const streetFromCode = (code: string): string | null => BY_CODE.get(code.toUpperCase()) ?? null;

/** A street not already taken by an open table. */
export function pickFreeStreet(takenCodes: string[]): string {
  const taken = new Set(takenCodes.map((c) => c.toUpperCase()));
  const free = MANILA_STREETS.filter((s) => !taken.has(streetCode(s)));
  const pool = free.length ? free : MANILA_STREETS;
  return pool[Math.floor(Math.random() * pool.length)];
}
