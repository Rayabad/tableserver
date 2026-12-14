import { useEffect, useRef } from "react";
import { RigPlayer, type RigInput } from "@/lib/rig/rig-player";

/** A rigged character (see lib/rig): smooth head turns, blinks, winks, talking and laughing. */
export function RigPortrait({ pack, talking, mood, lookX, lookY, gesture, gestureId, face }: { pack: string; face?: string; talking: boolean; mood?: string; lookX: number; lookY: number; gesture?: string; gestureId?: number }) {
  const host = useRef<HTMLSpanElement>(null);
  const player = useRef<RigPlayer | null>(null);
  useEffect(() => {
    const p = new RigPlayer();
    player.current = p;
    if (host.current) void p.mount(host.current, pack);
    return () => {
      p.destroy();
      player.current = null;
    };
  }, [pack]);
  useEffect(() => {
    if (player.current) player.current.input = { talking, mood: (mood ?? "calm") as RigInput["mood"], lookX, lookY, gesture, gestureId, face };
  }, [talking, mood, lookX, lookY, gesture, gestureId, face]);
  return <span ref={host} className="rig-portrait" />;
}
