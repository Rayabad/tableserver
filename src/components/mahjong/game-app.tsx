import { useEffect, useState } from "react";
import { pickFreeStreet, streetCode } from "@/lib/multiplayer/streets";
import { fetchRooms } from "@/lib/multiplayer/rooms-client";
import { SignInDialog } from "@/components/mahjong/sign-in-dialog";
import { fetchMe, type Me } from "@/lib/account/client";
import { HowToPlay } from "@/components/mahjong/how-to-play";
import { Lobby, cleanCode } from "@/components/mahjong/lobby";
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

type Net = { role: "host" | "guest"; code: string; joker?: boolean } | null;

export function GameApp() {
  const screen = useMahjong((s) => s.screen);
  const name = useMahjong((s) => s.name);
  const view = useMahjong((s) => s.view);
  const selectedId = useMahjong((s) => s.selectedId);
  const [help, setHelp] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [net, setNet] = useState<Net>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [signIn, setSignIn] = useState<null | (() => void | Promise<void>)>(null);

  useEffect(() => {
    void fetchMe().then((account) => {
      setMe(account);
      if (account) useMahjong.getState().setName(account.name);
      // An invite link (…/?join=TANDANG-SORA) takes the friend straight to the table.
      const invited = new URLSearchParams(window.location.search).get("join");
      const code = invited ? cleanCode(invited) : "";
      if (code.length >= 3) {
        window.history.replaceState(null, "", window.location.pathname);
        const go = () => setNet({ role: "guest", code });
        if (account) go();
        else setSignIn(() => go);
      }
    });
  }, []);

  /** Online rooms need an account: run `go` now if signed in, otherwise after the sign-in dialog. */
  const needSignIn = (go: () => void | Promise<void>) => {
    if (me) void go();
    else setSignIn(() => go);
  };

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
          joker={net.joker}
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
        onOpen={(joker) => {
          unlockAudio();
          needSignIn(async () => {
            let taken: string[] = [];
            try {
              taken = (await fetchRooms()).map((r) => r.code);
            } catch {
              /* a street is picked anyway */
            }
            setNet({ role: "host", code: streetCode(pickFreeStreet(taken)), joker: !!joker });
          });
        }}
        onJoin={(code) => {
          unlockAudio();
          needSignIn(() => setNet({ role: "guest", code }));
        }}
        onHelp={() => setHelp(true)}
      />
      {help ? <HowToPlay onClose={() => setHelp(false)} /> : null}
      {signIn ? (
        <SignInDialog
          onCancel={() => setSignIn(null)}
          onDone={(account) => {
            setMe(account);
            useMahjong.getState().setName(account.name);
            const go = signIn;
            setSignIn(null);
            void go();
          }}
        />
      ) : null}
    </>
  );
}
