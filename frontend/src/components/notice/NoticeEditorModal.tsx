import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { FileText, Image as ImageIcon, Megaphone, Paperclip, Trash2, UploadCloud, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { extractErrorMessage } from '@/api/client';
import type { UploadedFileItem } from '@/types/file';
import type { Notice, NoticeSavePayload } from '@/types/notice';

interface NoticeEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialNotice?: Notice | null;
  existingFiles?: UploadedFileItem[];
  onDeleteExistingFile?: (fileId: number) => Promise<void>;
  onClose: () => void;
  onSubmit: (payload: NoticeSavePayload, newFiles: File[]) => Promise<void>;
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILE_COUNT = 10;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function NoticeEditorModal({
  open,
  mode,
  initialNotice,
  existingFiles = [],
  onDeleteExistingFile,
  onClose,
  onSubmit,
}: NoticeEditorModalProps) {
  const { isAdmin } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [important, setImportant] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setSelectedFiles([]);
    setDragging(false);
    setError(null);
  }, [open, mode, initialNotice]);

  if (!open) return null;

  const appendFiles = (incomingList: FileList | File[]) => {
    const incoming = Array.from(incomingList);
    if (incoming.length === 0) return;

    const oversized = incoming.find((f) => f.size > MAX_FILE_BYTES);
    if (oversized) {
      setError(`'${oversized.name}' 파일이 20MB를 초과합니다.`);
      return;
    }

    setSelectedFiles((prev) => {
      const merged = [...prev, ...incoming];
      if (merged.length > MAX_FILE_COUNT) {
        setError(`한 번에 최대 ${MAX_FILE_COUNT}개까지 첨부할 수 있습니다.`);
        return merged.slice(0, MAX_FILE_COUNT);
      }
      setError(null);
      return merged;
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      appendFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files) {
      appendFiles(e.dataTransfer.files);
    }
  };

  const handleRemovePending = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRemoveExisting = async (fileId: number) => {
    if (!onDeleteExistingFile) return;
    setDeletingFileId(fileId);
    setError(null);
    try {
      await onDeleteExistingFile(fileId);
    } catch (err) {
      setError(extractErrorMessage(err, '첨부파일 삭제에 실패했습니다.'));
    } finally {
      setDeletingFileId(null);
    }
  };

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
      await onSubmit(
        {
          title: title.trim(),
          content: content.trim(),
          important: isAdmin && important ? 'true' : 'false',
        },
        selectedFiles,
      );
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
                ? '팀원들과 공유할 공지나 소식을 작성하고 이미지·파일을 함께 첨부할 수 있습니다.'
                : '제목, 내용 및 첨부파일을 수정한 뒤 저장할 수 있습니다.'}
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
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="내용을 입력해 주세요."
              className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* 파일 / 이미지 첨부 영역 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                <span>파일 / 이미지 첨부</span>
              </label>
              <span className="text-[11px] text-slate-400">최대 10개 · 파일당 20MB</span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-4 text-center transition-colors ${
                dragging
                  ? 'border-indigo-500 bg-indigo-50/70'
                  : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/30'
              }`}
            >
              <UploadCloud className="h-6 w-6 text-indigo-500" />
              <p className="text-xs font-semibold text-slate-700">
                클릭하거나 파일·이미지를 여기에 드래그하세요
              </p>
              <p className="text-[11px] text-slate-400">
                이미지(JPG, PNG, GIF, WEBP)는 본문 하단에 갤러리로 자동 미리보기 됩니다.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* 기존 첨부파일 (수정 모드) */}
            {mode === 'edit' && existingFiles.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">
                  등록된 첨부파일 ({existingFiles.length})
                </div>
                <ul className="space-y-1">
                  {existingFiles.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {file.image ? (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        )}
                        <span className="truncate font-medium text-slate-700">
                          {file.originalName}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          ({file.fileSizeLabel})
                        </span>
                      </div>
                      {onDeleteExistingFile && (
                        <button
                          type="button"
                          disabled={deletingFileId === file.id}
                          onClick={() => void handleRemoveExisting(file.id)}
                          className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          title="기존 첨부파일 삭제"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 새로 선택한 파일 목록 */}
            {selectedFiles.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-indigo-600">
                  업로드 예정 파일 ({selectedFiles.length})
                </div>
                <ul className="space-y-1">
                  {selectedFiles.map((file, idx) => (
                    <li
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-indigo-200/80 bg-indigo-50/40 px-3 py-1.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {file.type.startsWith('image/') ? (
                          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                        )}
                        <span className="truncate font-medium text-slate-800">{file.name}</span>
                        <span className="shrink-0 text-[11px] text-slate-500">
                          ({formatBytes(file.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePending(idx)}
                        className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                        title="선택 취소"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
