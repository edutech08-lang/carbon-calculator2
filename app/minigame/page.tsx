"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { addEcoPoints, getUserEcoPoints, getHp, modifyHp, setHp } from "../lib/eco";

/* ============================ 공유 상수 ============================ */
const GAME_WIDTH = 360;
const GAME_HEIGHT = 480;
const BASKET_WIDTH = 80;
const CATCH_MARGIN = 0;             // 0 → 판정 폭이 바구니 크기(BASKET_WIDTH)와 정확히 일치
const BASKET_HEIGHT = 50;
const BASKET_BOTTOM = 10;
const TRASH_SIZE = 38;
const BASKET_SPEED = 14;
const HP_GAIN = 5;
const HP_LOSS = 10;
const TOTAL_TRASH = 25;
const PERFECT_BONUS = 100;          // 25개를 모두 받았을 때만 지급

const TRASH_IMAGES = ["/trash/banana.png", "/trash/bag.png", "/trash/can.png", "/trash/paper.png"];

type GameMode = "menu" | "catch" | "sort";

type GameProps = {
  userId: string;
  userName: string;
  currentPoints: number;
  onPointsChange: (total: number) => void;
  onBackToMenu: () => void;
  goHome: () => void;
  onDeath: () => void;
};

/* ============================ 부모 (게임 선택 허브) ============================ */
export default function MinigamePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [currentPoints, setCurrentPoints] = useState(0);
  const [mode, setMode] = useState<GameMode>("menu");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("carbon_session");
    if (!raw) { router.replace("/login"); return; }
    const parsed = JSON.parse(raw);
    setUserId(parsed.id);
    setUserName(parsed.name);
    setCurrentPoints(getUserEcoPoints(parsed.id));
  }, [router]);

  const goHome = () => router.push("/");
  const backToMenu = () => {
    if (userId) setCurrentPoints(getUserEcoPoints(userId));
    setMode("menu");
  };

  // 캐릭터 HP가 0이 되면: 토스트로 안내 후 잠시 뒤 홈으로 이동
  const handleDeath = useCallback(() => {
    setToast("💀 캐릭터의 HP가 0이 되어 홈으로 이동해요.");
    setTimeout(() => router.push("/"), 1600);
  }, [router]);

  const gameProps: GameProps = {
    userId,
    userName,
    currentPoints,
    onPointsChange: setCurrentPoints,
    onBackToMenu: backToMenu,
    goHome,
    onDeath: handleDeath,
  };

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #eff6ff 0%, #dbeafe 50%, #e0f2fe 100%)", padding: "24px 16px" }}>
      <style>{`
        @keyframes startPop {
          0%   { transform: scale(0.4); opacity: 0; }
          55%  { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes fbPop {
          0%   { transform: scale(0.6); opacity: 0; }
          60%  { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes flyLeft {
          0%   { transform: translate(0,0) scale(1) rotate(0deg); opacity: 1; }
          100% { transform: translate(-165%, 22%) scale(0.25) rotate(-28deg); opacity: 0; }
        }
        @keyframes flyRight {
          0%   { transform: translate(0,0) scale(1) rotate(0deg); opacity: 1; }
          100% { transform: translate(165%, 22%) scale(0.25) rotate(28deg); opacity: 0; }
        }
        @keyframes dropFade {
          0%   { transform: translateY(0) scale(1); opacity: 1; }
          60%  { transform: translateY(8%) scale(1); opacity: 1; }
          100% { transform: translateY(55%) scale(0.6); opacity: 0; }
        }
        @keyframes binPulse {
          0%   { transform: translateY(-50%) scale(1); }
          40%  { transform: translateY(-50%) scale(1.45); }
          100% { transform: translateY(-50%) scale(1); }
        }
        @keyframes toastIn {
          0%   { transform: translate(-50%, -50%) scale(0.85); opacity: 0; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
      `}</style>

      {/* HP 0 → 홈 이동 안내 토스트 (화면 가운데) */}
      {toast && (
        <div style={{
          position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", zIndex: 100,
          background: "rgba(15,23,42,0.92)", color: "#fff", padding: "18px 26px", borderRadius: 18,
          fontSize: 15, fontWeight: 800, boxShadow: "0 12px 32px rgba(0,0,0,0.35)",
          animation: "toastIn 0.3s ease-out", maxWidth: "90%", textAlign: "center",
        }}>
          {toast}
        </div>
      )}

      {/* 헤더 */}
      <div style={{ textAlign: "center", marginBottom: 20, position: "relative" }}>
        <button
          onClick={mode === "menu" ? goHome : backToMenu}
          style={{ position: "absolute", top: 0, left: 0, padding: "6px 14px", borderRadius: 20, border: "1.5px solid #93c5fd", background: "#fff", color: "#1d4ed8", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>
          {mode === "menu" ? "← 홈" : "← 게임 선택"}
        </button>
        <div style={{ fontSize: 48, marginBottom: 4 }}>{mode === "sort" ? "♻️" : mode === "catch" ? "🧺" : "🎮"}</div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: "#1e3a8a" }}>
          {mode === "sort" ? "분리수거" : mode === "catch" ? "쓰레기 받기" : "미니게임"}
        </h1>
        <p style={{ fontSize: 12, color: "#60a5fa", marginTop: 4, fontWeight: 700 }}>
          {mode === "sort" ? "일반 / 재활용으로 척척 분류해요!"
            : mode === "catch" ? "떨어지는 쓰레기를 받아서 환경을 지켜요!"
            : "즐기면서 환경을 지켜요!"}
        </p>
        <div style={{ position: "absolute", top: 0, right: 0, background: "#dbeafe", borderRadius: 20, padding: "4px 12px" }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: "#1d4ed8" }}>⭐ {currentPoints}p</span>
        </div>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        {mode === "menu" && <GameMenu onPick={setMode} />}
        {mode === "catch" && userId && <CatchGame {...gameProps} />}
        {mode === "sort" && userId && <SortGame {...gameProps} />}
      </div>
    </main>
  );
}

/* ============================ 게임 선택 메뉴 ============================ */
function GameMenu({ onPick }: { onPick: (m: GameMode) => void }) {
  const cards: { mode: GameMode; emoji: string; title: string; desc: string; accent: string }[] = [
    { mode: "catch", emoji: "🧺", title: "쓰레기 받기", desc: "하늘에서 떨어지는 쓰레기를 바구니로 받아요!", accent: "#2563eb" },
    { mode: "sort", emoji: "♻️", title: "분리수거", desc: "화살표를 눌러 일반 / 재활용으로 분류해요!", accent: "#2563eb" },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <p style={{ textAlign: "center", fontSize: 13, fontWeight: 800, color: "#1d4ed8", marginBottom: 2 }}>
        플레이할 게임을 골라보세요!
      </p>
      {cards.map((c) => (
        <button
          key={c.mode}
          onClick={() => onPick(c.mode)}
          style={{
            display: "flex", alignItems: "center", gap: 16, textAlign: "left",
            background: "#fff", borderRadius: 24, padding: "22px 20px",
            boxShadow: "0 8px 28px rgba(0,0,0,0.08)", border: `2px solid ${c.accent}33`, cursor: "pointer",
          }}>
          <div style={{ fontSize: 46, lineHeight: 1, flexShrink: 0 }}>{c.emoji}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: "#1e3a8a", marginBottom: 4 }}>{c.title}</div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#60a5fa", lineHeight: 1.5 }}>{c.desc}</div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, color: c.accent }}>▶</div>
        </button>
      ))}
    </div>
  );
}

/* ============================ 게임 1: 쓰레기 받기 ============================ */
type CatchState = "idle" | "starting" | "playing" | "result";
type TrashItem = { id: number; x: number; y: number; img: string; speed: number };

function CatchGame({ userId, userName, currentPoints, onPointsChange, onBackToMenu, goHome, onDeath }: GameProps) {
  const [gameState, setGameState] = useState<CatchState>("idle");
  const [charHp, setCharHp] = useState(100);       // 실제 캐릭터 HP (localStorage 반영)
  const [caught, setCaught] = useState(0);
  const [missed, setMissed] = useState(0);
  const [remaining, setRemaining] = useState(TOTAL_TRASH); // 남은 쓰레기 수
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [basketX, setBasketX] = useState(GAME_WIDTH / 2 - BASKET_WIDTH / 2);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);

  const basketXRef = useRef(GAME_WIDTH / 2 - BASKET_WIDTH / 2);
  const trashRef = useRef<TrashItem[]>([]);
  const charHpRef = useRef(100);
  const caughtRef = useRef(0);
  const missedRef = useRef(0);
  const spawnedRef = useRef(0);       // 지금까지 생성한 쓰레기 수
  const keysRef = useRef({ left: false, right: false });
  const frameRef = useRef<number>(0);
  const lastSpawnRef = useRef(0);
  const trashIdRef = useRef(0);
  const gameActiveRef = useRef(false);
  const userIdRef = useRef(userId);
  const userNameRef = useRef(userName);
  const onDeathRef = useRef(onDeath);

  useEffect(() => { userIdRef.current = userId; userNameRef.current = userName; onDeathRef.current = onDeath; }, [userId, userName, onDeath]);

  useEffect(() => {
    const hp = getHp(userId);
    setCharHp(hp);
    charHpRef.current = hp;
  }, [userId]);

  const endGame = useCallback(() => {
    if (!gameActiveRef.current) return;
    gameActiveRef.current = false;
    cancelAnimationFrame(frameRef.current);
    // 떨어지는 쓰레기 25개를 하나도 놓치지 않고 모두 받았을 때만 100p 지급
    const pts = caughtRef.current >= TOTAL_TRASH ? PERFECT_BONUS : 0;
    const newTotal = addEcoPoints(userIdRef.current, userNameRef.current, pts);
    setEarnedPoints(pts);
    onPointsChange(newTotal);
    setGameState("result");
  }, [onPointsChange]);

  // 캐릭터 HP가 0이 되면 게임을 즉시 종료하고 (토스트 안내 후) 홈 화면으로 이동
  const handleDeath = useCallback(() => {
    if (!gameActiveRef.current) return;
    gameActiveRef.current = false;
    cancelAnimationFrame(frameRef.current);
    onDeathRef.current();
  }, []);

  const startGame = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    const initX = GAME_WIDTH / 2 - BASKET_WIDTH / 2;
    basketXRef.current = initX;
    setBasketX(initX);
    trashRef.current = [];
    setTrashItems([]);
    caughtRef.current = 0;
    setCaught(0);
    missedRef.current = 0;
    setMissed(0);
    spawnedRef.current = 0;
    setRemaining(TOTAL_TRASH);
    setEarnedPoints(0);
    lastSpawnRef.current = 0;
    trashIdRef.current = 0;
    keysRef.current = { left: false, right: false };
    // 게임 시작 시 캐릭터 현재 HP 불러오기
    const hp = getHp(userIdRef.current);
    charHpRef.current = hp;
    setCharHp(hp);
    gameActiveRef.current = true;
    setGameState("starting");   // 0.5초 START! 인트로 후 playing으로 전환
  }, []);

  // START! 인트로 → 0.5초 뒤 실제 플레이 시작
  useEffect(() => {
    if (gameState !== "starting") return;
    const timer = setTimeout(() => setGameState("playing"), 500);
    return () => clearTimeout(timer);
  }, [gameState]);

  useEffect(() => {
    if (gameState !== "playing") return;

    const basketTop = GAME_HEIGHT - BASKET_BOTTOM - BASKET_HEIGHT;

    const loop = (timestamp: number) => {
      if (!gameActiveRef.current) return;

      // 바구니 이동
      if (keysRef.current.left) {
        basketXRef.current = Math.max(0, basketXRef.current - BASKET_SPEED);
        setBasketX(basketXRef.current);
      }
      if (keysRef.current.right) {
        basketXRef.current = Math.min(GAME_WIDTH - BASKET_WIDTH, basketXRef.current + BASKET_SPEED);
        setBasketX(basketXRef.current);
      }

      // 쓰레기 생성 (총 25개까지만)
      const spawnInterval = Math.max(280, 1300 - Math.floor(spawnedRef.current / 4) * 90);
      if (spawnedRef.current < TOTAL_TRASH && timestamp - lastSpawnRef.current > spawnInterval) {
        trashRef.current = [
          ...trashRef.current,
          {
            id: trashIdRef.current++,
            x: Math.random() * (GAME_WIDTH - TRASH_SIZE),
            y: -TRASH_SIZE,
            img: TRASH_IMAGES[Math.floor(Math.random() * TRASH_IMAGES.length)],
            speed: (10.5 + Math.random() * 1.5 + spawnedRef.current * 0.0325) * 1.8,
          },
        ];
        spawnedRef.current += 1;
        setRemaining(TOTAL_TRASH - spawnedRef.current);
        lastSpawnRef.current = timestamp;
      }

      // 쓰레기 이동 + 충돌 판정
      let caughtDelta = 0;
      let missedDelta = 0;
      const next: TrashItem[] = [];

      for (const t of trashRef.current) {
        const ny = t.y + t.speed;
        const trashBottom = ny + TRASH_SIZE;
        const trashCenter = t.x + TRASH_SIZE / 2;

        if (
          trashBottom >= basketTop &&
          trashCenter >= basketXRef.current + CATCH_MARGIN &&
          trashCenter <= basketXRef.current + BASKET_WIDTH - CATCH_MARGIN &&
          ny < GAME_HEIGHT
        ) {
          // 받음 → 캐릭터 HP +5 (실제 반영)
          const newHp = modifyHp(userIdRef.current, HP_GAIN);
          charHpRef.current = newHp;
          setCharHp(newHp);
          caughtDelta++;
        } else if (ny > GAME_HEIGHT) {
          // 놓침 → 캐릭터 HP -10 (실제 반영)
          const newHp = modifyHp(userIdRef.current, -HP_LOSS);
          charHpRef.current = newHp;
          setCharHp(newHp);
          missedDelta++;
        } else {
          next.push({ ...t, y: ny });
        }
      }

      trashRef.current = next;

      if (caughtDelta > 0) { caughtRef.current += caughtDelta; setCaught(caughtRef.current); }
      if (missedDelta > 0) { missedRef.current += missedDelta; setMissed(missedRef.current); }

      setTrashItems([...trashRef.current]);

      // 종료 조건: HP 0 이하 → 게임 종료 후 홈으로 이동 / 25개 모두 처리 완료 → 결과 화면
      if (charHpRef.current <= 0) {
        handleDeath();
        return;
      }
      if (spawnedRef.current >= TOTAL_TRASH && trashRef.current.length === 0) {
        endGame();
        return;
      }

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [gameState, endGame, handleDeath]);

  useEffect(() => {
    if (gameState !== "playing") return;
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); keysRef.current.left = true; }
      if (e.key === "ArrowRight") { e.preventDefault(); keysRef.current.right = true; }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") keysRef.current.left = false;
      if (e.key === "ArrowRight") keysRef.current.right = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [gameState]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * GAME_WIDTH - BASKET_WIDTH / 2;
    basketXRef.current = Math.max(0, Math.min(GAME_WIDTH - BASKET_WIDTH, relX));
    setBasketX(basketXRef.current);
  }, []);

  const hpPct = Math.max(0, Math.min(100, charHp));
  const hpColor = hpPct > 30 ? "#dc2626" : "#b91c1c";

  return (
    <div>
      {/* 시작 화면 */}
      {gameState === "idle" && (
        <div style={{ background: "#fff", borderRadius: 28, padding: "32px 24px", boxShadow: "0 8px 32px rgba(0,0,0,0.08)", border: "2px solid #bfdbfe", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🧺</div>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: "#1e3a8a", marginBottom: 10 }}>쓰레기 받기 게임</h2>
          <p style={{ fontSize: 13, color: "#60a5fa", fontWeight: 700, marginBottom: 24, lineHeight: 1.7 }}>
            하늘에서 {TOTAL_TRASH}개의 쓰레기가 떨어져요!<br />바구니로 받아서 환경을 지켜요!
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24, textAlign: "left" }}>
            {[
              ["♻️", `쓰레기 받기 → 캐릭터 ❤️ +${HP_GAIN} HP 회복`],
              ["💔", `쓰레기 놓치기 → 캐릭터 ❤️ -${HP_LOSS} HP 차감`],
              ["⭐", `${TOTAL_TRASH}개를 모두 받으면 ${PERFECT_BONUS}p 획득! (하나라도 놓치면 0p)`],
              ["📦", `총 ${TOTAL_TRASH}개 후 자동 종료 (HP 0이면 즉시 종료)`],
              ["🕹️", "← → 화살표 키 · 화면의 ◀ ▶ 버튼 · 마우스로 조작"],
            ].map(([icon, text], i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, background: "#eff6ff", borderRadius: 12, padding: "10px 14px" }}>
                <span style={{ fontSize: 18 }}>{icon}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#1d4ed8" }}>{text}</span>
              </div>
            ))}
          </div>
          {/* 현재 캐릭터 HP 표시 */}
          <div style={{ background: "#fef2f2", borderRadius: 14, padding: "12px 16px", marginBottom: 24, textAlign: "left" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#dc2626", marginBottom: 6 }}>현재 캐릭터 HP</div>
            <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden", marginBottom: 4 }}>
              <div style={{ height: "100%", borderRadius: 99, width: `${hpPct}%`, background: `linear-gradient(90deg, ${hpColor}, ${hpColor}bb)`, transition: "width 0.3s" }} />
            </div>
            <div style={{ fontSize: 12, fontWeight: 900, color: hpColor, textAlign: "right" }}>❤️ {charHp} / 100</div>
          </div>
          <button onClick={startGame} style={{ width: "100%", padding: "16px 0", borderRadius: 20, border: "none", background: "linear-gradient(90deg, #2563eb, #1d4ed8)", color: "#fff", fontWeight: 900, fontSize: 16, cursor: "pointer", boxShadow: "0 6px 20px rgba(37,99,235,0.4)" }}>
            🎮 게임 시작!
          </button>
        </div>
      )}

      {/* 게임 화면 */}
      {(gameState === "playing" || gameState === "starting") && (
        <div>
          {/* 캐릭터 HP 바 + 진행 상황 */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 800, marginBottom: 5 }}>
              <span style={{ color: hpColor }}>❤️ 캐릭터 HP {charHp} / 100</span>
              <span style={{ color: "#3b82f6" }}>남은 쓰레기 📦 {remaining}개</span>
            </div>
            <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden", marginBottom: 5 }}>
              <div style={{ height: "100%", borderRadius: 99, width: `${hpPct}%`, background: `linear-gradient(90deg, ${hpColor}, ${hpColor}bb)`, transition: "width 0.15s, background 0.4s" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "#64748b" }}>
              <span>♻️ 받음 {caught}개</span>
              <span>❌ 놓침 {missed}개</span>
            </div>
          </div>

          {/* 게임 영역 */}
          <div
            style={{ width: "100%", maxWidth: GAME_WIDTH, aspectRatio: `${GAME_WIDTH} / ${GAME_HEIGHT}`, background: "linear-gradient(180deg, #0f172a 0%, #1e3a5f 100%)", borderRadius: 20, position: "relative", overflow: "hidden", border: "3px solid #1d4ed8", margin: "0 auto", cursor: "none", touchAction: "none" }}
            onMouseMove={handleMouseMove}
          >
            {/* 별 배경 */}
            {[...Array(25)].map((_, i) => (
              <div key={i} style={{ position: "absolute", left: `${(i * 41 + 3) % 100}%`, top: `${(i * 67 + 7) % 85}%`, width: i % 3 === 0 ? 3 : 2, height: i % 3 === 0 ? 3 : 2, background: "#ffffff33", borderRadius: "50%" }} />
            ))}

            {/* 쓰레기 */}
            {trashItems.map(t => (
              <img key={t.id} src={t.img} alt="쓰레기" style={{
                position: "absolute",
                left: `${(t.x / GAME_WIDTH) * 100}%`,
                top: `${(t.y / GAME_HEIGHT) * 100}%`,
                width: `${(TRASH_SIZE / GAME_WIDTH) * 100}%`,
                height: "auto",
                objectFit: "contain",
                userSelect: "none",
                pointerEvents: "none",
                filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.4))",
              }} />
            ))}

            {/* 바구니 */}
            <div style={{
              position: "absolute",
              bottom: `${(BASKET_BOTTOM / GAME_HEIGHT) * 100}%`,
              left: `${(basketX / GAME_WIDTH) * 100}%`,
              width: `${(BASKET_WIDTH / GAME_WIDTH) * 100}%`,
              fontSize: 44,
              textAlign: "center",
              userSelect: "none",
              pointerEvents: "none",
              filter: "drop-shadow(0 0 10px #60a5fa88)",
            }}>
              🧺
            </div>

            {/* START! 인트로 오버레이 */}
            {gameState === "starting" && (
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(15,23,42,0.45)", zIndex: 10 }}>
                <div style={{
                  fontSize: 56, fontWeight: 900, color: "#fff",
                  letterSpacing: "2px",
                  textShadow: "0 0 20px rgba(96,165,250,0.9), 0 4px 12px rgba(0,0,0,0.5)",
                  animation: "startPop 0.5s ease-out",
                }}>
                  START!
                </div>
              </div>
            )}
          </div>

          {/* 모바일 버튼 */}
          <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
            <button
              onPointerDown={() => { keysRef.current.left = true; }}
              onPointerUp={() => { keysRef.current.left = false; }}
              onPointerLeave={() => { keysRef.current.left = false; }}
              style={{ flex: 1, padding: "18px 0", borderRadius: 16, border: "2px solid #bfdbfe", background: "#fff", fontSize: 24, cursor: "pointer", fontWeight: 900, color: "#1d4ed8", userSelect: "none" }}>
              ◀
            </button>
            <button
              onPointerDown={() => { keysRef.current.right = true; }}
              onPointerUp={() => { keysRef.current.right = false; }}
              onPointerLeave={() => { keysRef.current.right = false; }}
              style={{ flex: 1, padding: "18px 0", borderRadius: 16, border: "2px solid #bfdbfe", background: "#fff", fontSize: 24, cursor: "pointer", fontWeight: 900, color: "#1d4ed8", userSelect: "none" }}>
              ▶
            </button>
          </div>
        </div>
      )}

      {/* 결과 화면 */}
      {gameState === "result" && (
        <div style={{ textAlign: "center" }}>
          <div style={{ background: "#fff", borderRadius: 28, padding: "32px 24px", boxShadow: "0 8px 32px rgba(0,0,0,0.08)", border: "2px solid #bfdbfe" }}>
            <div style={{ fontSize: 56, marginBottom: 12 }}>
              {caught >= TOTAL_TRASH ? "🏆" : caught >= 12 ? "🌟" : "🌱"}
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 900, color: "#1e3a8a", marginBottom: 6 }}>
              {caught >= TOTAL_TRASH ? "퍼펙트! 환경 영웅!" : "아쉬워요!"}
            </h2>
            <p style={{ fontSize: 13, color: "#60a5fa", fontWeight: 700, marginBottom: 20 }}>
              {caught >= TOTAL_TRASH
                ? `${TOTAL_TRASH}개를 모두 받아 ${PERFECT_BONUS}p를 획득했어요!`
                : charHp <= 0
                ? "HP가 모두 소진되었습니다 (포인트 없음)"
                : `${missed}개를 놓쳐서 포인트를 못 받았어요. 모두 받으면 ${PERFECT_BONUS}p!`}
            </p>

            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <div style={{ flex: 1, background: "#eff6ff", borderRadius: 18, padding: "16px 12px" }}>
                <div style={{ fontSize: 11, color: "#60a5fa", fontWeight: 700 }}>받은 쓰레기</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: "#2563eb", marginTop: 4 }}>{caught}</div>
              </div>
              <div style={{ flex: 1, background: "#fef2f2", borderRadius: 18, padding: "16px 12px" }}>
                <div style={{ fontSize: 11, color: "#f87171", fontWeight: 700 }}>놓친 쓰레기</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: "#dc2626", marginTop: 4 }}>{missed}</div>
              </div>
              <div style={{ flex: 1, background: "#dbeafe", borderRadius: 18, padding: "16px 12px" }}>
                <div style={{ fontSize: 11, color: "#60a5fa", fontWeight: 700 }}>획득 포인트</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: "#2563eb", marginTop: 4 }}>+{earnedPoints}</div>
              </div>
            </div>

            {/* 캐릭터 HP 결과 */}
            <div style={{ background: "#fef2f2", borderRadius: 14, padding: "12px 16px", marginBottom: 20, textAlign: "left" }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#dc2626", marginBottom: 6 }}>캐릭터 HP (게임 후)</div>
              <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden", marginBottom: 4 }}>
                <div style={{ height: "100%", borderRadius: 99, width: `${Math.max(0, charHp)}%`, background: `linear-gradient(90deg, ${hpColor}, ${hpColor}bb)` }} />
              </div>
              <div style={{ fontSize: 12, fontWeight: 900, color: hpColor, textAlign: "right" }}>❤️ {charHp} / 100</div>
            </div>

            <div style={{ background: "#eff6ff", borderRadius: 14, padding: "12px 16px", marginBottom: 20 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#1d4ed8" }}>현재 에코포인트: ⭐ {currentPoints}p</span>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={startGame} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "none", background: "linear-gradient(90deg, #2563eb, #1d4ed8)", color: "#fff", fontWeight: 900, fontSize: 14, cursor: "pointer", boxShadow: "0 4px 16px rgba(37,99,235,0.4)" }}>
                🔄 다시 도전
              </button>
              <button onClick={onBackToMenu} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "2px solid #bfdbfe", background: "#fff", color: "#1d4ed8", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
                🎮 게임 선택
              </button>
              <button onClick={goHome} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "2px solid #bfdbfe", background: "#fff", color: "#1d4ed8", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
                🏠 홈으로
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================ 게임 2: 분리수거 ============================ */
type SortState = "idle" | "starting" | "playing" | "result";
type Category = "general" | "recycle";
type SortItem = { img: string; name: string; category: Category; hint: string };
type Feedback = { ok: boolean; item: SortItem; chosen: Category | "timeout" };

const SORT_GAME_MS = 60000;        // 전체 게임 시간 (1분)
const SORT_QUEUE_SIZE = 200;       // 1분 동안 충분할 만큼 미리 만들어 두는 쓰레기 수
const SORT_PERFECT = 50;           // 하나도 안 틀리고 모두 알맞게 분류했을 때 추가 지급
const SORT_HP_GAIN = 1;            // 정답 1개당 HP +1
const SORT_FEEDBACK_MS = 700;      // 정답/오답 표시 시간
const SORT_DECIDE_MS = 5000;       // 쓰레기 1개당 분류 제한 시간 (5초). 넘기면 시간 초과 처리
const SORT_MAX_HEAL = 30;          // 게임 시작 HP 기준 최대 +30까지만 회복 가능

// 맞힌 개수 구간별 기본 지급 포인트
// 0~30개 → 0p / 31~40개 → 30p / 41~50개 → 50p / 51~60개 → 70p / 61개 이상 → 100p
function sortTierPoints(correct: number): number {
  if (correct >= 61) return 100;
  if (correct >= 51) return 70;
  if (correct >= 41) return 50;
  if (correct >= 31) return 30;
  return 0;
}

const SORT_CATALOG: SortItem[] = [
  { img: "/trash/can.png", name: "캔", category: "recycle", hint: "캔류는 깨끗이 비워 재활용해요" },
  { img: "/trash/paper.png", name: "종이", category: "recycle", hint: "종이류는 재활용해요" },
  { img: "/trash/papercup.png", name: "종이컵", category: "recycle", hint: "종이컵은 깨끗이 비워 재활용해요" },
  { img: "/trash/spoon.png", name: "플라스틱 숟가락", category: "recycle", hint: "깨끗한 플라스틱은 재활용해요" },
  { img: "/trash/banana.png", name: "바나나 껍질", category: "general", hint: "음식물(과일 껍질)은 일반/음식물로 버려요" },
  { img: "/trash/bag.png", name: "더러운 비닐봉지", category: "general", hint: "오염된 비닐은 일반쓰레기예요" },
  { img: "/trash/cigarette.png", name: "담배꽁초", category: "general", hint: "담배꽁초는 일반쓰레기예요" },
  { img: "/trash/chopsticks.png", name: "나무젓가락", category: "general", hint: "나무젓가락은 재활용이 안 되는 일반쓰레기예요" },
  { img: "/trash/chopsticks_sauce.png", name: "양념 묻은 나무젓가락", category: "general", hint: "양념(이물질)이 묻으면 일반쓰레기예요" },
  { img: "/trash/spoon_sauce.png", name: "양념 묻은 숟가락", category: "general", hint: "양념(이물질)이 묻으면 일반쓰레기예요" },
  { img: "/trash/chickenbox.png", name: "치킨 상자", category: "general", hint: "기름·양념 묻은 종이상자는 일반쓰레기예요" },
];

const CAT_LABEL: Record<Category, string> = { general: "일반쓰레기", recycle: "재활용" };
const CAT_EMOJI: Record<Category, string> = { general: "🗑️", recycle: "♻️" };

// 게임 시작 시 등장할 쓰레기 순서를 미리 만들어 둔다 (줄 세우기용)
function buildSortQueue(n: number): SortItem[] {
  const queue: SortItem[] = [];
  for (let i = 0; i < n; i++) {
    let item = SORT_CATALOG[Math.floor(Math.random() * SORT_CATALOG.length)];
    // 같은 쓰레기가 연속으로 두 번 나오지 않게 한 번 다시 뽑기
    if (i > 0 && item.name === queue[i - 1].name) {
      item = SORT_CATALOG[Math.floor(Math.random() * SORT_CATALOG.length)];
    }
    queue.push(item);
  }
  return queue;
}

function SortGame({ userId, userName, currentPoints, onPointsChange, onBackToMenu, goHome, onDeath }: GameProps) {
  const [gameState, setGameState] = useState<SortState>("idle");
  const [charHp, setCharHp] = useState(100);
  const [index, setIndex] = useState(0);            // 현재 몇 번째 문제인지 (0-based)
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [missed, setMissed] = useState(0);
  const [current, setCurrent] = useState<SortItem | null>(null);
  const [timerPct, setTimerPct] = useState(100);
  const [timerSec, setTimerSec] = useState(SORT_GAME_MS / 1000);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [queue, setQueue] = useState<SortItem[]>([]);   // 등장 순서 (줄 세우기)
  const [loopKey, setLoopKey] = useState(0);            // rAF 루프 재시작 트리거 (HMR 정지 복구용)

  const queueRef = useRef<SortItem[]>([]);
  const hpRef = useRef(100);
  const startHpRef = useRef(100);       // 게임 시작 시점 HP (회복 상한 +30 계산 기준)
  const indexRef = useRef(0);
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const missedRef = useRef(0);
  const currentRef = useRef<SortItem | null>(null);
  const phaseRef = useRef<"decide" | "feedback">("decide");
  const gameStartRef = useRef(0);       // 게임 시작 시각 (전역 1분 타이머 기준)
  const decideStartRef = useRef(0);     // 현재 쓰레기가 등장한 시각 (5초 분류 제한 기준)
  const feedbackStartRef = useRef(0);
  const pendingChoiceRef = useRef<Category | null>(null);
  const frameRef = useRef<number>(0);
  const genRef = useRef(0);            // rAF 루프 세대 (유령 루프 방지)
  const lastTickRef = useRef(0);       // 마지막 프레임 시각 (워치독 정지 감지용)
  const activeRef = useRef(false);
  const userIdRef = useRef(userId);
  const userNameRef = useRef(userName);
  const onDeathRef = useRef(onDeath);

  useEffect(() => { userIdRef.current = userId; userNameRef.current = userName; onDeathRef.current = onDeath; }, [userId, userName, onDeath]);

  useEffect(() => {
    const hp = getHp(userId);
    setCharHp(hp);
    hpRef.current = hp;
  }, [userId]);

  const endGame = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    cancelAnimationFrame(frameRef.current);
    // 맞힌 개수 구간별 기본 포인트 + 하나도 안 틀리고 모두 알맞게 분류 시 추가 50p
    const tierPts = sortTierPoints(correctRef.current);
    const perfectBonus = (correctRef.current > 0 && wrongRef.current === 0 && missedRef.current === 0) ? SORT_PERFECT : 0;
    const pts = tierPts + perfectBonus;
    const newTotal = addEcoPoints(userIdRef.current, userNameRef.current, pts);
    setEarnedPoints(pts);
    onPointsChange(newTotal);
    setGameState("result");
  }, [onPointsChange]);

  // 캐릭터 HP가 0이 되면 게임을 즉시 종료하고 (토스트 안내 후) 홈 화면으로 이동
  const handleDeath = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    cancelAnimationFrame(frameRef.current);
    onDeathRef.current();
  }, []);

  const startGame = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    indexRef.current = 0;
    setIndex(0);
    correctRef.current = 0;
    setCorrect(0);
    wrongRef.current = 0;
    setWrong(0);
    missedRef.current = 0;
    setMissed(0);
    currentRef.current = null;
    setCurrent(null);
    phaseRef.current = "decide";
    pendingChoiceRef.current = null;
    setFeedback(null);
    setTimerPct(100);
    setTimerSec(SORT_GAME_MS / 1000);
    setEarnedPoints(0);
    gameStartRef.current = 0;               // playing 진입 시 벽시계 시작 시각 기록
    decideStartRef.current = 0;             // 5초 분류 제한 시작 시각 초기화
    const q = buildSortQueue(SORT_QUEUE_SIZE);   // 등장 순서 미리 넉넉히 생성
    queueRef.current = q;
    setQueue(q);
    const hp = getHp(userIdRef.current);
    hpRef.current = hp;
    startHpRef.current = hp;                 // 이번 게임 시작 HP 기록 (최대 +30까지만 회복)
    setCharHp(hp);
    activeRef.current = true;
    setGameState("starting");
  }, []);

  // START! 인트로 → 0.5초 뒤 실제 플레이 시작
  useEffect(() => {
    if (gameState !== "starting") return;
    const timer = setTimeout(() => setGameState("playing"), 500);
    return () => clearTimeout(timer);
  }, [gameState]);

  // 선택 처리 (정답/오답/시간초과)
  const resolve = useCallback((chosen: Category | "timeout", timestamp: number) => {
    const item = currentRef.current;
    if (!item) return;
    let ok = false;
    if (chosen === "timeout") {
      missedRef.current += 1; setMissed(missedRef.current);
      const newHp = modifyHp(userIdRef.current, -HP_LOSS); hpRef.current = newHp; setCharHp(newHp);
    } else if (chosen === item.category) {
      ok = true;
      correctRef.current += 1; setCorrect(correctRef.current);
      // 회복은 시작 HP 기준 +30(그리고 최대 100)까지만 — 상한을 넘지 않게 클램프
      const healCap = Math.min(100, startHpRef.current + SORT_MAX_HEAL);
      const target = Math.min(hpRef.current + SORT_HP_GAIN, healCap);
      const newHp = setHp(userIdRef.current, target); hpRef.current = newHp; setCharHp(newHp);
    } else {
      wrongRef.current += 1; setWrong(wrongRef.current);
      const newHp = modifyHp(userIdRef.current, -HP_LOSS); hpRef.current = newHp; setCharHp(newHp);
    }
    setFeedback({ ok, item, chosen });
    currentRef.current = null;       // 다음 문제를 위해 비움 (feedback이 화면 표시 담당)
    feedbackStartRef.current = timestamp;
    phaseRef.current = "feedback";
  }, []);

  useEffect(() => {
    if (gameState !== "playing") return;

    const myGen = ++genRef.current;   // 이 effect 실행만 유효; 이전 루프는 즉시 종료
    const loop = (timestamp: number) => {
      if (!activeRef.current || genRef.current !== myGen) return;
      lastTickRef.current = timestamp;

      // ※ 시간 카운트다운은 아래 별도 setInterval(벽시계 기준)에서 처리한다.
      //    rAF 루프는 쓰레기 등장/채점 진행만 담당한다.
      if (phaseRef.current === "decide") {
        // 새 쓰레기 등장 (미리 만들어 둔 순서대로 끝없이 꺼냄)
        if (currentRef.current == null) {
          const item = queueRef.current[indexRef.current];
          currentRef.current = item;
          setCurrent(item);
          setFeedback(null);
          decideStartRef.current = timestamp;   // 이 쓰레기의 5초 제한 시작
        }
        const choice = pendingChoiceRef.current;
        if (choice) {
          pendingChoiceRef.current = null;
          resolve(choice, timestamp);
        } else if (timestamp - decideStartRef.current >= SORT_DECIDE_MS) {
          // 5초 동안 분류 안 함 → 시간 초과 처리 (HP -10)
          resolve("timeout", timestamp);
        }
      } else {
        // feedback 표시 중 → 일정 시간 후 다음 쓰레기
        if (timestamp - feedbackStartRef.current >= SORT_FEEDBACK_MS) {
          indexRef.current += 1;
          setIndex(indexRef.current);
          if (hpRef.current <= 0) { handleDeath(); return; }
          phaseRef.current = "decide";   // currentRef는 이미 null → 다음 프레임에 새 쓰레기 등장
        }
      }

      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [gameState, resolve, endGame, handleDeath, loopKey]);

  // 전역 1분 카운트다운 — rAF 루프와 분리된 벽시계(performance.now) 기준 setInterval.
  // 게임이 시작되면(=playing) 곧바로 시간이 줄어들고, rAF 루프 상태와 무관하게 정확히 흐른다.
  useEffect(() => {
    if (gameState !== "playing") return;
    // 시작 시각을 한 번만 기록 (HMR로 effect가 다시 실행돼도 초기화되지 않게 0일 때만 설정)
    if (gameStartRef.current === 0) gameStartRef.current = performance.now();
    const tick = () => {
      const remaining = SORT_GAME_MS - (performance.now() - gameStartRef.current);
      setTimerPct(Math.max(0, Math.min(100, (remaining / SORT_GAME_MS) * 100)));
      setTimerSec(Math.max(0, remaining / 1000));
      if (remaining <= 0) endGame();
    };
    tick();                              // 진입 즉시 1회 갱신
    const id = setInterval(tick, 100);   // 0.1초마다 부드럽게 갱신
    return () => clearInterval(id);
  }, [gameState, endGame]);

  // 워치독: 개발 중 Fast Refresh 등으로 rAF 루프가 멈추면 시간 손해 없이 자동 재시작
  useEffect(() => {
    if (gameState !== "playing") return;
    const id = setInterval(() => {
      if (!activeRef.current || !lastTickRef.current) return;
      const now = performance.now();
      const gap = now - lastTickRef.current;
      if (gap > 400) {
        // 카운트다운은 벽시계 기준이라 그대로 두고(실제 흐른 시간 반영),
        // rAF 채점 피드백·5초 분류 타이밍만 멈춰 있던 만큼 밀어 복구한다.
        feedbackStartRef.current += gap;
        decideStartRef.current += gap;
        lastTickRef.current = now;
        setLoopKey((k) => k + 1);   // 루프 effect 재실행 → 새 rAF 시작
      }
    }, 200);
    return () => clearInterval(id);
  }, [gameState]);

  // 키보드: ← 일반 / → 재활용
  useEffect(() => {
    if (gameState !== "playing") return;
    const down = (e: KeyboardEvent) => {
      if (phaseRef.current !== "decide") return;
      if (e.key === "ArrowLeft") { e.preventDefault(); pendingChoiceRef.current = "general"; }
      if (e.key === "ArrowRight") { e.preventDefault(); pendingChoiceRef.current = "recycle"; }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [gameState]);

  const choose = (cat: Category) => {
    if (phaseRef.current === "decide") pendingChoiceRef.current = cat;
  };

  const hpPct = Math.max(0, Math.min(100, charHp));
  const hpColor = hpPct > 30 ? "#dc2626" : "#b91c1c";
  const shown = feedback ? feedback.item : current;

  return (
    <div>
      {/* 시작 화면 */}
      {gameState === "idle" && (
        <div style={{ background: "#fff", borderRadius: 28, padding: "32px 24px", boxShadow: "0 8px 32px rgba(0,0,0,0.08)", border: "2px solid #bfdbfe", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>♻️</div>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: "#1e40af", marginBottom: 10 }}>분리수거 게임</h2>
          <p style={{ fontSize: 13, color: "#3b82f6", fontWeight: 700, marginBottom: 24, lineHeight: 1.7 }}>
            1분 동안 쓰레기가 계속 나와요!<br />화살표를 눌러 일반 / 재활용으로 분류해요!
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24, textAlign: "left" }}>
            {[
              ["◀", "왼쪽 화살표 → 🗑️ 일반쓰레기로 분류"],
              ["▶", "오른쪽 화살표 → ♻️ 재활용으로 분류"],
              ["✅", `정답 → 캐릭터 ❤️ +${SORT_HP_GAIN} HP 회복 (이번 게임 최대 +${SORT_MAX_HEAL}까지)`],
              ["❌", `오답 → 캐릭터 ❤️ -${HP_LOSS} HP 차감`],
              ["⏳", `${SORT_DECIDE_MS / 1000}초 안에 분류 안 하면 시간 초과 → ❤️ -${HP_LOSS} HP`],
              ["⭐", "맞힌 개수만큼 포인트를 받아요! (아래 표 참고)"],
              ["🏆", `하나도 안 틀리고 모두 알맞게 분류하면 +${SORT_PERFECT}p 추가!`],
              ["⏱️", "제한 시간 1분! 시간이 끝나거나 HP 0이면 종료"],
            ].map(([icon, text], i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, background: "#eff6ff", borderRadius: 12, padding: "10px 14px" }}>
                <span style={{ fontSize: 18 }}>{icon}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#1d4ed8" }}>{text}</span>
              </div>
            ))}
          </div>

          {/* 맞힌 개수 구간별 지급 포인트 표 */}
          <div style={{ marginBottom: 24, borderRadius: 14, overflow: "hidden", border: "2px solid #bfdbfe" }}>
            <div style={{ display: "flex", background: "#2563eb" }}>
              <div style={{ flex: 1, padding: "10px 8px", fontSize: 13, fontWeight: 900, color: "#fff", textAlign: "center" }}>맞힌 개수</div>
              <div style={{ flex: 1, padding: "10px 8px", fontSize: 13, fontWeight: 900, color: "#fff", textAlign: "center", borderLeft: "1px solid #ffffff55" }}>지급 포인트</div>
            </div>
            {[
              ["31 ~ 40개", "30p"],
              ["41 ~ 50개", "50p"],
              ["51 ~ 60개", "70p"],
              ["61개 이상", "100p"],
            ].map(([range, point], i) => (
              <div key={i} style={{ display: "flex", background: i % 2 === 0 ? "#eff6ff" : "#fff" }}>
                <div style={{ flex: 1, padding: "10px 8px", fontSize: 13, fontWeight: 700, color: "#1d4ed8", textAlign: "center" }}>{range}</div>
                <div style={{ flex: 1, padding: "10px 8px", fontSize: 13, fontWeight: 900, color: "#2563eb", textAlign: "center", borderLeft: "1px solid #bfdbfe" }}>{point}</div>
              </div>
            ))}
          </div>
          <div style={{ background: "#fef2f2", borderRadius: 14, padding: "12px 16px", marginBottom: 24, textAlign: "left" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#dc2626", marginBottom: 6 }}>현재 캐릭터 HP</div>
            <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden", marginBottom: 4 }}>
              <div style={{ height: "100%", borderRadius: 99, width: `${hpPct}%`, background: `linear-gradient(90deg, ${hpColor}, ${hpColor}bb)`, transition: "width 0.3s" }} />
            </div>
            <div style={{ fontSize: 12, fontWeight: 900, color: hpColor, textAlign: "right" }}>❤️ {charHp} / 100</div>
          </div>
          <button onClick={startGame} style={{ width: "100%", padding: "16px 0", borderRadius: 20, border: "none", background: "linear-gradient(90deg, #3b82f6, #2563eb)", color: "#fff", fontWeight: 900, fontSize: 16, cursor: "pointer", boxShadow: "0 6px 20px rgba(34,197,94,0.4)" }}>
            🎮 게임 시작!
          </button>
        </div>
      )}

      {/* 게임 화면 */}
      {(gameState === "playing" || gameState === "starting") && (
        <div>
          {/* HP 바 + 진행 상황 */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 800, marginBottom: 5 }}>
              <span style={{ color: hpColor }}>❤️ 캐릭터 HP {charHp} / 100</span>
              <span style={{ color: "#2563eb" }}>📦 {index}개 분류</span>
            </div>
            <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden", marginBottom: 5 }}>
              <div style={{ height: "100%", borderRadius: 99, width: `${hpPct}%`, background: `linear-gradient(90deg, ${hpColor}, ${hpColor}bb)`, transition: "width 0.2s, background 0.4s" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "#64748b" }}>
              <span>✅ 정답 {correct}개</span>
              <span>❌ 오답·놓침 {wrong + missed}개</span>
            </div>
          </div>

          {/* 남은 게임 시간 바 (1분 카운트다운, 채점 중에도 계속 흐른다) */}
          {(() => {
            const barColor = timerPct > 40 ? "linear-gradient(90deg,#60a5fa,#3b82f6)"
              : timerPct > 20 ? "linear-gradient(90deg,#fbbf24,#f59e0b)"
              : "linear-gradient(90deg,#f87171,#ef4444)";
            return (
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 800, marginBottom: 4 }}>
                  <span style={{ color: "#1d4ed8" }}>⏱️ 남은 시간</span>
                  <span style={{ color: timerPct > 40 ? "#2563eb" : timerPct > 20 ? "#d97706" : "#dc2626" }}>
                    {Math.ceil(timerSec)}초
                  </span>
                </div>
                <div style={{ background: "#dbeafe", borderRadius: 99, height: 12, overflow: "hidden", border: "1px solid #bfdbfe" }}>
                  <div style={{ height: "100%", borderRadius: 99, width: `${timerPct}%`, background: barColor, transition: "width 0.15s linear, background 0.3s" }} />
                </div>
              </div>
            );
          })()}

          {/* 분류 보드 */}
          <div style={{ width: "100%", maxWidth: GAME_WIDTH, aspectRatio: `${GAME_WIDTH} / ${GAME_HEIGHT}`, background: "linear-gradient(180deg, #1e3a8a 0%, #1e40af 100%)", borderRadius: 20, position: "relative", overflow: "hidden", border: "3px solid #2563eb", margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 20 }}>
            {/* 양옆 분류함 (쓰레기가 도착하면 통통 튐) */}
            <div
              key={`binL-${index}-${feedback ? "f" : "q"}`}
              style={{ position: "absolute", top: "50%", left: 12, transform: "translateY(-50%)", textAlign: "center", opacity: 0.95, animation: feedback?.chosen === "general" ? "binPulse 0.5s ease-out" : undefined }}>
              <div style={{ fontSize: 34 }}>{CAT_EMOJI.general}</div>
              <div style={{ fontSize: 11, fontWeight: 900, color: "#fff" }}>◀ 일반</div>
            </div>
            <div
              key={`binR-${index}-${feedback ? "f" : "q"}`}
              style={{ position: "absolute", top: "50%", right: 12, transform: "translateY(-50%)", textAlign: "center", opacity: 0.95, animation: feedback?.chosen === "recycle" ? "binPulse 0.5s ease-out" : undefined }}>
              <div style={{ fontSize: 34 }}>{CAT_EMOJI.recycle}</div>
              <div style={{ fontSize: 11, fontWeight: 900, color: "#fff" }}>재활용 ▶</div>
            </div>

            {/* 가운데: 분류 중인 쓰레기 + 뒤에 줄 선 다음 6개 + 판정 텍스트 */}
            <div style={{ position: "relative", width: "100%", minHeight: 250, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              {/* 뒤에 줄 서 있는 다음 쓰레기 6개 (멀어질수록 작고 흐리게) */}
              {queue.slice(index + 1, index + 7).map((it, j) => {
                const scale = 0.5 - j * 0.05;       // 0.50 → 0.25
                const opacity = 0.55 - j * 0.07;    // 0.55 → 0.20
                const top = 30 - j * 5;             // % (위로 갈수록 멀리)
                return (
                  <img
                    key={`q-${index}-${j}`}
                    src={it.img}
                    alt={it.name}
                    style={{
                      position: "absolute",
                      top: `${top}%`,
                      left: "50%",
                      transform: `translateX(-50%) scale(${scale})`,
                      width: 96, height: 96, objectFit: "contain",
                      opacity,
                      filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.4))",
                      zIndex: 0,
                      pointerEvents: "none",
                      transition: "top 0.25s, opacity 0.25s, transform 0.25s",
                    }}
                  />
                );
              })}

              {/* 분류 중인 쓰레기 (앞, 선택 시 쓰레기통으로 날아감) */}
              {shown && (
                <div
                  key={`${index}-${feedback ? "fb" : "q"}`}
                  style={{
                    position: "relative",
                    zIndex: 2,
                    textAlign: "center",
                    animation: feedback
                      ? feedback.chosen === "general"
                        ? "flyLeft 0.55s ease-in forwards"
                        : feedback.chosen === "recycle"
                        ? "flyRight 0.55s ease-in forwards"
                        : "dropFade 0.55s ease-in forwards"
                      : "startPop 0.25s ease-out",
                  }}>
                  <img src={shown.img} alt={shown.name} style={{ width: 96, height: 96, objectFit: "contain", filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.6))" }} />
                  {!feedback && <div style={{ marginTop: 10, fontSize: 17, fontWeight: 900, color: "#fff" }}>{shown.name}</div>}
                  {!feedback && <div style={{ fontSize: 12, fontWeight: 700, color: "#bfdbfe", marginTop: 8 }}>어디에 버릴까요?</div>}
                </div>
              )}

              {/* 판정 텍스트 (쓰레기가 날아가는 동안 가운데 표시) */}
              {feedback && (
                <div style={{ position: "absolute", inset: 0, zIndex: 3, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", animation: "fbPop 0.25s ease-out", pointerEvents: "none" }}>
                  <div style={{ fontSize: 24, fontWeight: 900, color: feedback.ok ? "#93c5fd" : "#fca5a5" }}>
                    {feedback.ok ? "✅ 정답!" : feedback.chosen === "timeout" ? "⏱️ 시간 초과!" : "❌ 오답!"}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#dbeafe", marginTop: 6 }}>
                    정답: {CAT_EMOJI[feedback.item.category]} {CAT_LABEL[feedback.item.category]}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#bfdbfe", marginTop: 2, padding: "0 16px" }}>{feedback.item.hint}</div>
                </div>
              )}
            </div>

            {/* START! 인트로 오버레이 */}
            {gameState === "starting" && (
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(6,78,59,0.5)", zIndex: 10 }}>
                <div style={{ fontSize: 56, fontWeight: 900, color: "#fff", letterSpacing: "2px", textShadow: "0 0 20px rgba(74,222,128,0.9), 0 4px 12px rgba(0,0,0,0.5)", animation: "startPop 0.5s ease-out" }}>
                  START!
                </div>
              </div>
            )}
          </div>

          {/* 분류 버튼 */}
          <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
            <button
              onClick={() => choose("general")}
              style={{ flex: 1, padding: "18px 0", borderRadius: 16, border: "2px solid #cbd5e1", background: "#fff", fontSize: 15, cursor: "pointer", fontWeight: 900, color: "#475569", userSelect: "none" }}>
              ◀ 🗑️ 일반쓰레기
            </button>
            <button
              onClick={() => choose("recycle")}
              style={{ flex: 1, padding: "18px 0", borderRadius: 16, border: "2px solid #93c5fd", background: "#fff", fontSize: 15, cursor: "pointer", fontWeight: 900, color: "#2563eb", userSelect: "none" }}>
              ♻️ 재활용 ▶
            </button>
          </div>
        </div>
      )}

      {/* 결과 화면 */}
      {gameState === "result" && (
        <div style={{ textAlign: "center" }}>
          <div style={{ background: "#fff", borderRadius: 28, padding: "32px 24px", boxShadow: "0 8px 32px rgba(0,0,0,0.08)", border: "2px solid #bfdbfe" }}>
            <div style={{ fontSize: 56, marginBottom: 12 }}>
              {(correct > 0 && wrong + missed === 0) ? "🏆" : earnedPoints > 0 ? "🌟" : "🌱"}
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 900, color: "#1e40af", marginBottom: 6 }}>
              {(correct > 0 && wrong + missed === 0) ? "퍼펙트! 분리수거 박사!" : earnedPoints > 0 ? "잘했어요!" : "아쉬워요!"}
            </h2>
            <p style={{ fontSize: 13, color: "#3b82f6", fontWeight: 700, marginBottom: 20 }}>
              {(correct > 0 && wrong + missed === 0)
                ? `1분 동안 ${correct}개를 모두 맞혀 보너스 포함 ${earnedPoints}p를 획득했어요!`
                : earnedPoints > 0
                ? `${correct}개를 맞혀 ${earnedPoints}p를 획득했어요!`
                : charHp <= 0
                ? "HP가 모두 소진되었습니다 (포인트 없음)"
                : correct === 0
                ? "분류한 정답이 없어요. 한 개라도 맞혀보세요!"
                : "31개 이상 맞히면 포인트를 받을 수 있어요!"}
            </p>

            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <div style={{ flex: 1, background: "#eff6ff", borderRadius: 18, padding: "16px 12px" }}>
                <div style={{ fontSize: 11, color: "#60a5fa", fontWeight: 700 }}>맞힌 개수</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: "#2563eb", marginTop: 4 }}>{correct}</div>
              </div>
              <div style={{ flex: 1, background: "#fef2f2", borderRadius: 18, padding: "16px 12px" }}>
                <div style={{ fontSize: 11, color: "#f87171", fontWeight: 700 }}>틀린 개수</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: "#dc2626", marginTop: 4 }}>{wrong + missed}</div>
              </div>
              <div style={{ flex: 1, background: "#dbeafe", borderRadius: 18, padding: "16px 12px" }}>
                <div style={{ fontSize: 11, color: "#60a5fa", fontWeight: 700 }}>획득 포인트</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: "#2563eb", marginTop: 4 }}>+{earnedPoints}</div>
              </div>
            </div>

            <div style={{ background: "#fef2f2", borderRadius: 14, padding: "12px 16px", marginBottom: 20, textAlign: "left" }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#dc2626", marginBottom: 6 }}>캐릭터 HP (게임 후)</div>
              <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden", marginBottom: 4 }}>
                <div style={{ height: "100%", borderRadius: 99, width: `${Math.max(0, charHp)}%`, background: `linear-gradient(90deg, ${hpColor}, ${hpColor}bb)` }} />
              </div>
              <div style={{ fontSize: 12, fontWeight: 900, color: hpColor, textAlign: "right" }}>❤️ {charHp} / 100</div>
            </div>

            <div style={{ background: "#eff6ff", borderRadius: 14, padding: "12px 16px", marginBottom: 20 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "#1d4ed8" }}>현재 에코포인트: ⭐ {currentPoints}p</span>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={startGame} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "none", background: "linear-gradient(90deg, #3b82f6, #2563eb)", color: "#fff", fontWeight: 900, fontSize: 14, cursor: "pointer", boxShadow: "0 4px 16px rgba(34,197,94,0.4)" }}>
                🔄 다시 도전
              </button>
              <button onClick={onBackToMenu} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "2px solid #bfdbfe", background: "#fff", color: "#2563eb", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
                🎮 게임 선택
              </button>
              <button onClick={goHome} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "2px solid #bfdbfe", background: "#fff", color: "#2563eb", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
                🏠 홈으로
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
