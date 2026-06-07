"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getUserEcoPoints, spendEcoPoints, getInventory, addToInventory, getEarthState, getHp, modifyHp, getFriends, SHOP_ITEMS } from "../lib/eco";

type FriendInfo = { id: string; name: string; hp: number };

function loadFriendInfos(userId: string): FriendInfo[] {
  const ids = getFriends(userId);
  const raw = localStorage.getItem("carbon_users");
  const users: { id: string; name: string }[] = raw ? JSON.parse(raw) : [];
  return ids.map((fid) => ({
    id: fid,
    name: users.find((u) => u.id === fid)?.name ?? fid,
    hp: getHp(fid),
  }));
}

export default function ShopPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [points, setPoints] = useState(0);
  const [hp, setHpState] = useState(100);
  const [inventory, setInventoryState] = useState<string[]>([]);
  const [toast, setToast] = useState("");

  // 친구 선택 모달
  const [pendingItem, setPendingItem] = useState<typeof SHOP_ITEMS[number] | null>(null);
  const [friends, setFriends] = useState<FriendInfo[]>([]);

  // 구매 확인 모달
  const [confirmItem, setConfirmItem] = useState<typeof SHOP_ITEMS[number] | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("carbon_session");
    if (!raw) { router.replace("/login"); return; }
    const parsed = JSON.parse(raw);
    setUserId(parsed.id);
    setUserName(parsed.name);
    setPoints(getUserEcoPoints(parsed.id));
    setHpState(getHp(parsed.id));
    setInventoryState(getInventory(parsed.id));
    setFriends(loadFriendInfos(parsed.id));
  }, [router]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  // 확인창에서 "확인" 누르면 실제 구매 진행
  const handleConfirmPurchase = () => {
    if (!confirmItem) return;
    const item = confirmItem;
    setConfirmItem(null);
    if (item.hpEffect < 0) {
      // 공격 아이템 → 친구 선택 모달로
      setPendingItem(item);
    } else {
      handleUseSelf(item.id, item.price, item.hpEffect);
    }
  };

  // 자신에게 사용 (회복 아이템)
  const handleUseSelf = (itemId: string, price: number, hpEffect: number) => {
    if (points < price) { showToast("포인트가 부족해요! 계산기나 미니게임으로 획득하세요."); return; }
    const ok = spendEcoPoints(userId, price);
    if (!ok) { showToast("사용 실패. 다시 시도해주세요."); return; }
    addToInventory(userId, itemId);
    const newHp = modifyHp(userId, hpEffect);
    setHpState(newHp);
    setPoints((p) => p - price);
    setInventoryState(getInventory(userId));
    showToast(`❤️ 회복! HP +${hpEffect} → ${newHp}/100`);
  };

  // 친구에게 사용 (공격 아이템) — 친구 선택 후 호출
  const handleUseOnFriend = (friend: FriendInfo) => {
    if (!pendingItem) return;
    const { id: itemId, price, hpEffect } = pendingItem;
    if (points < price) { setPendingItem(null); showToast("포인트가 부족해요!"); return; }
    const ok = spendEcoPoints(userId, price);
    if (!ok) { setPendingItem(null); showToast("사용 실패. 다시 시도해주세요."); return; }
    addToInventory(userId, itemId);
    const newFriendHp = modifyHp(friend.id, hpEffect);
    setPoints((p) => p - price);
    setInventoryState(getInventory(userId));
    // 친구 HP 목록 갱신
    setFriends((prev) => prev.map((f) => f.id === friend.id ? { ...f, hp: newFriendHp } : f));
    setPendingItem(null);
    showToast(`💔 ${friend.name}에게 ${hpEffect}HP 공격! (${newFriendHp}/100 남음)`);
  };

  const earth = getEarthState(hp);
  const hpBarColor = hp > 60 ? "linear-gradient(90deg,#4ade80,#16a34a)" : hp > 30 ? "linear-gradient(90deg,#fbbf24,#f97316)" : "linear-gradient(90deg,#f87171,#dc2626)";
  const hpTextColor = hp > 60 ? "#15803d" : hp > 30 ? "#d97706" : "#dc2626";

  return (
    <main style={{ minHeight: "100vh", background: "linear-gradient(160deg, #fffbeb 0%, #fef3c7 50%, #fef9c3 100%)", padding: "24px 16px" }}>

      {/* 토스트 */}
      {toast && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: "#14532d", color: "#fff", borderRadius: 20, padding: "10px 24px", fontSize: 13, fontWeight: 800, zIndex: 200, boxShadow: "0 4px 20px rgba(0,0,0,0.2)", whiteSpace: "nowrap" }}>
          {toast}
        </div>
      )}

      {/* 구매 확인 모달 */}
      {confirmItem && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 160, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}
          onClick={() => setConfirmItem(null)}
        >
          <div
            style={{ background: "#fff", borderRadius: 28, padding: "28px 24px", width: "100%", maxWidth: 340, boxShadow: "0 20px 60px rgba(0,0,0,0.3)", textAlign: "center" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ marginBottom: 10, display: "flex", justifyContent: "center", height: 64, alignItems: "center" }}>
              {confirmItem.id === "tree" || confirmItem.id === "trash" || confirmItem.id === "factory" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={confirmItem.id === "tree" ? "/shop-tree.png" : confirmItem.id === "trash" ? "/shop-trash.png" : "/shop-factory.png"}
                  alt={confirmItem.name}
                  style={{ width: 64, height: 64, objectFit: "contain" }}
                />
              ) : (
                <span style={{ fontSize: 56 }}>{confirmItem.emoji}</span>
              )}
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: "#78350f", marginBottom: 6 }}>진심이십니까?</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#92400e", marginBottom: 4 }}>
              {confirmItem.name} · <span style={{ color: "#d97706" }}>⭐ {confirmItem.price}p</span>
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, color: confirmItem.hpEffect > 0 ? "#16a34a" : "#dc2626", marginBottom: 20 }}>
              {confirmItem.hpEffect > 0 ? `❤️ HP +${confirmItem.hpEffect} 회복` : `💔 친구 HP ${confirmItem.hpEffect} 공격`}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setConfirmItem(null)}
                style={{ flex: 1, padding: "13px 0", borderRadius: 14, border: "2px solid #fde68a", background: "#fffbeb", color: "#92400e", fontWeight: 800, fontSize: 14, cursor: "pointer" }}
              >
                취소
              </button>
              <button
                onClick={handleConfirmPurchase}
                style={{ flex: 1, padding: "13px 0", borderRadius: 14, border: "none", background: "linear-gradient(90deg,#f59e0b,#d97706)", color: "#fff", fontWeight: 900, fontSize: 14, cursor: "pointer", boxShadow: "0 4px 14px rgba(217,119,6,0.4)" }}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 친구 선택 모달 */}
      {pendingItem && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 150, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}
          onClick={() => setPendingItem(null)}
        >
          <div
            style={{ background: "#fff", borderRadius: 28, padding: "24px 20px", width: "100%", maxWidth: 380, boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: "center", marginBottom: 18 }}>
              <div style={{ fontSize: 40, marginBottom: 6 }}>{pendingItem.emoji}</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#78350f" }}>{pendingItem.name}</div>
              <div style={{ fontSize: 12, color: "#dc2626", fontWeight: 800, marginTop: 4 }}>💔 {pendingItem.hpEffect}HP — 공격할 친구를 선택하세요</div>
            </div>

            {friends.length === 0 ? (
              <div style={{ textAlign: "center", padding: "20px 0", color: "#86efac", fontSize: 13, fontWeight: 700 }}>
                친구가 없어요 😢<br />
                <span style={{ fontSize: 11, color: "#d1fae5" }}>친구 페이지에서 먼저 친구를 추가해보세요!</span>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                {friends.map((f) => {
                  const fHpColor = f.hp > 60 ? "#16a34a" : f.hp > 30 ? "#d97706" : "#dc2626";
                  const fHpBg = f.hp > 60 ? "linear-gradient(90deg,#4ade80,#16a34a)" : f.hp > 30 ? "linear-gradient(90deg,#fbbf24,#f97316)" : "linear-gradient(90deg,#f87171,#dc2626)";
                  return (
                    <button
                      key={f.id}
                      onClick={() => handleUseOnFriend(f)}
                      style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 16, border: "2px solid #fecaca", background: "#fff9f9", cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = "#fee2e2"; e.currentTarget.style.borderColor = "#f87171"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = "#fff9f9"; e.currentTarget.style.borderColor = "#fecaca"; }}
                    >
                      <div style={{ fontSize: 28, flexShrink: 0 }}>😈</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 900, color: "#78350f", marginBottom: 4 }}>{f.name}</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div style={{ flex: 1, background: "#fecaca", borderRadius: 99, height: 6, overflow: "hidden" }}>
                            <div style={{ height: "100%", borderRadius: 99, width: `${f.hp}%`, background: fHpBg }} />
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 900, color: fHpColor, flexShrink: 0 }}>{f.hp}/100</span>
                        </div>
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 900, color: "#dc2626", background: "#fee2e2", borderRadius: 8, padding: "3px 8px", flexShrink: 0 }}>
                        → {Math.max(0, f.hp + pendingItem.hpEffect)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              onClick={() => setPendingItem(null)}
              style={{ width: "100%", padding: "12px 0", borderRadius: 14, border: "2px solid #d1fae5", background: "#f0fdf4", color: "#15803d", fontWeight: 800, fontSize: 13, cursor: "pointer" }}
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* 헤더 */}
      <div style={{ textAlign: "center", marginBottom: 24, position: "relative" }}>
        <button onClick={() => router.push("/")} style={{ position: "absolute", top: 0, left: 0, padding: "6px 14px", borderRadius: 20, border: "1.5px solid #fcd34d", background: "#fff", color: "#92400e", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>
          ← 홈
        </button>
        <div style={{ position: "absolute", top: 0, right: 0, display: "flex", gap: 6 }}>
          <div style={{ background: "#fee2e2", borderRadius: 20, padding: "4px 12px" }}>
            <span style={{ fontSize: 12, fontWeight: 900, color: hpTextColor }}>❤️ {hp}/100</span>
          </div>
          <div style={{ background: "#fef3c7", borderRadius: 20, padding: "4px 12px" }}>
            <span style={{ fontSize: 12, fontWeight: 900, color: "#d97706" }}>⭐ {points}p</span>
          </div>
        </div>
        <div style={{ fontSize: 52, marginBottom: 6 }}>🏪</div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: "#78350f", letterSpacing: "-0.5px" }}>에코 상점</h1>
        <p style={{ fontSize: 12, color: "#f59e0b", marginTop: 4, fontWeight: 700 }}>아이템을 사용해 HP를 조절하고 캐릭터를 꾸며보세요!</p>
      </div>

      <div style={{ maxWidth: 520, margin: "0 auto" }}>

        {/* 미리보기 + HP */}
        <div style={{ background: "#fff", borderRadius: 24, padding: "20px", boxShadow: "0 4px 20px rgba(0,0,0,0.07)", border: "2px solid #fde68a", marginBottom: 20, textAlign: "center" }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: "#f59e0b", marginBottom: 12, letterSpacing: "1px" }}>캐릭터 미리보기</div>
          <div style={{ position: "relative", display: "inline-block", marginBottom: 10 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={earth.image} alt={earth.text} style={{ width: 90, height: 90, objectFit: "contain", margin: "0 auto", display: "block" }} />
          </div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#78350f", marginBottom: 12 }}>
            {userName}님
          </div>
          <div style={{ padding: "0 8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 800, marginBottom: 5 }}>
              <span style={{ color: hpTextColor }}>❤️ HP</span>
              <span style={{ color: hpTextColor }}>{hp} / 100</span>
            </div>
            <div style={{ background: "#fecaca", borderRadius: 99, height: 10, overflow: "hidden" }}>
              <div style={{ height: "100%", borderRadius: 99, width: `${hp}%`, background: hpBarColor, transition: "width 0.6s ease" }} />
            </div>
          </div>
        </div>

        {/* 상품 목록 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {SHOP_ITEMS.map((item) => {
            const owned = inventory.includes(item.id);
            const canBuy = points >= item.price;
            const isHeal = item.hpEffect > 0;
            const isAttack = item.hpEffect < 0;

            return (
              <div key={item.id} style={{ background: "#fff", borderRadius: 20, padding: "16px 18px", boxShadow: "0 4px 16px rgba(0,0,0,0.06)", border: `2px solid ${owned ? "#fde68a" : "#fef3c7"}` }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                  <div style={{ width: 52, height: 52, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {item.id === "tree" || item.id === "trash" || item.id === "factory" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.id === "tree" ? "/shop-tree.png" : item.id === "trash" ? "/shop-trash.png" : "/shop-factory.png"}
                        alt={item.name}
                        style={{ width: 52, height: 52, objectFit: "contain" }}
                      />
                    ) : (
                      <span style={{ fontSize: 44 }}>{item.emoji}</span>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3, flexWrap: "wrap" }}>
                      <div style={{ fontSize: 14, fontWeight: 900, color: "#78350f" }}>{item.name}</div>
                      <div style={{ fontSize: 11, fontWeight: 900, color: isHeal ? "#16a34a" : "#dc2626", background: isHeal ? "#dcfce7" : "#fee2e2", borderRadius: 8, padding: "2px 8px", flexShrink: 0 }}>
                        {isHeal ? `❤️ +${item.hpEffect}` : `💔 ${item.hpEffect}`}
                      </div>
                      {isAttack && (
                        <div style={{ fontSize: 10, fontWeight: 800, color: "#9ca3af", background: "#f3f4f6", borderRadius: 8, padding: "2px 8px", flexShrink: 0 }}>
                          👥 친구 대상
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: "#d97706", fontWeight: 600, marginBottom: 10, lineHeight: 1.4 }}>{item.desc}</div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        onClick={() => {
                          if (!canBuy) { showToast("포인트가 부족해요!"); return; }
                          setConfirmItem(item);
                        }}
                        disabled={!canBuy}
                        style={{
                          padding: "6px 14px", borderRadius: 10, border: "none",
                          background: canBuy
                            ? isAttack
                              ? "linear-gradient(90deg,#dc2626,#b91c1c)"
                              : "linear-gradient(90deg,#f59e0b,#d97706)"
                            : "#e5e7eb",
                          color: canBuy ? "#fff" : "#9ca3af",
                          fontWeight: 800, fontSize: 12,
                          cursor: canBuy ? "pointer" : "not-allowed",
                          transition: "all 0.2s",
                        }}
                      >
                        {isAttack ? `💀 ${item.price}p 공격` : `⭐ ${item.price}p 사용`}
                      </button>

                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 포인트 안내 */}
        <div style={{ marginTop: 20, background: "#fff", borderRadius: 20, padding: "16px 20px", border: "2px solid #fde68a", textAlign: "center" }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#92400e", marginBottom: 8 }}>💡 에코포인트 획득 방법</div>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1, background: "#fffbeb", borderRadius: 12, padding: "10px 8px" }}>
              <div style={{ fontSize: 18, marginBottom: 4 }}>🏆</div>
              <div style={{ fontSize: 10, fontWeight: 800, color: "#d97706" }}>랭킹 순위권</div>
              <div style={{ fontSize: 11, fontWeight: 900, color: "#92400e" }}>1위 +30p</div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#b45309" }}>2위 +20p / 3위 +10p</div>
            </div>
            <div style={{ flex: 1, background: "#fffbeb", borderRadius: 12, padding: "10px 8px" }}>
              <div style={{ fontSize: 18, marginBottom: 4 }}>🌿</div>
              <div style={{ fontSize: 10, fontWeight: 800, color: "#d97706" }}>15kg/day 이하</div>
              <div style={{ fontSize: 11, fontWeight: 900, color: "#92400e" }}>+20p</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
