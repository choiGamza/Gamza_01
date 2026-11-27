import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Download,
  Eye,
  FileText,
  Megaphone,
  MessageSquare,
  Paperclip,
  Pencil,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { deleteUploadedFile, fetchFiles, uploadNoticeFiles } from '@/api/file';
import {
  createNoticeReply,
  deleteNotice,
  deleteNoticeReply,
  fetchNoticeDetail,
  updateNotice,
} from '@/api/notice';
import { getMemberAvatarUrl } from '@/api/organization';
import { extractErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { NoticeEditorModal } from './NoticeEditorModal';
import type { UploadedFileItem } from '@/types/file';
import type { Notice, NoticeReply, NoticeSavePayload } from '@/types/notice';

interface NoticeDetailViewProps {
  bid: number;
  onBack: () => void;
  onDeleted: () => void;
}

export function NoticeDetailView({ bid, onBack, onDeleted }: NoticeDetailViewProps) {
  const { user, isAdmin } = useAuth();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [replies, setReplies] = useState<NoticeReply[]>([]);
  const [attachments, setAttachments] = useState<UploadedFileItem[]>([]);
  const [previewImage, setPreviewImage] = useState<UploadedFileItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 수정 / 삭제 모달 상태
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);

  // 댓글 입력 상태
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [detail, fileList] = await Promise.all([
        fetchNoticeDetail(bid),
        fetchFiles('NOTICE', bid).catch(() => [] as UploadedFileItem[]),
      ]);
      setNotice(detail.notice);
      setReplies(detail.replies);
      setAttachments(fileList);
    } catch (err) {
      setError(extractErrorMessage(err, '게시글을 불러오지 못했습니다.'));
    } finally {
      setLoading(false);
    }
  }, [bid]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const canModifyOwner = (owner?: string) => {
    if (isAdmin) return true;
    if (!owner || !user) return false;
    return owner === user.userId || owner === user.userName;
  };

  const handleUpdatePost = async (payload: NoticeSavePayload, newFiles: File[]) => {
    await updateNotice(bid, payload);
    if (newFiles.length > 0) {
      const uploaded = await uploadNoticeFiles(bid, newFiles);
      setAttachments((prev) => [...prev, ...uploaded]);
    }
    setNotice((prev) =>
      prev
        ? {
            ...prev,
            title: payload.title,
            content: payload.content,
          }
        : prev,
    );
  };

  const handleDeleteAttachment = async (fileId: number) => {
    await deleteUploadedFile(fileId);
    setAttachments((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleDeletePost = async () => {
    setDeletingPost(true);
    try {
      await deleteNotice(bid);
      setDeleteOpen(false);
      onDeleted();
    } catch (err) {
      setDeleteOpen(false);
      setError(extractErrorMessage(err, '게시글 삭제에 실패했습니다.'));
    } finally {
      setDeletingPost(false);
    }
  };

  const handleAddReply = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) {
      setReplyError('댓글 내용을 입력해 주세요.');
      return;
    }

    setReplySubmitting(true);
    setReplyError(null);
    try {
      const created = await createNoticeReply(bid, trimmed);
      setReplies((prev) => [...prev, created]);
      setReplyText('');
    } catch (err) {
      setReplyError(extractErrorMessage(err, '댓글 등록에 실패했습니다.'));
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleDeleteReply = async (reply: NoticeReply, idx: number) => {
    setReplyError(null);
    try {
      await deleteNoticeReply(bid, reply.replyid, reply.replycontent);
      setReplies((prev) => prev.filter((_, i) => i !== idx));
    } catch (err) {
      setReplyError(extractErrorMessage(err, '댓글 삭제에 실패했습니다.'));
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error || !notice) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          목록으로
        </button>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-700">
          {error || '게시글을 찾을 수 없습니다.'}
        </div>
      </div>
    );
  }

  const isImportant = notice.important === 'true';
  const canEditPost = canModifyOwner(notice.name);

  return (
    <div className="space-y-5">
      {/* 상단 액션 바 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          목록으로
        </button>

        {canEditPost && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
            >
              <Pencil className="h-4 w-4" />
              수정
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              삭제
            </button>
          </div>
        )}
      </div>

      {/* 본문 카드 */}
      <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <header className="border-b border-slate-100 px-7 py-6">
          <div className="flex flex-wrap items-center gap-2">
            {isImportant ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                <Megaphone className="h-3 w-3" />
                공지
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                게시글 #{notice.bid}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-slate-900">
            {notice.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2.5">
              <img
                src={getMemberAvatarUrl({ userId: notice.name })}
                alt={notice.name}
                className="h-7 w-7 rounded-full border border-indigo-100 object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/resources/profileimg/human.png';
                }}
              />
              <span className="font-bold text-slate-800">{notice.name}</span>
            </div>

            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {notice.rdate || '-'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-slate-400" />
                조회 {notice.hit}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                댓글 {replies.length}
              </span>
            </div>
          </div>
        </header>

        <div className="min-h-[200px] whitespace-pre-wrap px-7 py-7 text-[15px] leading-7 text-slate-700">
          {notice.content}
        </div>

        {/* 첨부 이미지 갤러리 & 파일 다운로드 영역 */}
        {attachments.length > 0 && (
          <div className="space-y-4 border-t border-slate-100 bg-slate-50/50 px-7 py-5">
            {/* 이미지 미리보기 갤러리 */}
            {attachments.some((f) => f.image) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {attachments
                  .filter((f) => f.image)
                  .map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setPreviewImage(img)}
                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-2xs transition-all hover:border-indigo-300 hover:shadow-md"
                    >
                      <img
                        src={img.url}
                        alt={img.originalName}
                        className="h-44 w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <span className="truncate font-medium text-slate-700">
                          {img.originalName}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {img.fileSizeLabel}
                        </span>
                      </div>
                    </button>
                  ))}
              </div>
            )}

            {/* 전체 첨부파일 목록 (다운로드/삭제) */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                <span>첨부파일 ({attachments.length})</span>
              </div>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {attachments.map((file) => {
                  const canDeleteFile = canModifyOwner(file.uploaderId);
                  return (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-indigo-500" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">
                            {file.originalName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {file.fileSizeLabel} · {file.uploaderName}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <a
                          href={file.downloadUrl}
                          download={file.originalName}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>저장</span>
                        </a>
                        {canDeleteFile && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteAttachment(file.id)}
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            title="첨부파일 삭제"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </article>

      {/* 댓글 영역 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">댓글</h2>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-600">
            {replies.length}
          </span>
        </div>

        {/* 댓글 작성 폼 */}
        <form onSubmit={handleAddReply} className="mb-5">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              maxLength={500}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="따뜻하고 명확한 댓글을 남겨보세요... (최대 500자)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={replySubmitting || !replyText.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {replySubmitting ? '등록 중...' : '댓글 등록'}
            </button>
          </div>
          {replyError && (
            <p className="mt-2 text-xs font-medium text-rose-600">{replyError}</p>
          )}
        </form>

        {/* 댓글 목록 */}
        {replies.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
            아직 작성된 댓글이 없습니다. 첫 댓글을 남겨 보세요!
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {replies.map((reply, idx) => {
              const canDelete = canModifyOwner(reply.replyid);
              return (
                <li
                  key={`${reply.replyid}-${idx}`}
                  className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <img
                      src={getMemberAvatarUrl({ userId: reply.replyid }, idx)}
                      alt={reply.replyid}
                      className="mt-0.5 h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/resources/profileimg/human.png';
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800">{reply.replyid}</div>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
                        {reply.replycontent}
                      </p>
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteReply(reply, idx)}
                      className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      삭제
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 게시글 수정 모달 */}
      <NoticeEditorModal
        open={editOpen}
        mode="edit"
        initialNotice={notice}
        existingFiles={attachments}
        onDeleteExistingFile={handleDeleteAttachment}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdatePost}
      />

      {/* 이미지 크게 보기 라이트박스 */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <span className="truncate text-sm font-bold text-slate-800">
                {previewImage.originalName}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={previewImage.downloadUrl}
                  download={previewImage.originalName}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-600 hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  다운로드
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex max-h-[78vh] items-center justify-center bg-slate-900 p-2">
              <img
                src={previewImage.url}
                alt={previewImage.originalName}
                className="max-h-[74vh] max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* 게시글 삭제 확인 모달 */}
      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setDeleteOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">
              이 게시글을 삭제할까요?
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              게시글과 등록된 댓글이 모두 영구 삭제되며 복구할 수 없습니다.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={deletingPost}
                onClick={handleDeletePost}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingPost ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
