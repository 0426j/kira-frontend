'use client';

// 로그인 화면의 "시연 영상 보기" 팝업 — 영상은 EC2 백엔드 가동 상태에서 찍힌 것이라,
//   프론트만 Vercel로 도는 지금 데모(NEXT_PUBLIC_DEMO_MODE)와 범위 차이가 있다는 걸
//   영상 위에 항상 보이는 한 줄로 밝힌다.
import { X } from 'lucide-react';

export default function DemoVideoModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-sm bg-black shadow-[0_24px_80px_rgba(15,23,42,0.4)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
          aria-label="닫기"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="bg-alert-solid px-4 py-2 text-center text-xs font-bold text-white sm:text-sm">
          이 영상은 백엔드(EC2) 가동 상태에서 촬영됐습니다 — 현재 데모는 프론트만 Vercel로 구동되어 일부 기능에 제약이 있습니다.
        </div>
        <video src="/demo-video.mp4" controls autoPlay muted className="block w-full" />
      </div>
    </div>
  );
}
