/**
 * While the deal plays (dice, wall, flowers, joker roll) the house players must not move: the table
 * is still being shown and the mano goes first. The table sets `on` during that time, and `until`
 * gives the first mover a short beat after the table is ready.
 */
export const aiHold = { on: false, until: 0 };

export function aiMayMove(now: number): boolean {
  return !aiHold.on && now >= aiHold.until;
}
