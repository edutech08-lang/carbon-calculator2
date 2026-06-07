export type EmissionRecord = { id: string; name: string; total: number };
export type EcoRecord = { id: string; name: string; points: number };
export type InventoryRecord = { id: string; items: string[] };
export type HpRecord = { id: string; hp: number };
export type FriendRecord = { id: string; friends: string[] };

export function getEmissions(): EmissionRecord[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem("carbon_emissions");
  return raw ? JSON.parse(raw) : [];
}

export function getEcoRecords(): EcoRecord[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem("carbon_eco_points");
  return raw ? JSON.parse(raw) : [];
}

export function getUserEcoPoints(userId: string): number {
  return getEcoRecords().find((r) => r.id === userId)?.points ?? 0;
}

export function addEcoPoints(userId: string, userName: string, pts: number): number {
  const records = getEcoRecords();
  const idx = records.findIndex((r) => r.id === userId);
  if (idx >= 0) {
    records[idx].points += pts;
    records[idx].name = userName;
  } else {
    records.push({ id: userId, name: userName, points: pts });
  }
  localStorage.setItem("carbon_eco_points", JSON.stringify(records));
  return records.find((r) => r.id === userId)!.points;
}

export function spendEcoPoints(userId: string, pts: number): boolean {
  const records = getEcoRecords();
  const idx = records.findIndex((r) => r.id === userId);
  if (idx < 0 || records[idx].points < pts) return false;
  records[idx].points -= pts;
  localStorage.setItem("carbon_eco_points", JSON.stringify(records));
  return true;
}

export function getInventory(userId: string): string[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem("carbon_inventory");
  if (!raw) return [];
  const records: InventoryRecord[] = JSON.parse(raw);
  return records.find((r) => r.id === userId)?.items ?? [];
}

export function addToInventory(userId: string, itemId: string): void {
  const raw = localStorage.getItem("carbon_inventory");
  const records: InventoryRecord[] = raw ? JSON.parse(raw) : [];
  const idx = records.findIndex((r) => r.id === userId);
  if (idx >= 0) {
    if (!records[idx].items.includes(itemId)) records[idx].items.push(itemId);
  } else {
    records.push({ id: userId, items: [itemId] });
  }
  localStorage.setItem("carbon_inventory", JSON.stringify(records));
}

// HP 시스템 (0~100, 기본값 100)
export function getHp(userId: string): number {
  if (typeof window === "undefined") return 100;
  const raw = localStorage.getItem("carbon_hp");
  if (!raw) return 100;
  const records: HpRecord[] = JSON.parse(raw);
  return records.find((r) => r.id === userId)?.hp ?? 100;
}

export function setHp(userId: string, hp: number): number {
  const clamped = Math.max(0, Math.min(100, hp));
  const raw = localStorage.getItem("carbon_hp");
  const records: HpRecord[] = raw ? JSON.parse(raw) : [];
  const idx = records.findIndex((r) => r.id === userId);
  if (idx >= 0) records[idx].hp = clamped;
  else records.push({ id: userId, hp: clamped });
  localStorage.setItem("carbon_hp", JSON.stringify(records));
  return clamped;
}

export function modifyHp(userId: string, delta: number): number {
  return setHp(userId, getHp(userId) + delta);
}

// 탄소 랭킹 보상 (하루 1회)
const RANKING_REWARDS = [30, 20, 10];

export function claimRankingRewards(): { name: string; pts: number }[] | null {
  if (typeof window === "undefined") return null;
  const today = todayStr();
  if (localStorage.getItem("carbon_ranking_rewarded") === today) return null; // 오늘 이미 지급

  const sorted = getEmissions().slice().sort((a, b) => a.total - b.total);
  if (sorted.length === 0) return null;

  const rewarded: { name: string; pts: number }[] = [];
  sorted.slice(0, 3).forEach((rec, i) => {
    const pts = RANKING_REWARDS[i];
    addEcoPoints(rec.id, rec.name, pts);
    rewarded.push({ name: rec.name, pts });
  });

  localStorage.setItem("carbon_ranking_rewarded", today);
  return rewarded;
}

// 일일 배출량 시스템
export type DailyRecord = { id: string; date: string; total: number };

function todayStr() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

export function getDailyEmission(userId: string): number {
  if (typeof window === "undefined") return 0;
  const raw = localStorage.getItem("carbon_daily_emissions");
  const records: DailyRecord[] = raw ? JSON.parse(raw) : [];
  const today = todayStr();
  return records.find((r) => r.id === userId && r.date === today)?.total ?? 0;
}

export function addDailyEmission(userId: string, kg: number): number {
  const raw = localStorage.getItem("carbon_daily_emissions");
  const records: DailyRecord[] = raw ? JSON.parse(raw) : [];
  const today = todayStr();
  const idx = records.findIndex((r) => r.id === userId && r.date === today);
  if (idx >= 0) {
    records[idx].total += kg;
  } else {
    records.push({ id: userId, date: today, total: kg });
  }
  localStorage.setItem("carbon_daily_emissions", JSON.stringify(records));
  return records.find((r) => r.id === userId && r.date === today)!.total;
}

// 자정(24시) 일일 정산 보상
// 하루가 끝났을 때(=오늘 이전의 날) 그날 탄소 배출량 합이 15kg 미만이면 50p 지급.
// 클라이언트 앱이라 자정에 직접 실행되지 못한 날은 다음 접속 시 소급 정산한다.
export const DAILY_REWARD_TARGET_KG = 15;
export const DAILY_REWARD_POINTS = 50;

type SettledRecord = { id: string; date: string };

export function settleDailyRewards(userId: string, userName: string): { date: string; pts: number }[] {
  if (typeof window === "undefined") return [];
  const today = todayStr();

  const dailyRaw = localStorage.getItem("carbon_daily_emissions");
  const daily: DailyRecord[] = dailyRaw ? JSON.parse(dailyRaw) : [];

  const settledRaw = localStorage.getItem("carbon_daily_reward_settled");
  const settled: SettledRecord[] = settledRaw ? JSON.parse(settledRaw) : [];

  const granted: { date: string; pts: number }[] = [];
  for (const rec of daily) {
    if (rec.id !== userId) continue;
    if (rec.date >= today) continue; // 오늘은 아직 진행 중 → 자정이 지나야 정산
    if (settled.some((s) => s.id === userId && s.date === rec.date)) continue; // 이미 정산됨

    if (rec.total < DAILY_REWARD_TARGET_KG) {
      addEcoPoints(userId, userName, DAILY_REWARD_POINTS);
      granted.push({ date: rec.date, pts: DAILY_REWARD_POINTS });
    }
    settled.push({ id: userId, date: rec.date }); // 지급 여부와 무관하게 정산 완료 기록
  }
  localStorage.setItem("carbon_daily_reward_settled", JSON.stringify(settled));
  return granted;
}

// 다음 자정까지 남은 밀리초 (앱을 켜둔 채 자정을 넘기면 정산 트리거용)
export function msUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now.getTime();
}

// 친구 시스템
export function getFriends(userId: string): string[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem("carbon_friends");
  if (!raw) return [];
  const records: FriendRecord[] = JSON.parse(raw);
  return records.find((r) => r.id === userId)?.friends ?? [];
}

function _addFriendOne(userId: string, friendId: string): void {
  const raw = localStorage.getItem("carbon_friends");
  const records: FriendRecord[] = raw ? JSON.parse(raw) : [];
  const idx = records.findIndex((r) => r.id === userId);
  if (idx >= 0) {
    if (!records[idx].friends.includes(friendId)) records[idx].friends.push(friendId);
  } else {
    records.push({ id: userId, friends: [friendId] });
  }
  localStorage.setItem("carbon_friends", JSON.stringify(records));
}

export function removeFriend(userId: string, friendId: string): void {
  const raw = localStorage.getItem("carbon_friends");
  if (!raw) return;
  const records: FriendRecord[] = JSON.parse(raw);
  const idx = records.findIndex((r) => r.id === userId);
  if (idx >= 0) {
    records[idx].friends = records[idx].friends.filter((f) => f !== friendId);
    localStorage.setItem("carbon_friends", JSON.stringify(records));
  }
}

// 친구 요청 시스템
export type FriendRequest = { from: string; fromName: string; to: string };

function _getRequests(): FriendRequest[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem("carbon_friend_requests");
  return raw ? JSON.parse(raw) : [];
}

function _saveRequests(reqs: FriendRequest[]): void {
  localStorage.setItem("carbon_friend_requests", JSON.stringify(reqs));
}

export function sendFriendRequest(fromId: string, fromName: string, toId: string): boolean {
  const reqs = _getRequests();
  const alreadyExists = reqs.some((r) => r.from === fromId && r.to === toId);
  const alreadyFriend = getFriends(fromId).includes(toId);
  if (alreadyExists || alreadyFriend) return false;
  reqs.push({ from: fromId, fromName, to: toId });
  _saveRequests(reqs);
  return true;
}

export function getIncomingRequests(userId: string): FriendRequest[] {
  return _getRequests().filter((r) => r.to === userId);
}

export function getSentRequestIds(userId: string): string[] {
  return _getRequests().filter((r) => r.from === userId).map((r) => r.to);
}

export function acceptFriendRequest(fromId: string, toId: string): void {
  const reqs = _getRequests().filter((r) => !(r.from === fromId && r.to === toId));
  _saveRequests(reqs);
  _addFriendOne(fromId, toId);
  _addFriendOne(toId, fromId);
}

export function declineFriendRequest(fromId: string, toId: string): void {
  _saveRequests(_getRequests().filter((r) => !(r.from === fromId && r.to === toId)));
}

// HP 기반 지구 캐릭터 상태 (홈 화면과 동일한 기준)
export function getEarthState(hp: number) {
  if (hp > 75) return { image: "/earth-character.png", text: "건강한 지구", color: "#16a34a" };
  if (hp > 50) return { image: "/earth-cry.png", text: "우는 지구", color: "#2563eb" };
  if (hp > 25) return { image: "/earth-sad.png", text: "아픈 지구", color: "#d97706" };
  return { image: "/earth-dead.png", text: "위험한 지구", color: "#dc2626" };
}

export function resetUserData(userId: string, userName: string): void {
  setHp(userId, 100);

  const ecoRecords = getEcoRecords();
  const ecoIdx = ecoRecords.findIndex((r) => r.id === userId);
  if (ecoIdx >= 0) ecoRecords[ecoIdx].points = 0;
  else ecoRecords.push({ id: userId, name: userName, points: 0 });
  localStorage.setItem("carbon_eco_points", JSON.stringify(ecoRecords));

  const emissions = getEmissions();
  const emIdx = emissions.findIndex((r) => r.id === userId);
  if (emIdx >= 0) emissions[emIdx].total = 0;
  localStorage.setItem("carbon_emissions", JSON.stringify(emissions));

  const raw = localStorage.getItem("carbon_daily_emissions");
  const daily: DailyRecord[] = raw ? JSON.parse(raw) : [];
  localStorage.setItem("carbon_daily_emissions", JSON.stringify(daily.filter((r) => r.id !== userId)));
}

export const SHOP_ITEMS = [
  { id: "tree",    emoji: "🌳", name: "나무 심기",              price: 70,  hpEffect: 20,  desc: "지구에 나무를 한 그루 심어요. 탄소를 흡수해요!" },
  { id: "recycle", emoji: "♻️", name: "분리수거하기",            price: 100, hpEffect: 30,  desc: "열심히 분리수거해서 환경을 지켜요!" },
  { id: "trash",   emoji: "🗑️", name: "다른 세계에 쓰레기 버리기", price: 180, hpEffect: -20, desc: "...우리 세계 문제는 해결됐어요. 다른 세계는 모르겠어요." },
  { id: "factory", emoji: "🏭", name: "다른 세계에 공장 세우기",   price: 300, hpEffect: -40, desc: "탄소는 다른 차원으로! 이 세계만큼은 안전해요. (아마도)" },
];
