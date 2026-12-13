import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

export function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <div className="result-scrim" onClick={onClose}>
      <div
        className="result-card how-card"
        role="dialog"
        aria-labelledby="how-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="how-head">
          <h2 id="how-title" className="result-title">
            How to play
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="how-body">
          <p>
            Filipino mahjong is a 16-tile game. You win with <strong>five bahay</strong> (sets) and a pair — 17 tiles
            after the last draw or claim.
          </p>
          <ul>
            <li>
              <strong>Bahay</strong> — a pung (three alike), a chow (run in one suit), or a kang (four alike).
            </li>
            <li>
              <strong>Flowers</strong> — winds, dragons, flowers, and seasons. Expose them and draw a replacement.
              They never live in a bahay.
            </li>
            <li>
              <strong>Chow</strong> only from the player before you. <strong>Pong</strong> and <strong>kang</strong> from
              anyone.
            </li>
            <li>
              <strong>Mahjong</strong> beats every other call. Kang beats pong beats chow.
            </li>
            <li>
              Alternate hands: <strong>siete pares</strong> (seven pairs and one set) and <strong>eskalera</strong>{" "}
              (1-2-3, 4-5-6, 7-8-9 in one suit) pay extra.
            </li>
            <li>
              <strong>Bunot</strong> is a self-drawn win. <strong>Mano</strong> (dealer) pays and receives double. Stay
              mano if you win; otherwise the deal passes right.
            </li>
          </ul>
          <p>
            Tap a tile to select, tap again to discard. When a tile is in the air, Chow / Pong / Kang / Mahjong light
            up if they are legal.
          </p>
        </div>
        <Button onClick={onClose}>Back to the table</Button>
      </div>
    </div>
  );
}
