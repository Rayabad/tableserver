# Character Pack Spec (Magic Mahjong)

One folder per character. If it follows this sheet, the game plays it with **no code edits**: the rig engine
(`src/lib/rig/rig-player.ts`) reads `pack.json` and loads the pictures. All five current characters
(Arnold, Danny, Mendra, Orlan, Victor) already match it.

## 1. The one rule: same canvas, same alignment
Every picture is **832 x 792 pixels**, transparent background (RGBA), saved as **WebP** (quality about 85).
All pictures line up exactly on top of each other. The face patches are NOT cropped: they are full-size
pictures that are transparent everywhere except the small area that changes (eyes, mouth).

## 2. Files (18 per character)
| File | What it is |
|---|---|
| `base.webp` | Neutral, front-facing, seated, hands down. Everything else is drawn over it. |
| `patch_closed` | Eyes shut (used for blinking). Only the eye area is painted. |
| `patch_wink` | One eye shut. |
| `patch_ah` / `patch_oh` / `patch_ee` | Mouth shapes for talking: wide open / round / smile. |
| `patch_laugh` | Open laughing mouth, eyes crinkled. |
| `patch_sad` | Down-turned mouth and brows. |
| `pose_left` / `pose_right` / `pose_down` | Full frames of the head turned left, right, or looking down at the tiles. |
| `pose_win` | Full frame, celebrating a win. |
| `gesture_speak` `_point` `_cheer` `_reach` `_push` `_tap` | Full frames with the hands/arms doing the action. |

Patches must only cover what changes (the checker warns above 15% of the picture). Poses and gestures are
full frames.

## 3. pack.json
```json
{
 "name": "Arnold",
 "image_w": 832, "image_h": 792, "ext": "webp",
 "patches":  ["closed","wink","ah","oh","ee","laugh","sad"],
 "poses":    ["left","right","down","win"],
 "gestures": ["speak","point","cheer","reach","push","tap"],
 "pivot": [414, 415],
 "head_full_y": 385,
 "head_zero_y": 465
}
```
- **pivot** [x, y]: the neck point the head turns around, in picture pixels.
- **head_full_y**: above this line the head moves fully (about chin level).
- **head_zero_y**: below this line (shoulders and body) nothing moves. About 80 pixels below `head_full_y`.
- Keep `head_full_y` above the pivot's y, and `head_zero_y` just below it.

## 4. Art guidance
- Face centered, head roughly 300 to 360 pixels tall, shoulders cut off by the bottom edge.
- Leave a margin at the left and right (about 40 pixels) so the head can turn without clipping.
- One lighting direction (soft from the front), the same for every file.
- Keep each pack under about 1.5 MB.
- Also provide one **portrait** (about 520 x 640 PNG, transparent) for the table-side card.

## 5. Check before you add it
```
python3 scripts/check-character.py public/characters/<name>
```
It lists any wrong size, missing file, opaque patch or bad pivot. Fix every ERROR; notes are advice.

## 6. Adding the character to the game
Copy the folder to `public/characters/<name>/`. When a picture changes, bump `PACK_V` in `rig-player.ts` so
browsers fetch it again.

**Today the seat assignment is still written in code:** `RIG_PACKS` in `table-3d.tsx` (Arnold north, Danny east,
Mendra west; Victor and Orlan replace Arnold and Danny at the Joker table) and the names in `types.ts`.
Planned next step: a single `characters.json` roster (id, display name, seat, pack folder, voice) so choosing
who sits where, per facility or per table, needs no code at all.

## 7. People and rights
If a character is based on a real person, keep a signed release for that person (name and likeness, including
paid and bundled sales). Record it in `public/characters/<name>/LICENSE.txt`: who made the art, which tool
or artist, and the licence terms. A character without that file should not ship in a sold version.
