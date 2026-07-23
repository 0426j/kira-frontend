'use client';

// "데모 가이드 체험" — /supply-chain/map?guide=1 일 때만 뜨는 단계별 가이드.
//   텍스트만 띄우고 지나가는 슬라이드가 아니라, 실제 화면 요소를 스포트라이트로 가리키고
//   그 요소를 실제로 클릭(=화면에 실제 변화가 생김)해야 다음으로 넘어간다. 그 변화는
//   DOM에 특정 문구가 나타나는지로 판정한다(폴링) — 별도 컴포넌트 상태 연결 없이도
//   실제 화면과 안내가 맞물리게 하기 위함.
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

type Rect = { top: number; left: number; width: number; height: number };

type Step = {
  title: string;
  body: string;
  // 스포트라이트로 가리킬 실제 요소를 찾는 텍스트(부분 일치, 첫 매치).
  targetText?: string;
  // targetText가 화면에 여러 군데(트리 노드 + 요약 표 등) 나올 때, 그중 의도한 한 곳만
  //   찾도록 검색 범위를 좁히는 CSS 셀렉터(예: 'table' — 그 안의 첫 매치만 본다).
  targetWithin?: string;
  // 이 문구가 화면에 나타나면(=사용자가 실제로 조작함) 자동으로 다음 단계로.
  waitForText?: string;
  // waitForText 없이 그냥 "다음" 버튼으로 넘기는 단계.
  manualNext?: boolean;
  // 이미 열린 실제 화면을 자유롭게 조작하게 두는 단계 — 아무것도 안 막는다.
  passive?: boolean;
  // passive 단계 전용 — 이 문구가 화면에서 사라지면(=실제로 닫음) 다음으로. "닫기" 같은
  //   범용 단어 대신 그 모달에서만 뜨는 고유 문구를 써야 다른 화면과 안 겹친다.
  //   문구가 여러 개면(예: 이 화면에서 이어지는 다른 모달로 전환되는 경우) 배열로 — 그중
  //   하나라도 보이는 동안은 "아직 열려있음"으로 본다(전부 사라져야 다음으로 진행).
  closeMarker?: string | string[];
};

const STEPS: Step[] = [
  { title: '데모 가이드 체험', body: '실제 화면을 그대로 씁니다. 빨간 테두리로 표시된 곳을 직접 눌러보면서 진행하세요.', manualNext: true },
  {
    title: '동의 메일 발송',
    body: '빨간 테두리를 눌러 제3자 동의 메일 발송 화면을 열어보세요.',
    targetText: '제3자 동의 메일 발송',
    waitForText: '정보 입력 요청 메일',
  },
  {
    title: '동의 메일 발송 화면',
    body: '협력사별로 메일을 보내거나, 상단 버튼으로 한 번에 보낼 수 있습니다. 확인했으면 닫아서 계속하세요.',
    // '정보 입력 요청 메일' = 이 화면(ConnectedSuppliersModal) 자체.
    // '정보 입력 요청 (초대 메일)' = 여기서 "메일"을 누르면 이어서 뜨는 발송 화면(InviteMailModal).
    //   둘 중 하나라도 열려있으면 아직 이 단계 — 전부 닫혀야 다음으로.
    closeMarker: ['정보 입력 요청 메일', '정보 입력 요청 (초대 메일)'],
    passive: true,
  },
  {
    title: '신장(UFLPA) 위반 케이스',
    body: '빨간색으로 표시된 고위험 항목을 눌러 상세 판정 근거를 확인해보세요.',
    targetText: 'Cobalt Sulfate',
    // 위쪽 트리에도 같은 자재명이 나오지만 그 노드는 클릭해도 선택만 될 뿐 상세가 안 열린다
    //   (onSelect만 연결됨) — 실제로 상세를 여는 건 아래 "협력사별 진행 사항 확인" 표의 행
    //   (onRowClick)뿐이라, 그 표(<table>) 안에서만 찾도록 범위를 좁힌다.
    targetWithin: 'table',
    waitForText: '협력사 상세 —',
  },
  {
    title: '판정 근거 확인',
    body: '좌표 기반으로 UFLPA 위반을 판정한 근거가 여기 나옵니다. 확인했으면 닫아서 계속하세요.',
    closeMarker: '협력사 상세 —',
    passive: true,
  },
  {
    title: '최종 검증 (잠김)',
    body: '이 단계는 협력사 자료가 전부 확인돼야 열립니다. 지금 잠겨 있는 게 정상입니다 — 앞 단계를 다 거치면 열립니다.',
    targetText: '최종 검증',
    manualNext: true,
  },
  {
    title: '체험 종료',
    body: '전체 관리자 워크플로(STEP1~7)는 시연 영상에서, 협력사 위치 입력은 로그인 화면에서 이어서 확인할 수 있습니다.',
    manualNext: true,
  },
];

function findByText(text: string, within?: string): HTMLElement | null {
  const root = (within ? document.querySelector(within) : document) ?? document;
  const all = root.querySelectorAll<HTMLElement>('button, td, [role="button"]');
  for (const el of Array.from(all)) {
    if (el.textContent?.includes(text)) return el;
  }
  return null;
}

function pageHasText(text: string): boolean {
  return document.body.innerText.includes(text);
}

export default function DemoGuideOverlay() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const wasOpenRef = useRef(false);
  const active = searchParams.get('guide') === '1';

  const step = STEPS[i];

  // 카드가 읽어야 할 텍스트나 닫기 버튼을 가릴 때 사용자가 직접 끌어서 치울 수 있게.
  //   앞서 "카드를 투명(pointer-events-none)하게 만들어 클릭을 아래로 통과시키는" 방식을
  //   썼었는데, 사용자가 카드를 누른 줄 알았지만 실제로는 뒤에 가려진 화면이 눌려버리는
  //   예측불가 동작이라 없앴다 — 카드는 다시 불투명하게 막고, 대신 옮길 수 있게 한다.
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const dragStart = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);
  useEffect(() => { setDrag({ x: 0, y: 0 }); }, [i]);

  function onHandlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, y: e.clientY, dx: drag.x, dy: drag.y };
  }
  function onHandlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStart.current) return;
    setDrag({ x: dragStart.current.dx + (e.clientX - dragStart.current.x), y: dragStart.current.dy + (e.clientY - dragStart.current.y) });
  }
  function onHandlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    dragStart.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  }

  // 대상 요소 위치 추적(스크롤/레이아웃 변화 대응) + waitForText 자동 진행 폴링.
  useEffect(() => {
    if (!active) return;
    wasOpenRef.current = false;
    let scrolled = false;
    const enteredAt = Date.now();
    const tick = () => {
      // 단계 진입 직후엔 검사하지 않는다 — 직전 단계의 폴링/상태갱신이 겹쳐 한 단계를
      //   건너뛰는 레이스 컨디션 방지(예: 모달 닫힘 감지 직후 다음 단계가 곧바로 또 감지됨).
      const settled = Date.now() - enteredAt > 900;
      if (step.targetText) {
        const el = findByText(step.targetText, step.targetWithin);
        if (el) {
          // 앞 단계에서 스크롤이 남아있으면 새 대상이 화면 밖(위/아래 어느 쪽이든)에 있을 수
          //   있다 — 이 단계 진입 후 처음 찾았을 때 한 번만 가운데로 스크롤(폴링마다 하면
          //   사용자가 직접 스크롤 중일 때 계속 되돌리며 싸우게 된다).
          if (!scrolled) { scrolled = true; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
          const r = el.getBoundingClientRect();
          setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
        } else {
          setRect(null);
        }
      } else {
        setRect(null);
      }

      if (!settled) return;
      if (step.closeMarker) {
        // 이 모달 전용 고유 문구가 열려있는 동안 보였다가(=wasOpenRef true) 사라지면 다음으로.
        const markers = Array.isArray(step.closeMarker) ? step.closeMarker : [step.closeMarker];
        const stillOpen = markers.some(pageHasText);
        if (stillOpen) wasOpenRef.current = true;
        else if (wasOpenRef.current) setI(v => Math.min(STEPS.length - 1, v + 1));
      } else if (step.waitForText && pageHasText(step.waitForText)) {
        setI(v => Math.min(STEPS.length - 1, v + 1));
      }
    };
    tick();
    const id = setInterval(tick, 400);
    window.addEventListener('resize', tick);
    return () => { clearInterval(id); window.removeEventListener('resize', tick); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, i]);

  if (!active) return null;

  const close = () => router.replace('/supply-chain/map');
  const cardBelow = rect ? rect.top < window.innerHeight / 2 : true;

  return (
    <>
      {/* 스포트라이트 — 대상 사각형 바깥 4면만 덮어서 클릭을 막고, 대상은 그대로 조작 가능.
          passive 단계(이미 열린 실제 화면을 자유 조작)는 아무것도 안 막는다. */}
      {!step.passive && (rect ? (
        <>
          <div className="fixed inset-x-0 top-0 z-[70] bg-slate-900/70" style={{ height: rect.top - 4 }} />
          <div className="fixed inset-x-0 bottom-0 z-[70] bg-slate-900/70" style={{ top: rect.top + rect.height + 4 }} />
          <div className="fixed z-[70] bg-slate-900/70" style={{ top: rect.top - 4, left: 0, width: rect.left - 4, height: rect.height + 8 }} />
          <div className="fixed z-[70] bg-slate-900/70" style={{ top: rect.top - 4, left: rect.left + rect.width + 4, right: 0, height: rect.height + 8 }} />
          <div
            className="pointer-events-none fixed z-[71] rounded-md ring-2 ring-alert-solid"
            style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 }}
          />
        </>
      ) : (
        <div className="fixed inset-0 z-[70] bg-slate-900/70" />
      ))}

      <div
        className="pointer-events-auto fixed z-[72] w-full max-w-sm rounded-sm border border-ink-700 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.35)]"
        style={{
          ...(step.passive
            // 대부분 모달의 닫기(X)·하단 버튼이 상단 오른쪽/하단 오른쪽에 몰려있어(ModalShell
            //   패턴) 우측 상단 대신 좌측 하단을 기본값으로 — 겹칠 확률이 더 낮다. 그래도
            //   겹치면 위 드래그 손잡이로 직접 옮기면 된다.
            ? { bottom: 16, left: 16 }
            : rect
              ? { top: cardBelow ? rect.top + rect.height + 16 : undefined, bottom: cardBelow ? undefined : window.innerHeight - rect.top + 16, left: Math.min(Math.max(rect.left, 16), window.innerWidth - 400) }
              : { top: '50%', left: '50%' }),
          transform: !step.passive && !rect
            ? `translate(calc(-50% + ${drag.x}px), calc(-50% + ${drag.y}px))`
            : `translate(${drag.x}px, ${drag.y}px)`,
        }}
      >
        {/* 드래그 손잡이 — 카드가 읽어야 할 텍스트나 닫기 버튼을 가릴 때 여기를 눌러서
            끌면 옮길 수 있다(다음 단계로 넘어가면 위치는 초기화). */}
        <div
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          className="flex cursor-grab items-center justify-between rounded-t-sm border-b border-ink-700/10 bg-ink-50/60 px-4 py-1.5 text-[10px] font-semibold text-ink-500 active:cursor-grabbing"
          title="눌러서 끌면 카드를 옮길 수 있습니다"
        >
          <span>{i + 1} / {STEPS.length}</span>
          <span>⠿ 끌어서 옮기기</span>
        </div>
        <div className="p-4">
          <h2 className="text-base font-bold text-ink-100">{step.title}</h2>
          <p className="mt-2 text-sm leading-6 text-ink-500">{step.body}</p>
          <div className="mt-3 flex justify-between">
            <button type="button" onClick={close} className="text-xs font-semibold text-ink-500 hover:text-accent-700">
              가이드 종료
            </button>
            {step.manualNext && (
              <button
                type="button"
                onClick={() => (i === STEPS.length - 1 ? close() : setI(v => v + 1))}
                className="inline-flex items-center gap-1.5 rounded-xs bg-accent-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-accent-900"
              >
                {i === STEPS.length - 1 ? '체험 종료' : '다음'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
