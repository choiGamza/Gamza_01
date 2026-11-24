import { useEffect, useState, type FormEvent } from 'react';
import { Megaphone, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { extractErrorMessage } from '@/api/client';
import type { Notice, NoticeSavePayload } from '@/types/notice';

interface NoticeEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialNotice?: Notice | null;
  onClose: () => void;
  onSubmit: (payload: NoticeSavePayload) => Promise<void>;
}

export function NoticeEditorModal({
  open,
  mode,
  initialNotice,
  onClose,
  onSubmit,
}: NoticeEditorModalProps) {
  const { isAdmin } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [important, setImportant] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialNotice) {
      setTitle(initialNotice.title);
      setContent(initialNotice.content);
      setImportant(initialNotice.important === 'true');
    } else {
      setTitle('');
      setContent('');
      setImportant(false);
    }
    setError(null);
  }, [open, mode, initialNotice]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('제목을 입력해 주세요.');
      return;
    }
    if (!content.trim()) {
      setError('내용을 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        content: content.trim(),
        important: isAdmin && important ? 'true' : 'false',
      });
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, '게시글 저장에 실패했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {mode === 'create' ? '새 게시글 작성' : '게시글 수정'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {mode === 'create'
                ? '팀원들과 공유할 공지나 자유로운 소식을 작성해 보세요.'
                : '제목과 내용을 수정한 뒤 저장할 수 있습니다.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* 관리자 전용 중요 공지 상단 고정 토글 (등록 시) */}
          {isAdmin && mode === 'create' && (
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Megaphone className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-indigo-950">중요 공지로 등록</div>
                  <div className="text-xs text-indigo-700/80">
                    게시판 최상단 고정 및 홈 대시보드 공지사항 카드에 노출됩니다.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={important}
                onChange={(e) => setImportant(e.target.checked)}
                className="h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                제목 <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">{title.length} / 200</span>
            </div>
            <input
              type="text"
              autoFocus
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="게시글 제목을 입력해 주세요."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              내용 <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="내용을 입력해 주세요."
              className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting
                ? '저장 중...'
                : mode === 'create'
                  ? '게시글 등록'
                  : '수정 완료'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
