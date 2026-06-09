"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("carbon_session")) {
      router.replace("/");
    }
  }, [router]);

  const handleLogin = () => {
    setError("");
    if (!id.trim() || !password.trim()) {
      setError("아이디와 비밀번호를 입력해주세요.");
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const raw = localStorage.getItem("carbon_users");
      const users: { id: string; name: string; password: string }[] = raw ? JSON.parse(raw) : [];
      const matched = users.find((u) => u.id === id.trim() && u.password === password);

      if (matched) {
        localStorage.setItem("carbon_session", JSON.stringify({ id: matched.id, name: matched.name }));
        router.replace("/");
      } else {
        setError("아이디 또는 비밀번호가 올바르지 않습니다.");
        setLoading(false);
      }
    }, 500);
  };

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #eff6ff 0%, #dbeafe 50%, #eff6ff 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 16px" }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* 헤더 */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 56, marginBottom: 8 }}>🌍</div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: "#1e3a8a", letterSpacing: "-0.5px" }}>
            탄소 배출량 계산기
          </h1>
          <p style={{ fontSize: 13, color: "#60a5fa", marginTop: 4, fontWeight: 600 }}>
            로그인하고 나의 탄소 발자국을 계산해보세요
          </p>
        </div>

        {/* 로그인 카드 */}
        <div style={{ background: "#fff", borderRadius: 24, padding: "28px 24px", boxShadow: "0 4px 24px rgba(0,0,0,0.08)", border: "2px solid #dbeafe" }}>
          <h2 style={{ fontSize: 18, fontWeight: 900, color: "#1e3a8a", marginBottom: 20, textAlign: "center" }}>
            로그인
          </h2>

          {/* 아이디 */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#1d4ed8", display: "block", marginBottom: 6 }}>
              아이디
            </label>
            <input
              type="text"
              placeholder="아이디를 입력하세요"
              value={id}
              onChange={(e) => setId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 14, fontSize: 14,
                border: "2px solid #dbeafe", outline: "none", color: "#1e3a8a",
                background: "#eff6ff", fontWeight: 600,
              }}
            />
          </div>

          {/* 비밀번호 */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#1d4ed8", display: "block", marginBottom: 6 }}>
              비밀번호
            </label>
            <input
              type="password"
              placeholder="비밀번호를 입력하세요"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 14, fontSize: 14,
                border: "2px solid #dbeafe", outline: "none", color: "#1e3a8a",
                background: "#eff6ff", fontWeight: 600,
              }}
            />
          </div>

          {/* 에러 */}
          {error && (
            <div style={{ background: "#fee2e2", borderRadius: 12, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#dc2626", fontWeight: 700, textAlign: "center" }}>
              {error}
            </div>
          )}

          {/* 로그인 버튼 */}
          <button
            onClick={handleLogin}
            disabled={loading}
            style={{
              width: "100%", padding: "14px 0", borderRadius: 16, border: "none",
              background: loading ? "#dbeafe" : "linear-gradient(90deg, #2563eb, #1d4ed8)",
              color: loading ? "#93c5fd" : "#fff",
              fontWeight: 900, fontSize: 15, cursor: loading ? "not-allowed" : "pointer",
              boxShadow: loading ? "none" : "0 6px 20px rgba(22,163,74,0.4)",
              transition: "all 0.25s",
            }}
          >
            {loading ? "로그인 중..." : "🌿 로그인"}
          </button>

          {/* 구분선 */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "18px 0" }}>
            <div style={{ flex: 1, height: 1, background: "#dbeafe" }} />
            <span style={{ fontSize: 11, color: "#93c5fd", fontWeight: 700 }}>계정이 없으신가요?</span>
            <div style={{ flex: 1, height: 1, background: "#dbeafe" }} />
          </div>

          {/* 회원가입 */}
          <button
            onClick={() => router.push("/signup")}
            style={{
              width: "100%", padding: "13px 0", borderRadius: 16, border: "2px solid #93c5fd",
              background: "#eff6ff", color: "#1d4ed8",
              fontWeight: 900, fontSize: 14, cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            ✏️ 회원가입
          </button>
        </div>
      </div>
    </main>
  );
}
