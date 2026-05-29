"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  getFriends, removeFriend,
  sendFriendRequest, getIncomingRequests, getSentRequestIds, acceptFriendRequest, declineFriendRequest,
  getUserEcoPoints, getHp, getLevelInfo,
  FriendRequest,
} from "../lib/eco";

type RawUser = { id: string; name: string; password: string };

function getAllUsers(): RawUser[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem("carbon_users");
  return raw ? JSON.parse(raw) : [];
}

function getFriendCard(friendId: string) {
  const user = getAllUsers().find((u) => u.id === friendId);
  const pts = getUserEcoPoints(friendId);
  const hp = getHp(friendId);
  const lvl = getLevelInfo(pts);
  return { id: friendId, name: user?.name ?? friendId, pts, hp, lvl };
}

export default function FriendsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ id: string; name: string } | null>(null);
  const [searchName, setSearchName] = useState("");
  const [searchResults, setSearchResults] = useState<RawUser[]>([]);
  const [searched, setSearched] = useState(false);
  const [friendIds, setFriendIds] = useState<string[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [toast, setToast] = useState("");

  const reload = useCallback((id: string) => {
    setFriendIds(getFriends(id));
    setIncoming(getIncomingRequests(id));
    setSentIds(getSentRequestIds(id));
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem("carbon_session");
    if (!raw) { router.replace("/login"); return; }
    const s = JSON.parse(raw);
    setSession(s);
    reload(s.id);
  }, [router, reload]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const handleSearch = () => {
    if (!searchName.trim()) return;
    const results = getAllUsers().filter(
      (u) => u.id !== session?.id && u.name.toLowerCase().includes(searchName.trim().toLowerCase())
    );
    setSearchResults(results);
    setSearched(true);
  };

  const handleSendRequest = (toId: string) => {
    if (!session) return;
    const ok = sendFriendRequest(session.id, session.name, toId);
    if (ok) { reload(session.id); showToast("친구 요청을 보냈어요! 📨"); }
    else showToast("이미 요청을 보냈거나 친구예요.");
  };

  const handleAccept = (fromId: string) => {
    if (!session) return;
    acceptFriendRequest(fromId, session.id);
    reload(session.id);
    showToast("친구가 됐어요! 🎉");
  };

  const handleDecline = (fromId: string) => {
    if (!session) return;
    declineFriendRequest(fromId, session.id);
    reload(session.id);
    showToast("요청을 거절했어요.");
  };

  const handleRemove = (friendId: string) => {
    if (!session) return;
    removeFriend(session.id, friendId);
    reload(session.id);
    showToast("친구를 삭제했어요.");
  };

  if (!session) return null;

  const friendCards = friendIds.map(getFriendCard);

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #f0fdf4 0%, #dcfce7 50%, #ecfdf5 100%)", padding: "24px 16px" }}>
      {toast && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: "#14532d", color: "#fff", borderRadius: 20, padding: "10px 24px", fontSize: 13, fontWeight: 800, zIndex: 100, boxShadow: "0 4px 20px rgba(0,0,0,0.2)", whiteSpace: "nowrap" }}>
          {toast}
        </div>
      )}

      {/* 헤더 */}
      <div style={{ textAlign: "center", marginBottom: 24, position: "relative" }}>
        <button onClick={() => router.push("/")} style={{ position: "absolute", top: 0, left: 0, padding: "6px 14px", borderRadius: 20, border: "1.5px solid #86efac", background: "#fff", color: "#15803d", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>
          ← 홈
        </button>
        <div style={{ fontSize: 52, marginBottom: 6 }}>👥</div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: "#14532d" }}>친구</h1>
        <p style={{ fontSize: 12, color: "#4ade80", marginTop: 4, fontWeight: 700 }}>이름으로 친구를 찾아보세요</p>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* 받은 친구 요청 */}
        {incoming.length > 0 && (
          <div style={{ background: "#fff", borderRadius: 24, padding: "20px", boxShadow: "0 4px 20px rgba(0,0,0,0.07)", border: "2px solid #fde68a" }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#92400e", marginBottom: 12 }}>
              📨 받은 친구 요청 <span style={{ fontSize: 12, color: "#f59e0b", fontWeight: 700 }}>({incoming.length})</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {incoming.map((req) => {
                const card = getFriendCard(req.from);
                return (
                  <div key={req.from} style={{ display: "flex", alignItems: "center", gap: 12, background: "#fffbeb", borderRadius: 16, padding: "12px 14px", border: "1.5px solid #fde68a" }}>
                    <div style={{ width: 44, height: 44, borderRadius: "50%", background: `radial-gradient(circle at 35% 35%, ${card.lvl.color}30, ${card.lvl.color}60)`, border: `2px solid ${card.lvl.color}60`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>
                      {card.lvl.emoji}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 900, color: "#78350f" }}>{req.fromName}</div>
                      <div style={{ fontSize: 11, color: "#d97706", fontWeight: 700 }}>Lv.{card.lvl.level} {card.lvl.name} · ❤️ {card.hp}/100</div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={() => handleAccept(req.from)}
                        style={{ padding: "6px 12px", borderRadius: 10, border: "none", background: "linear-gradient(90deg,#16a34a,#15803d)", color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer" }}
                      >
                        수락
                      </button>
                      <button
                        onClick={() => handleDecline(req.from)}
                        style={{ padding: "6px 12px", borderRadius: 10, border: "2px solid #fca5a5", background: "#fff", color: "#dc2626", fontWeight: 800, fontSize: 12, cursor: "pointer" }}
                      >
                        거절
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 친구 검색 */}
        <div style={{ background: "#fff", borderRadius: 24, padding: "20px", boxShadow: "0 4px 20px rgba(0,0,0,0.07)", border: "2px solid #d1fae5" }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: "#14532d", marginBottom: 12 }}>🔍 친구 검색</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              placeholder="이름을 입력하세요"
              value={searchName}
              onChange={(e) => { setSearchName(e.target.value); setSearched(false); }}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              style={{ flex: 1, padding: "11px 14px", borderRadius: 14, border: "2px solid #d1fae5", fontSize: 14, color: "#14532d", background: "#f0fdf4", outline: "none", fontWeight: 600 }}
            />
            <button
              onClick={handleSearch}
              style={{ padding: "11px 20px", borderRadius: 14, border: "none", background: "linear-gradient(90deg,#16a34a,#15803d)", color: "#fff", fontWeight: 900, fontSize: 13, cursor: "pointer" }}
            >
              검색
            </button>
          </div>

          {searched && (
            <div style={{ marginTop: 14 }}>
              {searchResults.length === 0 ? (
                <div style={{ textAlign: "center", color: "#86efac", fontSize: 13, fontWeight: 700, padding: "12px 0" }}>검색 결과가 없어요 😢</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {searchResults.map((u) => {
                    const isFriend = friendIds.includes(u.id);
                    const isPending = sentIds.includes(u.id);
                    const card = getFriendCard(u.id);
                    return (
                      <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 12, background: "#f0fdf4", borderRadius: 16, padding: "12px 14px", border: "1.5px solid #d1fae5" }}>
                        <div style={{ width: 44, height: 44, borderRadius: "50%", background: `radial-gradient(circle at 35% 35%, ${card.lvl.color}30, ${card.lvl.color}60)`, border: `2px solid ${card.lvl.color}60`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>
                          {card.lvl.emoji}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 900, color: "#14532d" }}>{u.name}</div>
                          <div style={{ fontSize: 11, color: "#6ee7b7", fontWeight: 700 }}>Lv.{card.lvl.level} {card.lvl.name} · ❤️ {card.hp}/100</div>
                        </div>
                        {isFriend ? (
                          <button
                            onClick={() => handleRemove(u.id)}
                            style={{ padding: "6px 12px", borderRadius: 10, border: "2px solid #fca5a5", background: "#fff", color: "#dc2626", fontWeight: 800, fontSize: 12, cursor: "pointer", flexShrink: 0 }}
                          >
                            삭제
                          </button>
                        ) : isPending ? (
                          <div style={{ padding: "6px 12px", borderRadius: 10, border: "2px solid #d1fae5", background: "#f0fdf4", color: "#6ee7b7", fontWeight: 800, fontSize: 12, flexShrink: 0 }}>
                            요청 중…
                          </div>
                        ) : (
                          <button
                            onClick={() => handleSendRequest(u.id)}
                            style={{ padding: "6px 12px", borderRadius: 10, border: "none", background: "linear-gradient(90deg,#16a34a,#15803d)", color: "#fff", fontWeight: 800, fontSize: 12, cursor: "pointer", flexShrink: 0 }}
                          >
                            요청 보내기
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 친구 목록 */}
        <div style={{ background: "#fff", borderRadius: 24, padding: "20px", boxShadow: "0 4px 20px rgba(0,0,0,0.07)", border: "2px solid #d1fae5" }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: "#14532d", marginBottom: 14 }}>
            👥 내 친구 <span style={{ fontSize: 12, color: "#86efac", fontWeight: 700 }}>({friendCards.length}명)</span>
          </div>

          {friendCards.length === 0 ? (
            <div style={{ textAlign: "center", padding: "28px 0", color: "#86efac", fontSize: 13, fontWeight: 700 }}>
              아직 친구가 없어요<br />
              <span style={{ fontSize: 11, color: "#d1fae5" }}>위에서 이름으로 검색해 요청을 보내보세요!</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {friendCards.map((f) => {
                const hpColor = f.hp > 60 ? "#16a34a" : f.hp > 30 ? "#d97706" : "#dc2626";
                const hpBg = f.hp > 60 ? "linear-gradient(90deg,#4ade80,#16a34a)" : f.hp > 30 ? "linear-gradient(90deg,#fbbf24,#f97316)" : "linear-gradient(90deg,#f87171,#dc2626)";
                return (
                  <div key={f.id} style={{ background: "#f0fdf4", borderRadius: 18, padding: "14px 16px", border: "1.5px solid #d1fae5" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                      <div style={{ flexShrink: 0 }}>
                        <div style={{ width: 50, height: 50, borderRadius: "50%", background: `radial-gradient(circle at 35% 35%, ${f.lvl.color}30, ${f.lvl.color}60)`, border: `2px solid ${f.lvl.color}80`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26 }}>
                          {f.lvl.emoji}
                        </div>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 900, color: "#14532d" }}>{f.name}</div>
                        <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
                          <span style={{ fontSize: 11, fontWeight: 800, color: f.lvl.color, background: `${f.lvl.color}18`, borderRadius: 8, padding: "1px 8px" }}>Lv.{f.lvl.level} {f.lvl.name}</span>
                          <span style={{ fontSize: 11, fontWeight: 800, color: "#15803d" }}>⭐ {f.pts}p</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemove(f.id)}
                        style={{ padding: "5px 12px", borderRadius: 10, border: "2px solid #fca5a5", background: "#fff", color: "#dc2626", fontWeight: 800, fontSize: 11, cursor: "pointer", flexShrink: 0 }}
                      >
                        삭제
                      </button>
                    </div>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 800, marginBottom: 4 }}>
                        <span style={{ color: "#dc2626" }}>❤️ HP</span>
                        <span style={{ color: hpColor }}>{f.hp} / 100</span>
                      </div>
                      <div style={{ background: "#fecaca", borderRadius: 99, height: 7, overflow: "hidden" }}>
                        <div style={{ height: "100%", borderRadius: 99, width: `${f.hp}%`, background: hpBg, transition: "width 0.6s ease" }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
