'use client';

// 원청(admin) 전용 페이지가 미로그인 상태에서 URL 직접 접근으로 열리는 것을 막는다.
// app/partner/layout.tsx의 PartnerLayout과 동일한 패턴 — 토큰이 localStorage라
// Next.js middleware(엣지)로는 못 읽어서 클라이언트 훅으로 처리한다.
// 데모 모드(NEXT_PUBLIC_DEMO_MODE=1)는 lib/api.ts의 getToken()이 항상 DEMO_TOKEN을
// 반환하므로 별도 분기 없이 자동으로 통과된다.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getToken } from '@/lib/api';

const USE_API = process.env.NEXT_PUBLIC_USE_API === 'true';

/** true가 될 때까지(가드 판정 전) 페이지 본문을 그리지 말 것 — 로그인 화면 플래시 방지. */
export function useAuthGuard(): boolean {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!USE_API) { setReady(true); return; }
    if (!getToken()) { router.replace('/login'); return; }
    setReady(true);
  }, [router]);

  return ready;
}
