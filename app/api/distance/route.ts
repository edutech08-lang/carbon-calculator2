import { NextRequest, NextResponse } from "next/server";

const CLIENT_ID = process.env.NAVER_CLIENT_ID ?? "";
const CLIENT_SECRET = process.env.NAVER_CLIENT_SECRET ?? "";

const NAVER_HEADERS = {
  "X-NCP-APIGW-API-KEY-ID": CLIENT_ID,
  "X-NCP-APIGW-API-KEY": CLIENT_SECRET,
};

async function geocode(query: string): Promise<{ lng: string; lat: string; roadAddress: string }> {
  const res = await fetch(
    `https://naveropenapi.apigw.ntruss.com/map-geocode/v2/geocode?query=${encodeURIComponent(query)}`,
    { headers: NAVER_HEADERS }
  );
  if (!res.ok) throw new Error("지오코딩 API 오류");
  const data = await res.json();
  const addr = data.addresses?.[0];
  if (!addr) throw new Error(`주소를 찾을 수 없어요: "${query}"`);
  return { lng: addr.x, lat: addr.y, roadAddress: addr.roadAddress || addr.jibunAddress || query };
}

function isValidAscii(str: string) {
  return /^[\x00-\x7F]+$/.test(str);
}

export async function GET(request: NextRequest) {
  if (!CLIENT_ID || !CLIENT_SECRET || !isValidAscii(CLIENT_ID) || !isValidAscii(CLIENT_SECRET)) {
    return NextResponse.json(
      { error: ".env.local 파일에 실제 네이버 API 키를 입력해주세요." },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start")?.trim();
  const goal = searchParams.get("goal")?.trim();

  if (!start || !goal) {
    return NextResponse.json({ error: "출발지와 도착지를 입력해주세요." }, { status: 400 });
  }

  try {
    const [startCoord, goalCoord] = await Promise.all([geocode(start), geocode(goal)]);

    const dirRes = await fetch(
      `https://naveropenapi.apigw.ntruss.com/map-direction/v1/driving` +
        `?start=${startCoord.lng},${startCoord.lat}` +
        `&goal=${goalCoord.lng},${goalCoord.lat}` +
        `&option=trafast`,
      { headers: NAVER_HEADERS }
    );
    if (!dirRes.ok) throw new Error("길찾기 API 오류");
    const dirData = await dirRes.json();

    if (dirData.code !== 0) {
      throw new Error(dirData.message || "경로를 찾을 수 없어요.");
    }

    const distanceM: number = dirData.route?.trafast?.[0]?.summary?.distance;
    if (!distanceM) throw new Error("거리 정보를 가져올 수 없어요.");

    const distanceKm = Math.round(distanceM / 100) / 10;

    return NextResponse.json({
      distanceKm,
      startAddress: startCoord.roadAddress,
      goalAddress: goalCoord.roadAddress,
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "알 수 없는 오류가 발생했어요." },
      { status: 500 }
    );
  }
}
