import { useEffect, useState } from "react";
import { HowToPlay } from "@/components/mahjong/how-to-play";
import { Lobby } from "@/components/mahjong/lobby";
import { NetTable } from "@/components/mahjong/net-table";
import { MahjongTable } from "@/components/mahjong/table";
import { isMuted, setMuted, unlockAudio } from "@/lib/mahjong/audio";
import { hydrateName, useMahjong } from "@/lib/mahjong/store";

function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}

type Net = { role: "host" | "guest"; code: string } | null;

export function GameApp() {
  const screen = useMahjong((s) => s.screen);
  const name = useMahjong((s) => s.name);
  const view = useMahjong((s) => s.view);
  const selectedId = useMahjong((s) => s.selectedId);
  const [help, setHelp] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [net, setNet] = useState<Net>(null);

  useEffect(() => {
    hydrateName();
  }, []);

  useEffect(() => {
    if (screen !== "table" || net) return;
    // Turn timers are seconds long; checking ~7x/s is plenty and avoids a
    // per-frame loop. tick() only updates state when it takes an action.
    const id = window.setInterval(() => useMahjong.getState().tick(performance.now()), 150);
    return () => window.clearInterval(id);
  }, [screen, net]);

  const toggleMute = () => {
    const next = !isMuted();
    setMuted(next);
    setMutedState(next);
  };

  if (net) {
    return (
      <>
        <NetTable
          key={`${net.role}-${net.code}`}
          code={net.code}
          role={net.role}
          name={name || "You"}
          muted={muted}
          onToggleMute={toggleMute}
          onLeave={() => setNet(null)}
          onHelp={() => setHelp(true)}
        />
        {help ? <HowToPlay onClose={() => setHelp(false)} /> : null}
      </>
    );
  }

  if (screen === "table" && view) {
    return (
      <>
        <MahjongTable
          view={view}
          selectedId={selectedId}
          onSelect={(id) => useMahjong.getState().selectTile(id)}
          onAction={(a) => useMahjong.getState().dispatch(a)}
          onLeave={() => useMahjong.getState().leave()}
          onHelp={() => setHelp(true)}
          muted={muted}
          onToggleMute={toggleMute}
          xrayHands={useMahjong.getState().match?.players.map((p) => p.hand)}
        />
        {help ? <HowToPlay onClose={() => setHelp(false)} /> : null}
      </>
    );
  }

  return (
    <>
      <Lobby
        name={name}
        onName={(v) => useMahjong.getState().setName(v)}
        onSit={(joker) => useMahjong.getState().sitVsHouse(joker)}
        onOpen={() => {
          unlockAudio();
          setNet({ role: "host", code: makeCode() });
        }}
        onJoin={(code) => {
          unlockAudio();
          setNet({ role: "guest", code });
        }}
        onHelp={() => setHelp(true)}
      />
      {help ? <HowToPlay onClose={() => setHelp(false)} /> : null}
    </>
  );
}
