"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getEmissions, getEcoRecords, getUserEcoPoints, claimRankingRewards, EmissionRecord, EcoRecord } from "../lib/eco";

type Tab = "emission" | "eco";

export default function RankingPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [tab, setTab] = useState<Tab>("emission");
  const [emissions, setEmissions] = useState<EmissionRecord[]>([]);
  const [ecoRecords, setEcoRecords] = useState<EcoRecord[]>([]);
  const [myPoints, setMyPoints] = useState(0);
  const [rewardLog, setRewardLog] = useState<{ name: string; pts: number }[] | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("carbon_session");
    if (!raw) { router.replace("/login"); return; }
    const parsed = JSON.parse(raw);
    setUserId(parsed.id);
    // 랭킹 보상 지급 (오늘 첫 방문 시 1회)
    const rewarded = claimRankingRewards();
    if (rewarded) setRewardLog(rewarded);
    // 탄소: 낮은 순(친환경 순) → 오름차순
    setEmissions(getEmissions().slice().sort((a, b) => a.total - b.total));
    // 에코포인트: 높은 순 (보상 지급 후 갱신된 데이터로 로드)
    setEcoRecords(getEcoRecords().slice().sort((a, b) => b.points - a.points));
    setMyPoints(getUserEcoPoints(parsed.id));
  }, [router]);

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #eff6ff 0%, #dbeafe 50%, #eff6ff 100%)", padding: "24px 16px" }}>
      {/* 헤더 */}
      <div style={{ textAlign: "center", marginBottom: 24, position: "relative" }}>
        <button onClick={() => router.push("/")} style={{ position: "absolute", top: 0, left: 0, padding: "6px 14px", borderRadius: 20, border: "1.5px solid #93c5fd", background: "#fff", color: "#2563eb", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>
          ← 홈
        </button>
        <div style={{ fontSize: 52, marginBottom: 6 }}>🏆</div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: "#1e3a8a", letterSpacing: "-0.5px" }}>랭킹</h1>
        <p style={{ fontSize: 12, color: "#60a5fa", marginTop: 4, fontWeight: 700 }}>친구들과 비교해보세요!</p>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto" }}>

        {/* 랭킹 보상 배너 */}
        {rewardLog && (
          <div style={{ background: "linear-gradient(90deg, #2563eb, #1e3a8a)", borderRadius: 20, padding: "14px 18px", marginBottom: 16, boxShadow: "0 4px 16px rgba(124,58,237,0.35)" }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#fff", marginBottom: 8 }}>🏆 오늘의 탄소 랭킹 보상 지급!</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {rewardLog.map((r, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 16 }}>{["🥇","🥈","🥉"][i]}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#bfdbfe" }}>{r.name}</span>
                  <span style={{ fontSize: 12, fontWeight: 900, color: "#fde68a" }}>+{r.pts}p</span>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 11, color: "#93c5fd", fontWeight: 700, marginTop: 8 }}>
              내 에코포인트: ⭐ {myPoints}p · 하루 1회 지급
            </div>
          </div>
        )}

        {/* 탭 */}
        <div style={{ display: "flex", background: "#fff", borderRadius: 18, padding: 4, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", border: "2px solid #dbeafe", marginBottom: 20 }}>
          {([
            { key: "emission", label: "🌿 탄소 배출량", desc: "적을수록 친환경!" },
            { key: "eco",      label: "⭐ 에코포인트",   desc: "많을수록 우수!" },
          ] as { key: Tab; label: string; desc: string }[]).map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{ flex: 1, padding: "10px 8px", borderRadius: 14, border: "none", cursor: "pointer", transition: "all 0.2s", background: tab === t.key ? (t.key === "emission" ? "#dbeafe" : "#dbeafe") : "transparent", fontWeight: 900, fontSize: 13, color: tab === t.key ? (t.key === "emission" ? "#1d4ed8" : "#2563eb") : "#9ca3af" }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* 탄소 배출량 랭킹 */}
        {tab === "emission" && (
          <div>
            <div style={{ background: "#fff", borderRadius: 24, padding: "20px", boxShadow: "0 4px 20px rgba(0,0,0,0.07)", border: "2px solid #dbeafe", marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#1d4ed8", marginBottom: 4 }}>🌿 탄소 배출량 랭킹</div>
              <div style={{ fontSize: 11, color: "#93c5fd", fontWeight: 700, marginBottom: 16 }}>누적 탄소 배출량이 적을수록 친환경이에요!</div>

              {emissions.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 0", color: "#93c5fd", fontSize: 13, fontWeight: 700 }}>
                  아직 계산 기록이 없어요. 계산기를 사용해보세요!
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {emissions.map((rec, i) => {
                    const isMe = rec.id === userId;
                    const maxTotal = Math.max(...emissions.map((e) => e.total));
                    const pct = maxTotal > 0 ? Math.round((rec.total / maxTotal) * 100) : 0;
                    return (
                      <div key={rec.id} style={{ background: isMe ? "#dbeafe" : "#eff6ff", borderRadius: 16, padding: "12px 16px", border: `2px solid ${isMe ? "#2563eb" : "#dbeafe"}` }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: i < 3 ? ["#fef9c3","#f1f5f9","#fff7ed"][i] : "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: i < 3 ? 20 : 13, fontWeight: 900, color: "#374151", flexShrink: 0, border: `1.5px solid ${i < 3 ? ["#fbbf24","#94a3b8","#fb923c"][i] : "#dbeafe"}` }}>
                            {i < 3 ? medals[i] : i + 1}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 14, fontWeight: 900, color: isMe ? "#1d4ed8" : "#374151" }}>
                              {rec.name}{isMe ? " 👈 나" : ""}
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 14, fontWeight: 900, color: isMe ? "#2563eb" : "#6b7280" }}>{rec.total.toFixed(2)}</div>
                            <div style={{ fontSize: 9, color: "#93c5fd", fontWeight: 700 }}>kg CO₂</div>
                          </div>
                        </div>
                        <div style={{ background: "#dbeafe", borderRadius: 99, height: 5, overflow: "hidden" }}>
                          <div style={{ height: "100%", borderRadius: 99, width: `${pct}%`, background: isMe ? "linear-gradient(90deg, #60a5fa, #2563eb)" : "linear-gradient(90deg, #93c5fd, #60a5fa)" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {emissions.length > 0 && (
              <div style={{ background: "#fff", borderRadius: 18, padding: "14px 18px", border: "2px solid #dbeafe", textAlign: "center" }}>
                <span style={{ fontSize: 12, color: "#93c5fd", fontWeight: 700 }}>
                  전체 합산: {emissions.reduce((s, r) => s + r.total, 0).toFixed(2)} kg CO₂ · {emissions.length}명 참여
                </span>
              </div>
            )}
          </div>
        )}

        {/* 에코포인트 랭킹 */}
        {tab === "eco" && (
          <div>
            <div style={{ background: "#fff", borderRadius: 24, padding: "20px", boxShadow: "0 4px 20px rgba(0,0,0,0.07)", border: "2px solid #dbeafe", marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#2563eb", marginBottom: 4 }}>⭐ 에코포인트 랭킹</div>
              <div style={{ fontSize: 11, color: "#60a5fa", fontWeight: 700, marginBottom: 16 }}>계산기 사용과 미니게임으로 포인트를 모아요!</div>

              {ecoRecords.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 0", color: "#60a5fa", fontSize: 13, fontWeight: 700 }}>
                  아직 포인트 기록이 없어요. 미니게임을 해보세요!
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {ecoRecords.map((rec, i) => {
                    const isMe = rec.id === userId;
                    const maxPts = ecoRecords[0]?.points ?? 1;
                    const pct = maxPts > 0 ? Math.round((rec.points / maxPts) * 100) : 0;
                    return (
                      <div key={rec.id} style={{ background: isMe ? "#dbeafe" : "#eff6ff", borderRadius: 16, padding: "12px 16px", border: `2px solid ${isMe ? "#2563eb" : "#bfdbfe"}` }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: i < 3 ? ["#fef9c3","#f1f5f9","#fff7ed"][i] : "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: i < 3 ? 20 : 13, fontWeight: 900, color: "#374151", flexShrink: 0, border: `1.5px solid ${i < 3 ? ["#fbbf24","#94a3b8","#fb923c"][i] : "#bfdbfe"}` }}>
                            {i < 3 ? medals[i] : i + 1}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 14, fontWeight: 900, color: isMe ? "#2563eb" : "#374151" }}>
                              {rec.name}{isMe ? " 👈 나" : ""}
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 14, fontWeight: 900, color: isMe ? "#2563eb" : "#6b7280" }}>{rec.points}</div>
                            <div style={{ fontSize: 9, color: "#60a5fa", fontWeight: 700 }}>포인트</div>
                          </div>
                        </div>
                        <div style={{ background: "#bfdbfe", borderRadius: 99, height: 5, overflow: "hidden" }}>
                          <div style={{ height: "100%", borderRadius: 99, width: `${pct}%`, background: isMe ? "linear-gradient(90deg, #60a5fa, #2563eb)" : "linear-gradient(90deg, #93c5fd, #60a5fa)" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
