"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getUserEcoPoints, getHp, resetUserData, settleDailyRewards, msUntilMidnight, DAILY_REWARD_TARGET_KG, DAILY_REWARD_POINTS } from "./lib/eco";

type UserSession = { id: string; name: string };

const MENU = [
  { id: "calculator", label: "계산기",   icon: "🧮", desc: "탄소 배출량 계산",  color: "#16a34a", bg: "#dcfce7", href: "/calculator" },
  { id: "minigame",   label: "미니게임", icon: "🎮", desc: "에코포인트 획득",    color: "#2563eb", bg: "#dbeafe", href: "/minigame" },
  { id: "shop",       label: "상점",     icon: "🏪", desc: "캐릭터 꾸미기",     color: "#d97706", bg: "#fef3c7", href: "/shop" },
  { id: "ranking",    label: "랭킹",     icon: "🏆", desc: "전체 순위 확인",    color: "#dc2626", bg: "#fee2e2", href: "/ranking" },
  { id: "friends",    label: "친구",     icon: "👥", desc: "친구 목록",         color: "#7c3aed", bg: "#ede9fe", href: "/friends" },
];

export default function HomePage() {
  const router = useRouter();
  const [session, setSession] = useState<UserSession | null>(null);
  const [points, setPoints] = useState(0);
  const [hp, setHpState] = useState(100);
  const [dailyReward, setDailyReward] = useState<{ days: number; pts: number } | null>(null);

  const refresh = useCallback((id: string) => {
    setPoints(getUserEcoPoints(id));
    setHpState(getHp(id));
  }, []);

  // 자정 일일 정산: 지난 날 배출량 15kg 미만이면 50p 지급
  const runSettlement = useCallback((s: UserSession) => {
    const granted = settleDailyRewards(s.id, s.name);
    refresh(s.id);
    if (granted.length > 0) {
      setDailyReward({ days: granted.length, pts: granted.reduce((sum, g) => sum + g.pts, 0) });
    }
  }, [refresh]);

  useEffect(() => {
    const raw = localStorage.getItem("carbon_session");
    if (!raw) { router.replace("/login"); return; }
    const s: UserSession = JSON.parse(raw);
    setSession(s);
    runSettlement(s); // 접속 시 지난 날 소급 정산
  }, [router, runSettlement]);

  // 앱을 켜둔 채 자정을 넘기면 그 시점에 정산 실행
  useEffect(() => {
    if (!session) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        runSettlement(session);
        schedule(); // 다음 자정 예약
      }, msUntilMidnight() + 1000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [session, runSettlement]);

  useEffect(() => {
    if (!session) return;
    const onFocus = () => refresh(session.id);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [session, refresh]);

  const handleReset = () => {
    if (!session) return;
    resetUserData(session.id, session.name);
    refresh(session.id);
  };

  if (!session) return null;

  const charImage = hp > 75 ? "/earth-character.png"
    : hp > 50 ? "/earth-cry.png"
    : hp > 25 ? "/earth-sad.png"
    : "/earth-dead.png";

  const stateLabel = hp > 75 ? { text: "건강한 지구", color: "#16a34a", bg: "#dcfce7", border: "#86efac" }
    : hp > 50 ? { text: "우는 지구", color: "#2563eb", bg: "#dbeafe", border: "#93c5fd" }
    : hp > 25 ? { text: "아픈 지구", color: "#d97706", bg: "#fef3c7", border: "#fcd34d" }
    : { text: "위험한 지구", color: "#dc2626", bg: "#fee2e2", border: "#fca5a5" };

  const charAnim = hp > 75 ? "sway 1.2s ease-in-out infinite"
    : hp > 50 ? "sway 1.5s ease-in-out infinite"
    : hp > 25 ? "sway 2.0s ease-in-out infinite"
    : "sway 6s ease-in-out infinite";

  const hpColor = hp > 60
    ? "linear-gradient(90deg,#4ade80,#16a34a)"
    : hp > 30
    ? "linear-gradient(90deg,#fbbf24,#f97316)"
    : "linear-gradient(90deg,#f87171,#dc2626)";
  const hpTextColor = hp > 60 ? "#dc2626" : hp > 30 ? "#d97706" : "#dc2626";

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #f0fdf4 0%, #dcfce7 60%, #ecfdf5 100%)" }}>
      <style>{`
        @keyframes sway {
          0%   { transform: rotate(-7deg); }
          50%  { transform: rotate(7deg); }
          100% { transform: rotate(-7deg); }
        }
      `}</style>
      {/* 헤더 */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1.5px solid #d1fae5", background: "rgba(255,255,255,0.75)", backdropFilter: "blur(10px)", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 22 }}>🌍</span>
          <span style={{ fontSize: 15, fontWeight: 900, color: "#14532d" }}>탄소 계산기</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ background: "#fee2e2", borderRadius: 20, padding: "4px 12px", display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ fontSize: 13 }}>❤️</span>
            <span style={{ fontSize: 12, fontWeight: 900, color: hpTextColor }}>{hp}/100</span>
          </div>
          <div style={{ background: "#dcfce7", borderRadius: 20, padding: "4px 12px", display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ fontSize: 13 }}>⭐</span>
            <span style={{ fontSize: 12, fontWeight: 900, color: "#15803d" }}>{points}p</span>
          </div>
          <button
            onClick={() => { localStorage.removeItem("carbon_session"); router.replace("/login"); }}
            style={{ padding: "5px 12px", borderRadius: 16, border: "1.5px solid #86efac", background: "#fff", color: "#15803d", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
          >
            로그아웃
          </button>
        </div>
      </div>

      {/* 자정 일일 정산 보상 배너 */}
      {dailyReward && (
        <div style={{ maxWidth: 520, margin: "16px auto 0", padding: "0 16px" }}>
          <div style={{ background: "linear-gradient(90deg,#16a34a,#15803d)", borderRadius: 18, padding: "12px 18px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 4px 16px rgba(22,163,74,0.3)" }}>
            <span style={{ fontSize: 26 }}>🌙</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: "#fff" }}>
                자정 정산 완료! ⭐ +{dailyReward.pts}p 획득
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#bbf7d0", marginTop: 2 }}>
                {dailyReward.days === 1 ? "어제" : `${dailyReward.days}일`} 하루 배출량 {DAILY_REWARD_TARGET_KG}kg 미만 유지 (하루당 +{DAILY_REWARD_POINTS}p) 🌿
              </div>
            </div>
            <button
              onClick={() => setDailyReward(null)}
              style={{ background: "rgba(255,255,255,0.25)", border: "none", borderRadius: 12, color: "#fff", fontSize: 12, fontWeight: 900, padding: "4px 10px", cursor: "pointer" }}
            >
              확인
            </button>
          </div>
        </div>
      )}

      <div style={{ maxWidth: 520, margin: "0 auto", padding: "16px 16px 32px", display: "flex", gap: 12, alignItems: "flex-start" }}>

        {/* 메뉴 버튼 — 왼쪽 고정 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, flexShrink: 0 }}>
          {MENU.map((item) => (
            <button
              key={item.id}
              onClick={() => router.push(item.href)}
              style={{
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                gap: 5, width: 70, height: 70,
                background: "#fff", borderRadius: 18,
                border: `2px solid ${item.color}20`,
                cursor: "pointer",
                boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
                transition: "all 0.18s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.07)";
                e.currentTarget.style.boxShadow = `0 6px 18px ${item.color}28`;
                e.currentTarget.style.borderColor = `${item.color}60`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.06)";
                e.currentTarget.style.borderColor = `${item.color}20`;
              }}
            >
              <div style={{ width: 34, height: 34, borderRadius: 11, background: item.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19 }}>
                {item.icon}
              </div>
              <div style={{ fontSize: 10, fontWeight: 900, color: "#14532d" }}>{item.label}</div>
            </button>
          ))}
        </div>

        {/* 캐릭터 카드 — 오른쪽 */}
        <div style={{ flex: 1, background: "#fff", borderRadius: 28, padding: "22px 16px 18px", boxShadow: "0 8px 36px rgba(0,0,0,0.09)", border: "2px solid #d1fae5", position: "relative" }}>
          {/* 배경 장식 */}
          <div style={{ position: "absolute", top: -30, right: -24, fontSize: 120, opacity: 0.05, lineHeight: 1, userSelect: "none" }}>🌍</div>
          <div style={{ position: "absolute", bottom: -20, left: -16, fontSize: 80, opacity: 0.04, lineHeight: 1, userSelect: "none" }}>🌿</div>

          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: "#86efac", letterSpacing: "1.5px", marginBottom: 12, textTransform: "uppercase" }}>MY CHARACTER</div>

            {/* 캐릭터 이미지 */}
            <div style={{ marginBottom: 14, display: "flex", justifyContent: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={charImage}
                alt="지구 캐릭터"
                style={{
                  width: 160, height: 160,
                  objectFit: "contain",
                  animation: charAnim,
                  transformOrigin: "50% 85%",
                }}
              />
            </div>

            <div style={{ fontSize: 20, fontWeight: 900, color: "#14532d", marginBottom: 6 }}>{session.name}님</div>

            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: stateLabel.bg, borderRadius: 20, padding: "5px 16px", marginBottom: 16, border: `1px solid ${stateLabel.border}` }}>
              <span style={{ fontSize: 13, fontWeight: 900, color: stateLabel.color }}>{stateLabel.text}</span>
            </div>

            {/* HP 바 */}
            <div style={{ padding: "0 4px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 800, marginBottom: 6 }}>
                <span style={{ color: "#dc2626" }}>❤️ HP</span>
                <span style={{ color: hp > 60 ? "#15803d" : hp > 30 ? "#d97706" : "#dc2626", fontWeight: 900 }}>{hp} / 100</span>
              </div>
              <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden" }}>
                <div style={{ height: "100%", borderRadius: 99, width: `${hp}%`, background: hpColor, transition: "width 0.8s ease" }} />
              </div>
              <div style={{ fontSize: 10, fontWeight: 700, marginTop: 4, textAlign: "right", color: hp > 60 ? "#4ade80" : hp > 30 ? "#f59e0b" : "#f87171" }}>
                {hp > 60 ? "건강해요 💚" : hp > 30 ? "조금 아파요 💛" : "위험해요! 🔴"}
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* HP 0 — 게임오버 오버레이 */}
      {hp <= 0 && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 100,
          background: "rgba(0,0,0,0.82)",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          gap: 28, padding: 24, textAlign: "center",
        }}>
          <div style={{ fontSize: 72, lineHeight: 1 }}>💀</div>
          <div style={{ color: "#fff", fontSize: 22, fontWeight: 900, lineHeight: 1.5, whiteSpace: "nowrap" }}>
            당신의 지구가 오염되어 죽었습니다.<br />
            <span style={{ color: "#86efac" }}>이번 지구는 살려 보시죠.</span>
          </div>
          <button
            onClick={handleReset}
            style={{
              padding: "14px 40px", borderRadius: 99, border: "none",
              background: "linear-gradient(135deg,#4ade80,#16a34a)",
              color: "#fff", fontSize: 16, fontWeight: 900, cursor: "pointer",
              boxShadow: "0 4px 20px rgba(74,222,128,0.4)",
            }}
          >
            🌱 새 지구 시작하기
          </button>
        </div>
      )}
    </main>
  );
}
