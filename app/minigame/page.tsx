"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { addEcoPoints, getUserEcoPoints, getHp, modifyHp } from "../lib/eco";

const GAME_WIDTH = 360;
const GAME_HEIGHT = 480;
const BASKET_WIDTH = 80;
const BASKET_HEIGHT = 50;
const BASKET_BOTTOM = 10;
const TRASH_SIZE = 38;
const BASKET_SPEED = 14;
const HP_GAIN = 5;
const HP_LOSS = 10;
const TOTAL_TRASH = 25;
const POINTS_PER_CATCH = 2;

const TRASH_EMOJIS = ["🗑️", "🧴", "📦", "🥤", "🍾", "📰", "🧃", "🥫", "🪣", "🛍️"];

type TrashItem = { id: number; x: number; y: number; emoji: string; speed: number };
type GameState = "idle" | "playing" | "result";

export default function MinigamePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [currentPoints, setCurrentPoints] = useState(0);
  const [gameState, setGameState] = useState<GameState>("idle");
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
  const userIdRef = useRef("");
  const userNameRef = useRef("");

  useEffect(() => {
    const raw = localStorage.getItem("carbon_session");
    if (!raw) { router.replace("/login"); return; }
    const parsed = JSON.parse(raw);
    setUserId(parsed.id);
    userIdRef.current = parsed.id;
    setUserName(parsed.name);
    userNameRef.current = parsed.name;
    setCurrentPoints(getUserEcoPoints(parsed.id));
    const hp = getHp(parsed.id);
    setCharHp(hp);
    charHpRef.current = hp;
  }, [router]);

  const endGame = useCallback(() => {
    if (!gameActiveRef.current) return;
    gameActiveRef.current = false;
    cancelAnimationFrame(frameRef.current);
    const pts = caughtRef.current * POINTS_PER_CATCH;
    const newTotal = addEcoPoints(userIdRef.current, userNameRef.current, pts);
    setEarnedPoints(pts);
    setCurrentPoints(newTotal);
    setGameState("result");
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
    setGameState("playing");
  }, []);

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
      const spawnInterval = Math.max(600, 1500 - Math.floor(spawnedRef.current / 5) * 80);
      if (spawnedRef.current < TOTAL_TRASH && timestamp - lastSpawnRef.current > spawnInterval) {
        trashRef.current = [
          ...trashRef.current,
          {
            id: trashIdRef.current++,
            x: Math.random() * (GAME_WIDTH - TRASH_SIZE),
            y: -TRASH_SIZE,
            emoji: TRASH_EMOJIS[Math.floor(Math.random() * TRASH_EMOJIS.length)],
            speed: 2.5 + Math.random() * 1.5 + spawnedRef.current * 0.06,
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
          trashCenter >= basketXRef.current &&
          trashCenter <= basketXRef.current + BASKET_WIDTH &&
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

      // 종료 조건: HP 0 이하 또는 25개 모두 처리 완료
      if (charHpRef.current <= 0) {
        endGame();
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
  }, [gameState, endGame]);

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

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.touches[0].clientX - rect.left) / rect.width) * GAME_WIDTH - BASKET_WIDTH / 2;
    basketXRef.current = Math.max(0, Math.min(GAME_WIDTH - BASKET_WIDTH, relX));
    setBasketX(basketXRef.current);
  }, []);

  const hpPct = Math.max(0, Math.min(100, charHp));
  const hpColor = hpPct > 60 ? "#16a34a" : hpPct > 30 ? "#f59e0b" : "#dc2626";

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #eff6ff 0%, #dbeafe 50%, #e0f2fe 100%)", padding: "24px 16px" }}>
      <div style={{ textAlign: "center", marginBottom: 20, position: "relative" }}>
        <button onClick={() => router.push("/")} style={{ position: "absolute", top: 0, left: 0, padding: "6px 14px", borderRadius: 20, border: "1.5px solid #93c5fd", background: "#fff", color: "#1d4ed8", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>
          ← 홈
        </button>
        <div style={{ fontSize: 48, marginBottom: 4 }}>♻️</div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: "#1e3a8a" }}>쓰레기 받기</h1>
        <p style={{ fontSize: 12, color: "#60a5fa", marginTop: 4, fontWeight: 700 }}>떨어지는 쓰레기를 받아서 환경을 지켜요!</p>
        <div style={{ position: "absolute", top: 0, right: 0, background: "#dbeafe", borderRadius: 20, padding: "4px 12px" }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: "#1d4ed8" }}>⭐ {currentPoints}p</span>
        </div>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto" }}>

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
                ["⭐", `받은 쓰레기 1개당 ${POINTS_PER_CATCH}p 획득`],
                ["📦", `총 ${TOTAL_TRASH}개 후 자동 종료 (HP 0이면 즉시 종료)`],
                ["🕹️", "← → 키 또는 마우스/터치로 조작"],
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
        {gameState === "playing" && (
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
              onTouchMove={handleTouchMove}
            >
              {/* 별 배경 */}
              {[...Array(25)].map((_, i) => (
                <div key={i} style={{ position: "absolute", left: `${(i * 41 + 3) % 100}%`, top: `${(i * 67 + 7) % 85}%`, width: i % 3 === 0 ? 3 : 2, height: i % 3 === 0 ? 3 : 2, background: "#ffffff33", borderRadius: "50%" }} />
              ))}

              {/* 쓰레기 */}
              {trashItems.map(t => (
                <div key={t.id} style={{
                  position: "absolute",
                  left: `${(t.x / GAME_WIDTH) * 100}%`,
                  top: `${(t.y / GAME_HEIGHT) * 100}%`,
                  fontSize: TRASH_SIZE - 4,
                  lineHeight: 1,
                  userSelect: "none",
                  pointerEvents: "none",
                }}>
                  {t.emoji}
                </div>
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
                {caught >= 20 ? "🏆" : caught >= 12 ? "🌟" : "🌱"}
              </div>
              <h2 style={{ fontSize: 22, fontWeight: 900, color: "#1e3a8a", marginBottom: 6 }}>
                {caught >= 20 ? "환경 영웅!" : caught >= 12 ? "잘 했어요!" : "아쉬워요!"}
              </h2>
              <p style={{ fontSize: 13, color: "#60a5fa", fontWeight: 700, marginBottom: 20 }}>
                {charHp <= 0 ? "HP가 모두 소진되었습니다" : `${TOTAL_TRASH}개 쓰레기를 모두 처리했어요!`}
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
                <div style={{ flex: 1, background: "#dcfce7", borderRadius: 18, padding: "16px 12px" }}>
                  <div style={{ fontSize: 11, color: "#4ade80", fontWeight: 700 }}>획득 포인트</div>
                  <div style={{ fontSize: 28, fontWeight: 900, color: "#16a34a", marginTop: 4 }}>+{earnedPoints}</div>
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
                <button onClick={() => router.push("/")} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "2px solid #bfdbfe", background: "#fff", color: "#1d4ed8", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
                  🏠 홈으로
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
