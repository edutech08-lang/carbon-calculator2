"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { addEcoPoints, modifyHp, getDailyEmission, addDailyEmission } from "../lib/eco";

const TRANSPORTS = [
  { id: "large-sedan", label: "대형 세단",    icon: "🚗", factor: 0.28, color: "#dc2626", desc: "대형 승용차" },
  { id: "mid-sedan",   label: "중형 세단",    icon: "🚙", factor: 0.20, color: "#b91c1c", desc: "중형 승용차" },
  { id: "small-sedan", label: "소형 세단",    icon: "🚕", factor: 0.14, color: "#f97316", desc: "소형 승용차" },
  { id: "motorcycle",  label: "오토바이",     icon: "🏍️", factor: 0.10, color: "#d97706", desc: "이륜자동차" },
  { id: "bus",         label: "버스",         icon: "🚌", factor: 0.09, color: "#2563eb", desc: "시내버스 / 고속버스" },
  { id: "train",       label: "기차 · 지하철", icon: "🚄", factor: 0.04, color: "#7c3aed", desc: "일반열차 · KTX · 지하철" },
  { id: "ship",        label: "배",           icon: "🚢", factor: 0.18, color: "#0891b2", desc: "여객선 / 페리" },
  { id: "airplane",    label: "비행기",       icon: "✈️", factor: 0.32, color: "#0f766e", desc: "국내선 · 국제선 항공" },
];

function getGrade(kg: number) {
  if (kg === 0)  return { grade: "A+", label: "탄소 제로",   color: "#2563eb", bg: "#dbeafe" };
  if (kg < 0.5)  return { grade: "A",  label: "매우 우수",   color: "#2563eb", bg: "#dbeafe" };
  if (kg < 2)    return { grade: "B",  label: "우수",        color: "#2563eb", bg: "#dbeafe" };
  if (kg < 5)    return { grade: "C",  label: "보통",        color: "#ca8a04", bg: "#fef9c3" };
  if (kg < 15)   return { grade: "D",  label: "주의",        color: "#ea580c", bg: "#ffedd5" };
  return          { grade: "E",  label: "매우 높음",  color: "#dc2626", bg: "#fee2e2" };
}

function getComparisons(kg: number) {
  return [
    { icon: "🌳", text: `소나무 ${(kg / 5.1).toFixed(2)}그루가 1년간 흡수`, sub: "소나무 1그루는 연간 약 5.1kg CO₂ 흡수" },
    { icon: "💡", text: `전구 ${Math.round(kg / 0.0085)}시간 켜는 것과 동일`, sub: "LED 10W 전구 기준" },
    { icon: "📱", text: `스마트폰 ${Math.round(kg / 0.007)}회 완전 충전`, sub: "스마트폰 1회 충전 ≈ 7g CO₂" },
  ];
}

function saveEmission(userId: string, userName: string, kg: number) {
  const raw = localStorage.getItem("carbon_emissions");
  const records: { id: string; name: string; total: number }[] = raw ? JSON.parse(raw) : [];
  const idx = records.findIndex((r) => r.id === userId);
  if (idx >= 0) records[idx].total += kg;
  else records.push({ id: userId, name: userName, total: kg });
  localStorage.setItem("carbon_emissions", JSON.stringify(records));
}

type Step = 1 | 2 | 3 | 4;

export default function CalculatorPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [step, setStep] = useState<Step>(1);
  const [selectedTransport, setSelectedTransport] = useState("");
  const [distance, setDistance] = useState(10);
  const [distanceInput, setDistanceInput] = useState("10");
  const [result, setResult] = useState(0);
  const [calcProgress, setCalcProgress] = useState(0);
  const [earnedPts, setEarnedPts] = useState(0);
  const [hpPenalty, setHpPenalty] = useState(false);
  const [dailyTotal, setDailyTotal] = useState(0);

  useEffect(() => {
    const session = localStorage.getItem("carbon_session");
    if (!session) { router.replace("/login"); return; }
    const parsed = JSON.parse(session);
    setUserId(parsed.id);
    setUserName(parsed.name);
  }, [router]);

  const transport = TRANSPORTS.find((t) => t.id === selectedTransport);

  useEffect(() => {
    if (step === 3) {
      setCalcProgress(0);
      const total = transport ? transport.factor * distance : 0;
      const steps = 30;
      let i = 0;
      const interval = setInterval(() => {
        i++;
        setCalcProgress(Math.round((i / steps) * 100));
        if (i >= steps) {
          clearInterval(interval);
          setResult(total);
          setTimeout(() => {
            saveEmission(userId, userName, total);
            const newDaily = addDailyEmission(userId, total);
            setDailyTotal(newDaily);
            if (newDaily > 15) {
              modifyHp(userId, -30);
              setHpPenalty(true);
              setEarnedPts(0);
            } else {
              addEcoPoints(userId, userName, 20);
              setHpPenalty(false);
              setEarnedPts(20);
            }
            setStep(4);
          }, 400);
        }
      }, 40);
      return () => clearInterval(interval);
    }
  }, [step, transport, distance, userId, userName]);

  const reset = () => {
    setStep(1);
    setSelectedTransport("");
    setDistance(10);
    setDistanceInput("10");
    setResult(0);
    setCalcProgress(0);
    setEarnedPts(0);
    setHpPenalty(false);
    setDailyTotal(0);
  };

  const grade = getGrade(result);
  const comparisons = getComparisons(result);
  const maxEmission = Math.max(...TRANSPORTS.map((t) => t.factor)) * distance;
  const barPercent = maxEmission > 0 ? Math.round((result / maxEmission) * 100) : 0;

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #eff6ff 0%, #dbeafe 50%, #eff6ff 100%)", padding: "24px 16px" }}>
      {/* 헤더 */}
      <div className="fade-in" style={{ textAlign: "center", marginBottom: 28, position: "relative" }}>
        <button
          onClick={() => router.push("/")}
          style={{ position: "absolute", top: 0, left: 0, padding: "6px 14px", borderRadius: 20, border: "1.5px solid #93c5fd", background: "#fff", color: "#1d4ed8", fontSize: 12, fontWeight: 800, cursor: "pointer" }}
        >
          ← 홈
        </button>
        {userName && (
          <div style={{ position: "absolute", top: 0, right: 0 }}>
            <span style={{ fontSize: 11, color: "#60a5fa", fontWeight: 700 }}>👤 {userName}</span>
          </div>
        )}
        <div style={{ fontSize: 56, marginBottom: 6 }}>🧮</div>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: "#1e3a8a", letterSpacing: "-0.5px" }}>탄소 배출량 계산기</h1>
        <p style={{ fontSize: 13, color: "#60a5fa", marginTop: 4, fontWeight: 600 }}>내 이동이 지구에 미치는 영향을 알아보세요</p>
      </div>

      {/* 단계 표시 */}
      <div className="fade-in" style={{ maxWidth: 520, margin: "0 auto 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          {[{ n: 1, label: "운송수단" }, { n: 2, label: "거리 입력" }, { n: 3, label: "계산 중" }, { n: 4, label: "결과" }].map((s, i) => (
            <div key={s.n} style={{ display: "flex", alignItems: "center", flex: i < 3 ? 1 : "none" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 13, background: step >= s.n ? "#2563eb" : "#dbeafe", color: step >= s.n ? "#fff" : "#93c5fd", border: step === s.n ? "3px solid #1d4ed8" : "2px solid transparent", transition: "all 0.3s", boxShadow: step === s.n ? "0 0 0 4px #bfdbfe" : "none" }}>
                  {step > s.n ? "✓" : s.n}
                </div>
                <span style={{ fontSize: 10, color: step >= s.n ? "#1d4ed8" : "#93c5fd", fontWeight: 700, whiteSpace: "nowrap" }}>{s.label}</span>
              </div>
              {i < 3 && <div style={{ flex: 1, height: 3, background: step > s.n ? "#2563eb" : "#dbeafe", margin: "0 4px", marginBottom: 20, borderRadius: 9, transition: "background 0.4s" }} />}
            </div>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto" }}>

        {/* STEP 1 */}
        {step === 1 && (
          <div className="fade-in">
            <div style={{ background: "#fff", borderRadius: 24, padding: "20px 18px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", border: "2px solid #dbeafe" }}>
              <h2 style={{ fontSize: 15, fontWeight: 900, color: "#1e3a8a", marginBottom: 14, textAlign: "center" }}>🚌 어떤 운송수단을 이용하셨나요?</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {TRANSPORTS.map((t) => (
                  <button key={t.id} onClick={() => setSelectedTransport(t.id)}
                    style={{ padding: "12px 10px", borderRadius: 16, border: selectedTransport === t.id ? `2px solid ${t.color}` : "2px solid #dbeafe", background: selectedTransport === t.id ? `${t.color}15` : "#eff6ff", cursor: "pointer", transition: "all 0.2s", textAlign: "left", transform: selectedTransport === t.id ? "scale(1.03)" : "scale(1)", boxShadow: selectedTransport === t.id ? `0 4px 12px ${t.color}30` : "none" }}>
                    <div style={{ fontSize: 24, marginBottom: 3 }}>{t.icon}</div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: selectedTransport === t.id ? t.color : "#1d4ed8" }}>{t.label}</div>
                    <div style={{ fontSize: 10, color: "#93c5fd", marginTop: 1 }}>{t.desc}</div>
                    <div style={{ fontSize: 9, color: selectedTransport === t.id ? t.color : "#93c5fd", marginTop: 3, fontWeight: 700 }}>{t.factor}kg CO₂/km</div>
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => { if (selectedTransport) setStep(2); }} disabled={!selectedTransport}
              style={{ width: "100%", marginTop: 14, padding: "16px 0", borderRadius: 20, border: "none", fontWeight: 900, fontSize: 15, cursor: selectedTransport ? "pointer" : "not-allowed", background: selectedTransport ? "linear-gradient(90deg, #2563eb, #1d4ed8)" : "#dbeafe", color: selectedTransport ? "#fff" : "#93c5fd", boxShadow: selectedTransport ? "0 6px 20px rgba(22,163,74,0.4)" : "none", transition: "all 0.25s" }}>
              {selectedTransport ? `${transport?.icon} 다음 단계 →` : "운송수단을 선택해주세요"}
            </button>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="fade-in">
            <div style={{ background: "#fff", borderRadius: 24, padding: "24px 20px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", border: "2px solid #dbeafe" }}>
              {/* 운송수단 요약 */}
              <div style={{ textAlign: "center", marginBottom: 18 }}>
                <div style={{ fontSize: 40 }}>{transport?.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#1d4ed8", marginTop: 4 }}>{transport?.label} · {transport?.factor}kg CO₂/km</div>
              </div>

              {/* 네이버 지도 링크 */}
              <a
                href="https://map.naver.com/p?c=15.00,0,0,0,dh"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: "13px 0", borderRadius: 14, border: "2px solid #93c5fd", background: "#eff6ff", color: "#1d4ed8", fontWeight: 800, fontSize: 14, textDecoration: "none", marginBottom: 20, boxSizing: "border-box" }}
              >
                🗺️ 네이버 지도에서 거리 확인하기
              </a>

              {/* 직접 입력 */}
              <div>
                <div style={{ textAlign: "center", marginBottom: 20 }}>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "#eff6ff", borderRadius: 16, padding: "12px 20px", border: "2px solid #93c5fd" }}>
                    <input type="number" min={0} max={20000} value={distanceInput}
                      onChange={(e) => { setDistanceInput(e.target.value); const n = parseFloat(e.target.value); if (!isNaN(n) && n >= 0) setDistance(n); }}
                      style={{ width: 100, fontSize: 32, fontWeight: 900, color: "#1e3a8a", border: "none", background: "transparent", textAlign: "center", outline: "none" }} />
                    <span style={{ fontSize: 18, fontWeight: 700, color: "#60a5fa" }}>km</span>
                  </div>
                </div>
                <div style={{ padding: "0 4px" }}>
                  <input type="range" min={1} max={1000} value={Math.min(distance, 1000)}
                    onChange={(e) => { const v = Number(e.target.value); setDistance(v); setDistanceInput(String(v)); }}
                    style={{ width: "100%", accentColor: "#2563eb", height: 6, cursor: "pointer" }} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#93c5fd", fontWeight: 700, marginTop: 4 }}>
                    <span>1km</span><span>500km</span><span>1,000km+</span>
                  </div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "#93c5fd", marginBottom: 8, textAlign: "center" }}>빠른 선택</p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                    {[5, 10, 30, 50, 100, 300, 500].map((d) => (
                      <button key={d} onClick={() => { setDistance(d); setDistanceInput(String(d)); }}
                        style={{ padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 800, cursor: "pointer", border: distance === d ? "2px solid #2563eb" : "2px solid #dbeafe", background: distance === d ? "#dbeafe" : "#eff6ff", color: distance === d ? "#1d4ed8" : "#93c5fd", transition: "all 0.15s" }}>
                        {d}km
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 예상 배출량 */}
              {transport && distance > 0 && (
                <div style={{ marginTop: 18, background: "#eff6ff", borderRadius: 14, padding: "12px 16px", border: "1.5px solid #dbeafe", textAlign: "center" }}>
                  <span style={{ fontSize: 12, color: "#60a5fa", fontWeight: 700 }}>예상 배출량: </span>
                  <span style={{ fontSize: 20, fontWeight: 900, color: "#1d4ed8" }}>{(transport.factor * distance).toFixed(2)}</span>
                  <span style={{ fontSize: 12, color: "#93c5fd", marginLeft: 4 }}>kg CO₂</span>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button onClick={() => setStep(1)} style={{ flex: 1, padding: "14px 0", borderRadius: 18, border: "2px solid #dbeafe", background: "#fff", color: "#93c5fd", fontWeight: 800, fontSize: 14, cursor: "pointer" }}>← 이전</button>
              <button onClick={() => { if (distance > 0) setStep(3); }} disabled={distance <= 0}
                style={{ flex: 2, padding: "14px 0", borderRadius: 18, border: "none", background: distance > 0 ? "linear-gradient(90deg, #2563eb, #1d4ed8)" : "#dbeafe", color: distance > 0 ? "#fff" : "#93c5fd", fontWeight: 900, fontSize: 15, cursor: distance > 0 ? "pointer" : "not-allowed", boxShadow: distance > 0 ? "0 6px 20px rgba(22,163,74,0.4)" : "none", transition: "all 0.25s" }}>
                🔍 배출량 계산하기
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="fade-in" style={{ textAlign: "center" }}>
            <div style={{ background: "#fff", borderRadius: 24, padding: "48px 24px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", border: "2px solid #dbeafe" }}>
              <div className="pulse-icon" style={{ fontSize: 64, marginBottom: 16 }}>{transport?.icon}</div>
              <h2 style={{ fontSize: 18, fontWeight: 900, color: "#1e3a8a", marginBottom: 8 }}>탄소 배출량 계산 중...</h2>
              <p style={{ fontSize: 13, color: "#93c5fd", marginBottom: 28 }}>{transport?.label} · {distance.toLocaleString()}km</p>
              <div style={{ background: "#dbeafe", borderRadius: 99, height: 14, overflow: "hidden", margin: "0 auto", maxWidth: 340 }}>
                <div style={{ height: "100%", borderRadius: 99, transition: "width 0.1s linear", width: `${calcProgress}%`, background: "linear-gradient(90deg, #60a5fa, #2563eb)" }} />
              </div>
              <p style={{ fontSize: 13, fontWeight: 800, color: "#2563eb", marginTop: 10 }}>{calcProgress}%</p>
              <div style={{ marginTop: 24, display: "flex", justifyContent: "center", gap: 20 }}>
                {["🌿", "💨", "🌍"].map((e, i) => <div key={i} className="spin" style={{ fontSize: 24, animationDelay: `${i * 0.2}s`, animationDuration: "1.5s" }}>{e}</div>)}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && transport && (
          <div className="fade-in">
            {/* 결과 알림 배너 */}
            {hpPenalty ? (
              <div style={{ background: "linear-gradient(90deg, #dc2626, #b91c1c)", borderRadius: 18, padding: "12px 20px", marginBottom: 14, textAlign: "center", boxShadow: "0 4px 16px rgba(220,38,38,0.3)" }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: "#fff" }}>💔 오늘 하루 배출량 {dailyTotal.toFixed(2)}kg — 15kg 초과!</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#fecaca", marginTop: 3 }}>캐릭터 HP -30 차감되었어요</div>
              </div>
            ) : earnedPts > 0 ? (
              <div style={{ background: "linear-gradient(90deg, #2563eb, #1d4ed8)", borderRadius: 18, padding: "12px 20px", marginBottom: 14, textAlign: "center", boxShadow: "0 4px 16px rgba(22,163,74,0.3)" }}>
                <div style={{ fontSize: 14, fontWeight: 900, color: "#fff" }}>⭐ 에코포인트 +{earnedPts}p 획득!</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#bfdbfe", marginTop: 3 }}>오늘 하루 배출량 {dailyTotal.toFixed(2)}kg — 15kg 이하 유지 중 🌿</div>
              </div>
            ) : null}

            {/* 등급 배지 */}
            <div style={{ background: grade.bg, borderRadius: 24, padding: "20px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", border: `2px solid ${grade.color}40`, marginBottom: 14, textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: grade.color, marginBottom: 6 }}>탄소 등급</div>
              <div className="count-up" style={{ fontSize: 64, fontWeight: 900, color: grade.color, lineHeight: 1 }}>{grade.grade}</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: grade.color, marginTop: 4 }}>{grade.label}</div>
            </div>

            {/* 배출량 상세 */}
            <div style={{ background: "#fff", borderRadius: 24, padding: "20px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", border: "2px solid #dbeafe", marginBottom: 14 }}>
              <h2 style={{ fontSize: 14, fontWeight: 900, color: "#1e3a8a", marginBottom: 14, textAlign: "center" }}>📊 배출량 결과</h2>
              <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                <div style={{ flex: 1, background: "#eff6ff", borderRadius: 16, padding: "14px 12px", textAlign: "center" }}>
                  <div style={{ fontSize: 11, color: "#93c5fd", fontWeight: 700 }}>운송수단</div>
                  <div style={{ fontSize: 20, marginTop: 4 }}>{transport.icon}</div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: "#1d4ed8", marginTop: 2 }}>{transport.label}</div>
                </div>
                <div style={{ flex: 1, background: "#eff6ff", borderRadius: 16, padding: "14px 12px", textAlign: "center" }}>
                  <div style={{ fontSize: 11, color: "#93c5fd", fontWeight: 700 }}>이동 거리</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#1d4ed8", marginTop: 6 }}>{distance.toLocaleString()}</div>
                  <div style={{ fontSize: 11, color: "#93c5fd", fontWeight: 700 }}>km</div>
                </div>
              </div>
              <div style={{ background: result === 0 ? "#dbeafe" : "#fff7ed", borderRadius: 18, padding: "18px 16px", textAlign: "center", border: `2px solid ${result === 0 ? "#93c5fd" : "#fed7aa"}`, marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: result === 0 ? "#2563eb" : "#ea580c", marginBottom: 4 }}>총 탄소 배출량</div>
                <div className="count-up" style={{ fontSize: 40, fontWeight: 900, color: result === 0 ? "#2563eb" : "#c2410c" }}>{result === 0 ? "0" : result.toFixed(2)}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: result === 0 ? "#60a5fa" : "#f97316" }}>{result === 0 ? "kg CO₂ (탄소 제로!)" : "kg CO₂"}</div>
              </div>
              {result > 0 && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: "#93c5fd", marginBottom: 6 }}>
                    <span>배출 강도</span><span>{barPercent}%</span>
                  </div>
                  <div style={{ background: "#dbeafe", borderRadius: 99, height: 12, overflow: "hidden" }}>
                    <div className="grow-bar" style={{ height: "100%", borderRadius: 99, background: barPercent > 70 ? "linear-gradient(90deg, #f97316, #dc2626)" : barPercent > 40 ? "linear-gradient(90deg, #fbbf24, #f97316)" : "linear-gradient(90deg, #60a5fa, #2563eb)", ["--bar-width" as string]: `${barPercent}%` } as React.CSSProperties} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#93c5fd", marginTop: 4 }}>
                    <span>낮음</span><span>높음 (비행기 {distance.toLocaleString()}km 기준)</span>
                  </div>
                </div>
              )}
            </div>

            {/* 비교 카드 */}
            <div style={{ background: "#fff", borderRadius: 24, padding: "18px 20px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", border: "2px solid #dbeafe", marginBottom: 14 }}>
              <h2 style={{ fontSize: 14, fontWeight: 900, color: "#1e3a8a", marginBottom: 12 }}>🌿 이만큼이면?</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {comparisons.map((c, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, background: "#eff6ff", borderRadius: 14, padding: "12px 14px" }}>
                    <span style={{ fontSize: 24, flexShrink: 0 }}>{c.icon}</span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#1d4ed8" }}>{c.text}</div>
                      <div style={{ fontSize: 10, color: "#93c5fd", marginTop: 2 }}>{c.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 대안 제시 */}
            {TRANSPORTS.some((t) => t.factor < transport.factor) && (
              <div style={{ background: "#fff", borderRadius: 24, padding: "18px 20px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", border: "2px solid #dbeafe", marginBottom: 14 }}>
                <h2 style={{ fontSize: 14, fontWeight: 900, color: "#1e3a8a", marginBottom: 12 }}>💡 더 친환경적인 선택은?</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {TRANSPORTS.filter((t) => t.factor < transport.factor).sort((a, b) => b.factor - a.factor).slice(0, 3).map((alt) => {
                    const saved = (transport.factor - alt.factor) * distance;
                    return (
                      <div key={alt.id} style={{ display: "flex", alignItems: "center", gap: 10, background: "#eff6ff", borderRadius: 14, padding: "10px 14px" }}>
                        <span style={{ fontSize: 22 }}>{alt.icon}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 800, color: "#1d4ed8" }}>{alt.label}</div>
                          <div style={{ fontSize: 10, color: "#93c5fd" }}>{alt.factor}kg CO₂/km</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 12, fontWeight: 900, color: "#2563eb" }}>-{saved.toFixed(2)}kg</div>
                          <div style={{ fontSize: 9, color: "#93c5fd" }}>절감</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={reset}
                style={{ flex: 1, padding: "16px 0", borderRadius: 20, border: "none", background: "linear-gradient(90deg, #2563eb, #1d4ed8)", color: "#fff", fontWeight: 900, fontSize: 15, cursor: "pointer", boxShadow: "0 6px 20px rgba(22,163,74,0.4)", transition: "all 0.25s" }}>
                🔄 다시 계산
              </button>
              <button onClick={() => router.push("/")}
                style={{ flex: 1, padding: "16px 0", borderRadius: 20, border: "2px solid #dbeafe", background: "#fff", color: "#1d4ed8", fontWeight: 900, fontSize: 15, cursor: "pointer" }}>
                🏠 홈으로
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
