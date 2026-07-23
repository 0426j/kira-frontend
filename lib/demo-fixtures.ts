/**
 * lib/demo-fixtures.ts — 데모 모드 전용 가짜 백엔드 응답.
 *
 * NEXT_PUBLIC_DEMO_MODE=1 이면 lib/api.ts 의 request() 가 실제 백엔드(/api → EC2) 대신
 * 이 모듈의 데이터를 반환한다. 덕분에 백엔드·DB·AWS 없이 프론트만 Vercel 에 띄워도
 * 로그인 → 대시보드 → 공급망 지도까지 클릭 가능한 데모가 된다.
 *
 * 주의: 반환값은 실제 백엔드처럼 snake_case 로 둔다. request() 가 snakeToCamel 로 변환
 * (raw:true 호출만 원본 유지)하므로, 화면 코드는 실제 응답과 동일하게 동작한다.
 */

export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "1";
}

// 데모 세션(원청 admin) 토큰 — getToken() 이 데모 모드에서 이 값을 반환해 "로그인됨"으로 취급.
export const DEMO_TOKEN = "demo-token";

// ── 대시보드 KPI (숫자만이라 안전) ──────────────────────────
const dashboardKpis = {
  total_batches: 42,
  processing_batches: 5,
  hitl_wait_batches: 3,
  completed_batches: 30,
  rejected_batches: 4,
  compliance_pass_rate: 0.86,
  avg_confidence_score: 0.91,
};

const supplierStats = {
  total_count: 18,
  verified_count: 11,
  high_risk_count: 3,
  incomplete_count: 4,
  average_completeness: 0.78,
};

// ── 규제 판정 결과 — 신장(UFLPA) 위반 케이스를 전면에 (지오리스크 = 담당 영역 showcase) ──
const regulationResults = [
  {
    result_id: "demo-r1",
    material: "흑연(음극재)",
    supplier_id: "demo-s1",
    supplier_name: "(주)신장메탈",
    regulation: "UFLPA",
    verdict: "violation",
    confidence: 0.94,
    needs_human_review: true,
    hitl_reason: "geographical_risk",
    supplier_risk_level: "critical",
    nearest_due_date: null,
    evidence: ["공장 좌표가 신장 위구르 자치구 경계 내부(ST_Within)로 판정됨"],
    cited_clauses: ["UFLPA"],
    reasoning_text: "공장 좌표가 신장 폴리곤 내부(PostGIS ST_Within)로 판정 — UFLPA 강제노동 추정 대상.",
  },
  {
    result_id: "demo-r2",
    material: "리튬",
    supplier_id: "demo-s2",
    supplier_name: "K-Cathode",
    regulation: "EU Battery",
    verdict: "passed",
    confidence: 0.88,
    needs_human_review: false,
    hitl_reason: null,
    supplier_risk_level: "low",
    nearest_due_date: null,
    evidence: [],
    cited_clauses: ["EU 2023/1542"],
    reasoning_text: null,
  },
];

const suppliers = [
  { supplier_id: "demo-s1", company_name: "(주)신장메탈", provider_type: "miner", status: "supplier_violation", risk_level: "critical" },
  { supplier_id: "demo-s2", company_name: "K-Cathode", provider_type: "manufacturer", status: "supplier_verified", risk_level: "low" },
  { supplier_id: "demo-s3", company_name: "GreenRecycle", provider_type: "recycler", status: "supplier_review", risk_level: "medium" },
];

// 경로(쿼리 제거) → 가짜 응답. 매칭 안 되면 resolveDemo 의 폴백.
const FIXTURES: Record<string, unknown> = {
  "/dashboard/kpis": dashboardKpis,
  "/dashboard/supplier-stats": supplierStats,
  "/regulation/materials/regulation-results": regulationResults,
  "/suppliers": suppliers,
  "/hitl/queue": [],
  "/actions": [],
  "/actions/mine": [],
  "/submissions": [],
  "/data-requests": [],
  "/data-requests/ai-extractions": [],
};

// ── 지오코딩(공장·광산 위치 픽커) 데모 ─────────────────────────────
//   시연 시나리오(신장 위반 케이스 등)는 canned 로 즉시 응답하고, 그 외 임의 주소는
//   Nominatim 공개 API를 브라우저에서 직접 호출해 실제로 동작하게 한다(백엔드 osm_geocode.py와
//   동일한 파싱·is_xinjiang 판정 로직 — 무료·CORS 허용·계정 불필요라 클라이언트 호출이 가능).
//   지도 타일(OSM)은 원래도 클라이언트가 직접 받으므로 배경은 항상 뜸.
//   응답은 실제 백엔드처럼 snake_case — request() 가 snakeToCamel 로 변환한다.
const DEMO_PLACES = [
  { aliases: ["우루무치", "urumqi", "우룸치"], lat: 43.8256, lon: 87.6168, display_name: "우루무치시, 신장 위구르 자치구, 중국", admin: "신장 위구르 자치구", country_code: "CN", is_xinjiang: true },
  { aliases: ["카슈가르", "카스", "kashgar", "kashi"], lat: 39.4704, lon: 75.9898, display_name: "카슈가르시, 신장 위구르 자치구, 중국", admin: "신장 위구르 자치구", country_code: "CN", is_xinjiang: true },
  { aliases: ["청주", "cheongju"], lat: 36.6424, lon: 127.489, display_name: "충청북도 청주시, 대한민국", admin: "충청북도", country_code: "KR", is_xinjiang: false },
  { aliases: ["콜웨지", "kolwezi"], lat: -10.7167, lon: 25.4667, display_name: "콜웨지, 루알라바주, 콩고민주공화국", admin: "루알라바주", country_code: "CD", is_xinjiang: false },
  { aliases: ["지시", "헤이룽장", "흑룡강", "heilongjiang", "jixi"], lat: 45.2953, lon: 130.9694, display_name: "지시시, 헤이룽장성, 중국", admin: "헤이룽장성", country_code: "CN", is_xinjiang: false },
];
// 신장 위구르 자치구 대략 바운딩박스 — 역지오코딩(지도 클릭) 시 이 안이면 UFLPA 신호를 붙인다.
function inXinjiang(lat: number, lon: number): boolean {
  return lat >= 34.3 && lat <= 49.2 && lon >= 73.5 && lon <= 96.4;
}
// 공개 Nominatim — backend/infrastructure/osm_geocode.py 와 동일 소스/파싱을 클라이언트에서 재현.
const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse";

type NominatimItem = { lat: string; lon: string; display_name?: string; address?: Record<string, string | undefined>; error?: string };

// Nominatim 결과 1건 → 표준 형태. 행정구역 키는 나라마다 달라 '거친→세밀' 순서로 폴백(osm_geocode.py와 동일).
function parseNominatimItem(it: NominatimItem) {
  const display = it.display_name ?? "";
  const addr = it.address ?? {};
  const admin = addr.state || addr.region || addr.province || addr.county
    || addr.city || addr.municipality || addr.town || addr.village || "";
  const hay = `${display} ${admin}`;
  return {
    lat: Number(it.lat), lon: Number(it.lon),
    display_name: display, admin,
    country_code: (addr.country_code ?? "").toUpperCase(),
    is_xinjiang: hay.includes("新疆") || hay.includes("Xinjiang") || hay.includes("شىنجاڭ"),
  };
}

// 실패해도 흐름을 막지 않는다(네트워크/CORS/레이트리밋 등) — 빈 결과로 폴백.
async function liveGeocodeSearch(query: string, country: string | undefined, limit: number): Promise<unknown[]> {
  if (!query.trim()) return [];
  const params = new URLSearchParams({ q: query, format: "jsonv2", limit: String(limit), addressdetails: "1" });
  if (country) params.set("countrycodes", country.toLowerCase());
  try {
    const res = await fetch(`${NOMINATIM_SEARCH_URL}?${params.toString()}`);
    if (!res.ok) return [];
    const data = (await res.json()) as NominatimItem[];
    return (data ?? []).map(parseNominatimItem);
  } catch {
    return [];
  }
}

async function liveGeocodeReverse(lat: number, lon: number): Promise<unknown | null> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon), format: "jsonv2", addressdetails: "1" });
  try {
    const res = await fetch(`${NOMINATIM_REVERSE_URL}?${params.toString()}`);
    if (!res.ok) return null;
    const data = (await res.json()) as NominatimItem;
    if (!data || data.error) return null;
    return parseNominatimItem(data);
  } catch {
    return null;
  }
}

async function demoGeocodeSearch(path: string): Promise<unknown> {
  const params = new URLSearchParams(path.split("?")[1] ?? "");
  const qRaw = (params.get("q") ?? "").trim();
  const q = qRaw.toLowerCase();
  if (!q) return { query: q, candidates: [] };
  // 시연 시나리오 지명은 즉시(canned) 응답 — 신장 위반 케이스 등 발표 흐름 보장.
  const canned = DEMO_PLACES.filter(p => p.aliases.some(a => q.includes(a))).map(({ aliases, ...c }) => c);
  if (canned.length > 0) return { query: q, candidates: canned };
  // 그 외 임의 주소 — 실제 Nominatim 폴백(방문자가 자기 동네를 검색해도 동작).
  const country = params.get("country") ?? undefined;
  const candidates = await liveGeocodeSearch(qRaw, country, 5);
  return { query: q, candidates };
}

async function demoGeocodeReverse(path: string): Promise<unknown> {
  const p = new URLSearchParams(path.split("?")[1] ?? "");
  const lat = Number(p.get("lat")), lon = Number(p.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const live = await liveGeocodeReverse(lat, lon);
  if (live) return live;
  // 네트워크 실패 등 폴백 — 신장 바운딩박스만으로 최소 판정은 유지.
  const xj = inXinjiang(lat, lon);
  return {
    lat, lon,
    display_name: xj ? "신장 위구르 자치구 인근 (데모 역지오코딩)" : `${lat.toFixed(4)}, ${lon.toFixed(4)} 인근 (데모)`,
    admin: xj ? "신장 위구르 자치구" : null,
    country_code: xj ? "CN" : null,
    is_xinjiang: xj,
  };
}

// 최종 검증(STEP6) 요약 — gapsBySupplier 는 항상 배열이어야 한다(MapManageModal이 .find()를
//   바로 호출). 일반 OBJECT_SUFFIX 폴백({})을 쓰면 이 필드가 undefined라 그 자리에서 터진다.
const validationSummaryFixture = {
  product_id: "", bom_version_id: null, supplier_count: 0, max_tier: 0,
  ratio_valid: true, total_gap_count: 0, nodes_with_gaps: 0,
  ready_for_final: true, gaps_by_supplier: [],
};

// object 를 기대하는 경로(배열 폴백이 화면을 깨뜨리는 곳) — 접미사로 판별해 {} 반환.
const OBJECT_SUFFIX = /(kpis|stats|completeness|reliability|risk-profile|detail|prefill|evaluation|summary)$/;

/**
 * 데모 응답 결정. request() 가 demo 모드일 때 이 값을 반환한다.
 * - 인증: 아무 값으로 로그인해도 데모 원청(admin) 세션 발급.
 * - 쓰기(GET 외): 성공한 척(데모라 실제 변경 없음).
 * - 읽기: FIXTURES 매칭 → 그 값, 아니면 컬렉션은 [], 오브젝트는 {}.
 *
 * 지오코딩(search/reverse)만 실제로 비동기(Nominatim 폴백 가능) — 그 외는 즉시 값을 감싸 반환한다.
 */
export async function resolveDemo(path: string, method: string): Promise<unknown> {
  const clean = path.split("?")[0];

  if (clean === "/auth/login") {
    return {
      token: DEMO_TOKEN,
      refresh_token: "demo-refresh",
      role: "admin",
      user_id: "demo-user",
      tenant_id: "demo-tenant",
      supplier_id: null,
      display_name: "데모 담당자",
      onboarding_complete: true,
    };
  }
  if (clean === "/auth/refresh") return { token: DEMO_TOKEN, refresh_token: "demo-refresh" };

  if (method !== "GET") return { status: "ok", demo: true };

  // 지오코딩은 쿼리(q, lat/lon)를 봐야 하므로 clean 매칭 전에 원본 path 로 처리.
  if (clean === "/supply-chain/geocode/search") return demoGeocodeSearch(path);
  if (clean === "/supply-chain/geocode/reverse") return demoGeocodeReverse(path);
  if (clean.endsWith("/validation-summary")) return validationSummaryFixture;

  if (clean in FIXTURES) return FIXTURES[clean];
  if (clean === "/batches") return { status: "ok", total: 0, by_stage: {} };
  if (clean === "/supply-chain/gaps") return { product_id: "", nodes: [] };

  if (OBJECT_SUFFIX.test(clean)) return {};
  return []; // 기본: 컬렉션 엔드포인트로 간주
}
