"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (!name.trim()) return "이름을 입력해주세요.";
    if (!id.trim()) return "아이디를 입력해주세요.";
    if (id.trim().length < 3) return "아이디는 3자 이상이어야 합니다.";
    if (!password) return "비밀번호를 입력해주세요.";
    if (password.length < 4) return "비밀번호는 4자 이상이어야 합니다.";
    if (password !== passwordConfirm) return "비밀번호가 일치하지 않습니다.";
    return null;
  };

  const handleSignup = () => {
    setError("");
    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    setLoading(true);
    setTimeout(() => {
      const raw = localStorage.getItem("carbon_users");
      const users: { id: string; name: string; password: string }[] = raw ? JSON.parse(raw) : [];

      if (users.find((u) => u.id === id.trim())) {
        setError("이미 사용 중인 아이디입니다.");
        setLoading(false);
        return;
      }

      users.push({ id: id.trim(), name: name.trim(), password });
      localStorage.setItem("carbon_users", JSON.stringify(users));

      // 가입 후 자동 로그인
      localStorage.setItem("carbon_session", JSON.stringify({ id: id.trim(), name: name.trim() }));
      router.replace("/");
    }, 500);
  };

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #f0fdf4 0%, #dcfce7 50%, #ecfdf5 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 16px" }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* 헤더 */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 56, marginBottom: 8 }}>🌱</div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: "#14532d", letterSpacing: "-0.5px" }}>
            회원가입
          </h1>
          <p style={{ fontSize: 13, color: "#4ade80", marginTop: 4, fontWeight: 600 }}>
            지구를 위한 첫 걸음을 시작해보세요
          </p>
        </div>

        {/* 회원가입 카드 */}
        <div style={{ background: "#fff", borderRadius: 24, padding: "28px 24px", boxShadow: "0 4px 24px rgba(0,0,0,0.08)", border: "2px solid #d1fae5" }}>
          <h2 style={{ fontSize: 18, fontWeight: 900, color: "#14532d", marginBottom: 20, textAlign: "center" }}>
            새 계정 만들기
          </h2>

          {/* 이름 */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#15803d", display: "block", marginBottom: 6 }}>
              이름
            </label>
            <input
              type="text"
              placeholder="이름을 입력하세요"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* 아이디 */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#15803d", display: "block", marginBottom: 6 }}>
              아이디 <span style={{ color: "#86efac", fontWeight: 500 }}>(3자 이상)</span>
            </label>
            <input
              type="text"
              placeholder="아이디를 입력하세요"
              value={id}
              onChange={(e) => setId(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* 비밀번호 */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#15803d", display: "block", marginBottom: 6 }}>
              비밀번호 <span style={{ color: "#86efac", fontWeight: 500 }}>(4자 이상)</span>
            </label>
            <input
              type="password"
              placeholder="비밀번호를 입력하세요"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* 비밀번호 확인 */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#15803d", display: "block", marginBottom: 6 }}>
              비밀번호 확인
            </label>
            <input
              type="password"
              placeholder="비밀번호를 다시 입력하세요"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSignup()}
              style={{
                ...inputStyle,
                borderColor: passwordConfirm && password !== passwordConfirm ? "#fca5a5" : "#d1fae5",
              }}
            />
            {passwordConfirm && password !== passwordConfirm && (
              <p style={{ fontSize: 11, color: "#ef4444", marginTop: 4, fontWeight: 700 }}>
                비밀번호가 일치하지 않습니다
              </p>
            )}
            {passwordConfirm && password === passwordConfirm && (
              <p style={{ fontSize: 11, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
                ✓ 비밀번호가 일치합니다
              </p>
            )}
          </div>

          {/* 에러 */}
          {error && (
            <div style={{ background: "#fee2e2", borderRadius: 12, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#dc2626", fontWeight: 700, textAlign: "center" }}>
              {error}
            </div>
          )}

          {/* 가입 버튼 */}
          <button
            onClick={handleSignup}
            disabled={loading}
            style={{
              width: "100%", padding: "14px 0", borderRadius: 16, border: "none",
              background: loading ? "#d1fae5" : "linear-gradient(90deg, #16a34a, #15803d)",
              color: loading ? "#86efac" : "#fff",
              fontWeight: 900, fontSize: 15, cursor: loading ? "not-allowed" : "pointer",
              boxShadow: loading ? "none" : "0 6px 20px rgba(22,163,74,0.4)",
              transition: "all 0.25s",
            }}
          >
            {loading ? "가입 중..." : "🌱 회원가입 완료"}
          </button>

          {/* 로그인으로 */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "18px 0" }}>
            <div style={{ flex: 1, height: 1, background: "#d1fae5" }} />
            <span style={{ fontSize: 11, color: "#86efac", fontWeight: 700 }}>이미 계정이 있으신가요?</span>
            <div style={{ flex: 1, height: 1, background: "#d1fae5" }} />
          </div>

          <button
            onClick={() => router.push("/login")}
            style={{
              width: "100%", padding: "13px 0", borderRadius: 16, border: "2px solid #86efac",
              background: "#f0fdf4", color: "#15803d",
              fontWeight: 900, fontSize: 14, cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            🌿 로그인하러 가기
          </button>
        </div>
      </div>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "12px 16px", borderRadius: 14, fontSize: 14,
  border: "2px solid #d1fae5", outline: "none", color: "#14532d",
  background: "#f0fdf4", fontWeight: 600,
};
