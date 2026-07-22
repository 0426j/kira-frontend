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

// object 를 기대하는 경로(배열 폴백이 화면을 깨뜨리는 곳) — 접미사로 판별해 {} 반환.
const OBJECT_SUFFIX = /(kpis|stats|completeness|reliability|risk-profile|detail|prefill|evaluation|summary)$/;

/**
 * 데모 응답 결정. request() 가 demo 모드일 때 이 값을 반환한다.
 * - 인증: 아무 값으로 로그인해도 데모 원청(admin) 세션 발급.
 * - 쓰기(GET 외): 성공한 척(데모라 실제 변경 없음).
 * - 읽기: FIXTURES 매칭 → 그 값, 아니면 컬렉션은 [], 오브젝트는 {}.
 */
export function resolveDemo(path: string, method: string): unknown {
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

  if (clean in FIXTURES) return FIXTURES[clean];
  if (clean === "/batches") return { status: "ok", total: 0, by_stage: {} };
  if (clean === "/supply-chain/gaps") return { product_id: "", nodes: [] };

  if (OBJECT_SUFFIX.test(clean)) return {};
  return []; // 기본: 컬렉션 엔드포인트로 간주
}
