import { Construction, ExternalLink } from 'lucide-react';

interface ComingSoonPageProps {
  title: string;
  jspPath: string;
  stageLabel: string;
}

/**
 * 점진적 React 전환 기간 동안 아직 미전환된 메뉴에 표시되는 안내 화면.
 * 사이드바 SPA 전환 속도를 체험하면서 필요 시 기존 JSP 화면도 바로 열 수 있습니다.
 */
export function ComingSoonPage({ title, jspPath, stageLabel }: ComingSoonPageProps) {
  return (
    <div className="mx-auto max-w-xl py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Construction className="h-7 w-7" />
        </div>
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600">
          {stageLabel} 전환 예정
        </span>
        <h2 className="mt-3 text-xl font-extrabold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          이 화면은 다음 단계에서 React + TypeScript 컴포넌트로 순차 전환됩니다.
          <br />
          지금 바로 사용하시려면 아래 버튼으로 기존 JSP 화면을 열 수 있습니다.
        </p>
        <div className="mt-6">
          <a
            href={`http://localhost:8080${jspPath}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            기존 JSP 화면으로 보기 <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
