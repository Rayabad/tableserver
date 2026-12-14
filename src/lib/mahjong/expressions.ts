/**
 * The expression table: which face and hand gesture a character shows for each game event,
 * and what the speech balloon says (Taglish, with the English meaning in `en` for reference).
 *
 * `face` is one of the painted expression frames of a character pack (see public/characters):
 *   ee = relaxed smile, wink, closed = eyes shut, oh = surprised "O", laugh = big laugh, sad = frown.
 * `gesture` is one of the hand frames: speak, point, cheer, reach, push, tap.
 * `chance` keeps chatty events from talking every single turn (1 = always).
 */
export type Face = "ee" | "wink" | "closed" | "oh" | "laugh" | "sad";
export type GestureName = "speak" | "point" | "cheer" | "reach" | "push" | "tap";

export type Expression = {
  /** What happens at the table. */
  event: string;
  face?: Face;
  gesture?: GestureName;
  mood?: "calm" | "happy" | "sad" | "excited";
  chance: number;
  lines: { text: string; en: string }[];
};

export const EXPRESSIONS = {
  /** Round begins: open palms, wide smile. */
  gameStart: { event: "Game start / waiting for players", face: "ee", gesture: "speak", mood: "happy", chance: 1, lines: [{ text: "Tara na, balasahan na!", en: "Let's go, shuffle up!" }] },
  /** A claim on a discard (pong / kong / chow): finger raised. */
  callTile: { event: "Calling a tile (pong / kong / chow)", gesture: "point", mood: "excited", chance: 0.5, lines: [{ text: "Teka lang! Akin 'yan!", en: "Hold on! That's mine!" }] },
  /** Someone's discard is exactly what the caller needed: big laugh. */
  feedGift: { event: "Opponent feeds a needed tile (sagasa)", face: "laugh", mood: "excited", chance: 0.5, lines: [{ text: "Salamat sa bigay!", en: "Thanks for the gift!" }] },
  /** Winning the hand: both hands up. */
  win: { event: "Winning the hand (Mahjong!)", face: "laugh", gesture: "cheer", mood: "excited", chance: 1, lines: [{ text: "Bayad na kayo!", en: "Pay up!" }] },
  /** Drawing from the wall: the reaching hand. */
  draw: { event: "Drawing a tile from the wall", gesture: "reach", chance: 0.18, lines: [{ text: "Bunot muna...", en: "Drawing first..." }] },
  /** Starting to pick a discard. */
  chooseDiscard: { event: "Selecting a tile to discard", face: "closed", chance: 0.16, lines: [{ text: "Ano kaya itatapon ko?", en: "What should I discard?" }] },
  /** Looking over their own tiles. */
  thinking: { event: "Checking own tiles / thinking", chance: 0.12, lines: [{ text: "Hmm, malapit na 'to...", en: "Hmm, this is close..." }] },
  /** Placing a tile down. */
  discardTap: { event: "Discarding a tile (tapon)", gesture: "tap", chance: 0.12, lines: [{ text: "Oh, ito sa'yo!", en: "Here, take this!" }] },
  /** A tile that has already been thrown once: nobody can use it. */
  safeDiscard: { event: "Bluffing / safe discard taunt", face: "wink", chance: 0.5, lines: [{ text: "Safe 'yan, walang sasagasa!", en: "That's safe, nobody's claiming it!" }] },
  /** Someone else wins or collects. */
  lose: { event: "Opponent wins / paying out", face: "sad", mood: "sad", chance: 1, lines: [{ text: "Aray, talo na naman!", en: "Ouch, lost again!" }] },
  /** A kong or a sudden win nobody saw coming. */
  surprise: { event: "Unexpected kong or sudden mahjong", face: "oh", chance: 1, lines: [{ text: "Hala! Paano nangyari 'yon?!", en: "Whoa! How did that happen?!" }] },
  /** The table is waiting for you. */
  hurryRight: { event: "Waiting on the player to the right", face: "closed", chance: 1, lines: [{ text: "Bilisan mo naman, pare!", en: "Hurry up, buddy!" }] },
  hurryLeft: { event: "Waiting on the player to the left", chance: 1, lines: [{ text: "Ano, tulog ka na ba?", en: "What, are you asleep?" }] },
  /** Three melds out: one tile from going out. */
  almostOut: { event: "Ready hand / one tile away (sabog)", face: "ee", mood: "happy", chance: 1, lines: [{ text: "Isa na lang, lagot kayo!", en: "Just one more, you're done!" }] },
  /** Declaring a bonus flower or season. */
  flower: { event: "Bonus flower / season (bulaklak)", face: "laugh", gesture: "cheer", mood: "excited", chance: 1, lines: [{ text: "Ayos! May bulaklak pa!", en: "Nice! Got a flower too!" }] },
  /** A new round after a loss. */
  rematch: { event: "Good game / rematch prompt", face: "ee", mood: "happy", chance: 1, lines: [{ text: "Isa pa! Babawi ako.", en: "One more! I'll make a comeback." }] },
  /** Passing on a claim. */
  pass: { event: "Passing", face: "closed", chance: 1, lines: [{ text: "Pass muna ako.", en: "I'll pass for now." }] },
} as const satisfies Record<string, Expression>;

export type ExpressionKey = keyof typeof EXPRESSIONS;

// How many times each expression has fired: the balloon alternates Tagalog, English, Tagalog, English...
const used: Partial<Record<ExpressionKey, number>> = {};
/** The balloon text for an expression: Tagalog on one use, English on the next. Returns null when `chance` says stay quiet. */
export function pickLine(key: ExpressionKey, force = false): string | null {
  const ex: Expression = EXPRESSIONS[key];
  if (!force && Math.random() > ex.chance) return null;
  const n = used[key] ?? 0;
  used[key] = n + 1;
  const line = ex.lines[Math.floor(n / 2) % ex.lines.length];
  return n % 2 === 0 ? line.text : line.en;
}
