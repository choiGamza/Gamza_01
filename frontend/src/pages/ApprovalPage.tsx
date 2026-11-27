import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Briefcase,
  CalendarRange,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Inbox,
  Paperclip,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  approveDocument,
  cancelApproval,
  createApproval,
  deleteApproval,
  fetchApprovalDetail,
  fetchApprovals,
  rejectDocument,
} from '@/api/approval';
import { extractErrorMessage } from '@/api/client';
import { deleteUploadedFile, fetchFiles, uploadApprovalFiles } from '@/api/file';
import { fetchMembers } from '@/api/organization';
import { useAuth } from '@/context/AuthContext';
import type {
  ApprovalBox,
  ApprovalBoxCounts,
  ApprovalDocType,
  ApprovalDocument,
} from '@/types/approval';
import type { User } from '@/types/auth';
import type { UploadedFileItem } from '@/types/file';

const DOC_TYPES: Array<{
  type: ApprovalDocType;
  label: string;
  shortLabel: string;
  desc: string;
  badgeClass: string;
  templateTitle: string;
  templateContent: string;
  showAmount: boolean;
  showDates: boolean;
}> = [
  {
    type: 'EXPENSE',
    label: '지출결의서',
    shortLabel: '지출결의',
    desc: '장비 구매·클라우드·법인카드 등 비용 지출 승인',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    templateTitle: '업무용 장비 / 서비스 비용 지출결의',
    templateContent:
      '1. 지출 목적:\n\n2. 세부 내역:\n- 항목 1: 0원\n- 항목 2: 0원\n\n3. 결제 수단 및 비고:',
    showAmount: true,
    showDates: true,
  },
  {
    type: 'PROPOSAL',
    label: '업무품의서',
    shortLabel: '업무품의',
    desc: '신규 프로젝트·정책 변경·도입 검토 등 사전 품의',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    templateTitle: '신규 업무 추진 및 도입 품의',
    templateContent:
      '1. 추진 배경:\n\n2. 주요 실행 계획:\n\n3. 기대 효과 및 일정:',
    showAmount: true,
    showDates: true,
  },
  {
    type: 'TRIP',
    label: '외근·출장신청서',
    shortLabel: '외근·출장',
    desc: '고객사 미팅·외부 교육·지방 출장 사전 신청',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    templateTitle: '협력사 미팅 외근 / 출장 신청',
    templateContent:
      '1. 방문처 / 장소:\n\n2. 출장(외근) 목적 및 주요 안건:\n\n3. 동행자 및 비상 연락처:',
    showAmount: true,
    showDates: true,
  },
  {
    type: 'GENERAL',
    label: '일반기안',
    shortLabel: '일반기안',
    desc: '기타 사내 보고·협조 요청·자유 양식 기안',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    templateTitle: '사내 업무 협조 기안',
    templateContent: '1. 기안 사유:\n\n2. 상세 내용:\n\n3. 요청 사항:',
    showAmount: false,
    showDates: false,
  },
];

function getDocTypeMeta(type: ApprovalDocType) {
  return DOC_TYPES.find((d) => d.type === type) ?? DOC_TYPES[3];
}

function getStatusBadge(status: ApprovalDocument['status']) {
  switch (status) {
    case 'APPROVED':
      return {
        label: '최종 승인',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'REJECTED':
      return {
        label: '반려',
        cls: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 'CANCELED':
      return {
        label: '기안 회수',
        cls: 'bg-slate-100 text-slate-600 border-slate-200',
      };
    case 'IN_PROGRESS':
      return {
        label: '결재 진행 중',
        cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      };
    default:
      return {
        label: '결재 대기',
        cls: 'bg-amber-50 text-amber-700 border-amber-200',
      };
  }
}

function formatWon(amount?: number | null): string {
  if (amount == null) return '-';
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function ApprovalPage() {
  const { user, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [box, setBox] = useState<ApprovalBox>('all');
  const [docTypeFilter, setDocTypeFilter] = useState<ApprovalDocType | ''>('');
  const [keyword, setKeyword] = useState('');

  const [items, setItems] = useState<ApprovalDocument[]>([]);
  const [counts, setCounts] = useState<ApprovalBoxCounts>({
    inbox: 0,
    sent: 0,
    referenced: 0,
    completed: 0,
    all: 0,
  });
  const [members, setMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 기안 작성 모달 상태
  const [createOpen, setCreateOpen] = useState(false);
  const [draftType, setDraftType] = useState<ApprovalDocType>('EXPENSE');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftAmount, setDraftAmount] = useState('');
  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');
  const [selectedApprovers, setSelectedApprovers] = useState<string[]>([]);
  const [selectedReferrers, setSelectedReferrers] = useState<string[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 상세 모달 상태
  const [detailDoc, setDetailDoc] = useState<ApprovalDocument | null>(null);
  const [detailFiles, setDetailFiles] = useState<UploadedFileItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionComment, setActionComment] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<UploadedFileItem | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchApprovals({ box, docType: docTypeFilter, keyword });
      setItems(res.items);
      setCounts(res.counts);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '전자결재 목록을 불러오지 못했습니다.'),
      });
    } finally {
      setLoading(false);
    }
  }, [box, docTypeFilter, keyword]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    fetchMembers()
      .then((list) => setMembers(list))
      .catch(() => {
        /* ignore */
      });
  }, []);

  const openDocumentDetail = useCallback(async (docId: number) => {
    setDetailLoading(true);
    setDetailError(null);
    setActionComment('');
    try {
      const [doc, files] = await Promise.all([
        fetchApprovalDetail(docId),
        fetchFiles('APPROVAL', docId).catch(() => [] as UploadedFileItem[]),
      ]);
      setDetailDoc(doc);
      setDetailFiles(files);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '결재 문서를 불러오지 못했습니다.'),
      });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // 알림 클릭(?doc=123) 시 해당 문서 자동 오픈
  useEffect(() => {
    const docParam = searchParams.get('doc');
    if (docParam) {
      const parsed = Number(docParam);
      if (Number.isFinite(parsed) && parsed > 0) {
        void openDocumentDetail(parsed);
      }
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete('doc');
        return next;
      }, { replace: true });
    }
  }, [searchParams, setSearchParams, openDocumentDetail]);

  const approvableMembers = useMemo(
    () => members.filter((m) => m.userId !== user?.userId),
    [members, user?.userId],
  );

  const memberMap = useMemo(() => {
    const map = new Map<string, User>();
    members.forEach((m) => map.set(m.userId, m));
    return map;
  }, [members]);

  const openCreateModal = () => {
    const defaultApprover =
      approvableMembers.find((m) => m.userId === 'admin')?.userId ??
      approvableMembers[0]?.userId ??
      '';
    setDraftType('EXPENSE');
    setDraftTitle('');
    setDraftContent('');
    setDraftAmount('');
    setDraftStartDate(new Date().toISOString().slice(0, 10));
    setDraftEndDate('');
    setSelectedApprovers(defaultApprover ? [defaultApprover] : []);
    setSelectedReferrers([]);
    setPendingFiles([]);
    setCreateError(null);
    setCreateOpen(true);
  };

  const applyTemplate = () => {
    const meta = getDocTypeMeta(draftType);
    if (!draftTitle.trim()) {
      setDraftTitle(meta.templateTitle);
    }
    setDraftContent(meta.templateContent);
  };

  const addApprover = (userId: string) => {
    if (!userId || selectedApprovers.includes(userId)) return;
    if (selectedApprovers.length >= 5) {
      setCreateError('결재선은 최대 5단계까지 지정할 수 있습니다.');
      return;
    }
    setCreateError(null);
    setSelectedApprovers((prev) => [...prev, userId]);
    // 결재선으로 지정된 직원은 참조인 목록에서 자동 제외
    setSelectedReferrers((prev) => prev.filter((id) => id !== userId));
  };

  const removeApprover = (userId: string) => {
    setSelectedApprovers((prev) => prev.filter((id) => id !== userId));
  };

  const addReferrer = (userId: string) => {
    if (!userId || selectedReferrers.includes(userId) || selectedApprovers.includes(userId)) return;
    if (selectedReferrers.length >= 10) {
      setCreateError('참조인은 최대 10명까지 지정할 수 있습니다.');
      return;
    }
    setCreateError(null);
    setSelectedReferrers((prev) => [...prev, userId]);
  };

  const removeReferrer = (userId: string) => {
    setSelectedReferrers((prev) => prev.filter((id) => id !== userId));
  };

  const moveApprover = (index: number, delta: -1 | 1) => {
    setSelectedApprovers((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const appendFiles = (list: FileList | null) => {
    if (!list) return;
    const incoming = Array.from(list);
    setPendingFiles((prev) => [...prev, ...incoming].slice(0, 10));
  };

  const handleDropFiles = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    appendFiles(e.dataTransfer.files);
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!draftTitle.trim() || !draftContent.trim()) {
      setCreateError('문서 제목과 기안 내용을 모두 입력해 주세요.');
      return;
    }
    if (selectedApprovers.length === 0) {
      setCreateError('결재자를 최소 1명 이상 지정해 주세요.');
      return;
    }
    const parsedAmount = draftAmount.trim()
      ? Number(draftAmount.replace(/[^0-9]/g, ''))
      : null;
    if (parsedAmount != null && (!Number.isFinite(parsedAmount) || parsedAmount < 0)) {
      setCreateError('금액은 숫자로 올바르게 입력해 주세요.');
      return;
    }

    setCreating(true);
    try {
      const created = await createApproval({
        docType: draftType,
        title: draftTitle.trim(),
        content: draftContent.trim(),
        amount: parsedAmount,
        startDate: draftStartDate || undefined,
        endDate: draftEndDate || undefined,
        approverIds: selectedApprovers,
        referrerIds: selectedReferrers,
      });

      if (pendingFiles.length > 0) {
        try {
          await uploadApprovalFiles(created.id, pendingFiles);
        } catch (fileErr) {
          setBanner({
            type: 'error',
            text: `기안(${created.docNo})은 상신되었으나 첨부파일 업로드 중 오류: ${extractErrorMessage(fileErr, '업로드 실패')}`,
          });
        }
      }

      setCreateOpen(false);
      setBanner({
        type: 'success',
        text: `전자결재 '${created.title}' (${created.docNo})가 상신되었습니다.`,
      });
      await loadList();
      await openDocumentDetail(created.id);
    } catch (err) {
      setCreateError(extractErrorMessage(err, '결재 상신에 실패했습니다.'));
    } finally {
      setCreating(false);
    }
  };

  const handleApprove = async () => {
    if (!detailDoc) return;
    setActionBusy(true);
    setDetailError(null);
    try {
      const updated = await approveDocument(detailDoc.id, actionComment.trim());
      setDetailDoc(updated);
      setActionComment('');
      setBanner({
        type: 'success',
        text:
          updated.status === 'APPROVED'
            ? `'${updated.title}' 문서가 최종 승인되었습니다.`
            : `'${updated.title}' 결재를 승인하여 다음 결재자에게 전달했습니다.`,
      });
      await loadList();
    } catch (err) {
      setDetailError(extractErrorMessage(err, '결재 승인 처리에 실패했습니다.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async () => {
    if (!detailDoc) return;
    if (!actionComment.trim()) {
      setDetailError('반려 시에는 하단 입력창에 반려 사유를 반드시 입력해 주세요.');
      return;
    }
    setActionBusy(true);
    setDetailError(null);
    try {
      const updated = await rejectDocument(detailDoc.id, actionComment.trim());
      setDetailDoc(updated);
      setActionComment('');
      setBanner({
        type: 'success',
        text: `'${updated.title}' 문서가 반려 처리되었습니다.`,
      });
      await loadList();
    } catch (err) {
      setDetailError(extractErrorMessage(err, '결재 반려 처리에 실패했습니다.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!detailDoc) return;
    if (!confirm('상신한 결재 문서를 회수할까요? 회수 후에는 결재가 중단됩니다.')) return;
    setActionBusy(true);
    setDetailError(null);
    try {
      const updated = await cancelApproval(detailDoc.id);
      setDetailDoc(updated);
      setBanner({ type: 'success', text: `'${updated.title}' 기안을 회수했습니다.` });
      await loadList();
    } catch (err) {
      setDetailError(extractErrorMessage(err, '기안 회수에 실패했습니다.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!detailDoc) return;
    if (!confirm(`'${detailDoc.title}' 문서를 완전히 삭제할까요?`)) return;
    setActionBusy(true);
    try {
      await deleteApproval(detailDoc.id);
      const removedTitle = detailDoc.title;
      setDetailDoc(null);
      setDetailFiles([]);
      setBanner({ type: 'success', text: `'${removedTitle}' 문서를 삭제했습니다.` });
      await loadList();
    } catch (err) {
      setDetailError(extractErrorMessage(err, '결재 문서 삭제에 실패했습니다.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteAttachment = async (fileId: number) => {
    if (!confirm('이 첨부파일을 삭제할까요?')) return;
    try {
      await deleteUploadedFile(fileId);
      setDetailFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err) {
      setDetailError(extractErrorMessage(err, '첨부파일 삭제에 실패했습니다.'));
    }
  };

  const activeDocMeta = getDocTypeMeta(draftType);

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
            <FileCheck2 className="h-3.5 w-3.5" />
            전자결재 시스템
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            전자결재
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            지출결의서·업무품의서·외근/출장 기안을 작성하고 다단계 결재선으로 실시간 승인·반려할 수 있습니다.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          새 기안 작성
        </button>
      </div>

      {/* 알림 배너 */}
      {banner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 문서함 요약 탭 카드 */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            id: 'inbox' as ApprovalBox,
            label: '결재 대기함',
            desc: '내가 지금 결재할 문서',
            count: counts.inbox,
            icon: Inbox,
            accent:
              counts.inbox > 0
                ? 'text-rose-600 bg-rose-50'
                : 'text-amber-600 bg-amber-50',
            highlight: counts.inbox > 0,
          },
          {
            id: 'sent' as ApprovalBox,
            label: '내 기안함',
            desc: '내가 작성해 상신한 문서',
            count: counts.sent,
            icon: Send,
            accent: 'text-indigo-600 bg-indigo-50',
            highlight: false,
          },
          {
            id: 'referenced' as ApprovalBox,
            label: '참조 문서함',
            desc: '참조인(CC)으로 공유된 문서',
            count: counts.referenced,
            icon: Eye,
            accent: 'text-violet-600 bg-violet-50',
            highlight: false,
          },
          {
            id: 'completed' as ApprovalBox,
            label: '완료 · 반려함',
            desc: '승인·반려·회수 완료',
            count: counts.completed,
            icon: CheckCircle2,
            accent: 'text-emerald-600 bg-emerald-50',
            highlight: false,
          },
          {
            id: 'all' as ApprovalBox,
            label: isAdmin ? '전사 전체 문서함' : '전체 관련 문서',
            desc: isAdmin ? '전사 모든 결재 문서' : '기안 + 결재선 참여 문서',
            count: counts.all,
            icon: FileText,
            accent: 'text-slate-600 bg-slate-100',
            highlight: false,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = box === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBox(tab.id)}
              className={`group relative rounded-2xl border p-4 text-left transition-all ${
                active
                  ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/15'
                  : 'border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tab.accent}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-lg font-extrabold ${
                    tab.highlight
                      ? 'bg-rose-500 text-white shadow-xs'
                      : active
                        ? 'text-indigo-700'
                        : 'text-slate-900'
                  }`}
                >
                  {tab.count}
                </span>
              </div>
              <div className="mt-3 text-sm font-bold text-slate-900">{tab.label}</div>
              <div className="mt-0.5 text-xs text-slate-500">{tab.desc}</div>
            </button>
          );
        })}
      </section>

      {/* 필터 & 검색 바 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDocTypeFilter('')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                docTypeFilter === ''
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              전체 유형
            </button>
            {DOC_TYPES.map((dt) => (
              <button
                key={dt.type}
                type="button"
                onClick={() => setDocTypeFilter(dt.type)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  docTypeFilter === dt.type
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {dt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="제목, 문서번호, 기안자 검색..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 결재 문서 리스트 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FileCheck2 className="h-11 w-11 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              {box === 'inbox'
                ? '현재 결재 대기 중인 문서가 없습니다.'
                : box === 'referenced'
                  ? '참조인으로 지정된 문서가 없습니다.'
                  : '조건에 맞는 결재 문서가 없습니다.'}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
            >
              <Plus className="h-3.5 w-3.5" />새 기안 작성하기
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((doc) => {
              const typeMeta = getDocTypeMeta(doc.docType);
              const st = getStatusBadge(doc.status);
              const isMeReferrer = doc.referrers?.some((r) => r.referrerId === user?.userId);
              return (
                <div
                  key={doc.id}
                  onClick={() => void openDocumentDetail(doc.id)}
                  className={`flex cursor-pointer flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/90 lg:flex-row lg:items-center lg:justify-between ${
                    doc.canAct ? 'bg-amber-50/30' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-400">
                        {doc.docNo}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${typeMeta.badgeClass}`}
                      >
                        {doc.docTypeLabel}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}
                      >
                        {st.label}
                      </span>
                      {doc.canAct && (
                        <span className="inline-flex animate-pulse items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                          내 결재 차례
                        </span>
                      )}
                      {isMeReferrer && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                          <Eye className="h-2.5 w-2.5" />
                          참조
                        </span>
                      )}
                    </div>

                    <div className="truncate text-[15px] font-bold text-slate-900">
                      {doc.title}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>
                        기안자:{' '}
                        <strong className="font-semibold text-slate-700">
                          {doc.drafterName}
                        </strong>{' '}
                        ({doc.drafterDept || '-'} · {doc.drafterPosition || '-'})
                      </span>
                      {doc.amount != null && (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <Receipt className="h-3.5 w-3.5 text-amber-500" />
                          {formatWon(doc.amount)}
                        </span>
                      )}
                      {doc.startDate && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarRange className="h-3.5 w-3.5 text-slate-400" />
                          {doc.startDate}
                          {doc.endDate && doc.endDate !== doc.startDate ? ` ~ ${doc.endDate}` : ''}
                        </span>
                      )}
                      {doc.referrers && doc.referrers.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-violet-600">
                          <Users className="h-3.5 w-3.5" />
                          참조 {doc.referrers.length}명
                        </span>
                      )}
                      <span>{doc.createdAt}</span>
                    </div>
                  </div>

                  {/* 미니 결재선 진행 스텝 */}
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {doc.lines.map((line, i) => {
                      const isCurrent =
                        (doc.status === 'PENDING' || doc.status === 'IN_PROGRESS') &&
                        line.stepOrder === doc.currentStep;
                      return (
                        <div key={line.id} className="flex items-center gap-1.5">
                          {i > 0 && <ArrowRight className="h-3 w-3 text-slate-300" />}
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold ${
                              line.status === 'APPROVED'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : line.status === 'REJECTED'
                                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                                  : isCurrent
                                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                                    : 'border-slate-200 bg-white text-slate-500'
                            }`}
                          >
                            {line.status === 'APPROVED' && <Check className="h-3 w-3" />}
                            {line.status === 'REJECTED' && <X className="h-3 w-3" />}
                            {line.status === 'WAITING' && isCurrent && (
                              <Clock3 className="h-3 w-3" />
                            )}
                            <span>{line.approverName}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 1. 새 기안 작성 모달 */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">새 전자결재 기안</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  양식과 다단계 결재선을 지정해 상신하면 1차 결재자에게 실시간 알림이 전송됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-5 space-y-5">
              {/* 문서 유형 선택 */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    1. 문서 유형 선택 <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={applyTemplate}
                    className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100"
                  >
                    양식 템플릿 채우기
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DOC_TYPES.map((dt) => {
                    const selected = draftType === dt.type;
                    return (
                      <button
                        key={dt.type}
                        type="button"
                        onClick={() => setDraftType(dt.type)}
                        className={`rounded-xl border p-3 text-left transition-all ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/15'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900">{dt.label}</div>
                        <div className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-500">
                          {dt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 다단계 결재선 & 참조인 빌더 */}
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      2. 다단계 결재선 지정 (승인·반려 권한) <span className="text-rose-500">*</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      결재 순서대로 1명~5명 지정 (예: 팀장 → 관리자)
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <UserPlus className="h-4 w-4 text-indigo-500" />
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) addApprover(e.target.value);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-400 focus:outline-none"
                    >
                      <option value="">+ 결재자 추가...</option>
                      {approvableMembers
                        .filter((m) => !selectedApprovers.includes(m.userId))
                        .map((m) => (
                          <option key={m.userId} value={m.userId}>
                            {m.userName} ({m.department || '-'} · {m.position || '-'})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* 시각적 결재선 플로우 */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">
                    <span>기안</span>
                    <span className="font-semibold text-indigo-900">{user?.userName}</span>
                  </div>

                  {selectedApprovers.map((approverId, idx) => {
                    const m = memberMap.get(approverId);
                    return (
                      <div key={approverId} className="flex items-center gap-2">
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-2xs">
                          <span className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {idx + 1}차
                          </span>
                          <span className="font-bold text-slate-800">
                            {m?.userName || approverId}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {m?.position || ''}
                          </span>
                          <div className="ml-1 flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveApprover(idx, -1)}
                              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                              title="앞으로 이동"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === selectedApprovers.length - 1}
                              onClick={() => moveApprover(idx, 1)}
                              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                              title="뒤로 이동"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeApprover(approverId)}
                              className="rounded p-0.5 text-rose-400 hover:bg-rose-50 hover:text-rose-600"
                              title="결재선에서 제거"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {selectedApprovers.length === 0 && (
                    <span className="text-xs text-rose-500">결재자를 1명 이상 추가해 주세요.</span>
                  )}
                </div>

                {/* 참조인(CC) 지정 영역 */}
                <div className="border-t border-slate-200/80 pt-3.5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <Eye className="h-3.5 w-3.5 text-violet-500" />
                        참조인 (CC · 선택)
                      </div>
                      <p className="text-[11px] text-slate-500">
                        결재 권한 없이 문서 열람·첨부 확인·진행 알림을 함께 받을 협조 직원 (최대 10명)
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-violet-500" />
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) addReferrer(e.target.value);
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-violet-400 focus:outline-none"
                      >
                        <option value="">+ 참조인 추가...</option>
                        {approvableMembers
                          .filter(
                            (m) =>
                              !selectedApprovers.includes(m.userId) &&
                              !selectedReferrers.includes(m.userId),
                          )
                          .map((m) => (
                            <option key={m.userId} value={m.userId}>
                              {m.userName} ({m.department || '-'} · {m.position || '-'})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {selectedReferrers.length === 0 ? (
                      <span className="text-[11px] text-slate-400">
                        지정된 참조인이 없습니다. (필요한 경우에만 추가하세요)
                      </span>
                    ) : (
                      selectedReferrers.map((refId) => {
                        const m = memberMap.get(refId);
                        return (
                          <span
                            key={refId}
                            className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700"
                          >
                            <span>{m?.userName || refId}</span>
                            {m?.position && (
                              <span className="text-[10px] text-violet-500">{m.position}</span>
                            )}
                            <button
                              type="button"
                              onClick={() => removeReferrer(refId)}
                              className="rounded-full p-0.5 text-violet-400 hover:bg-violet-200/70 hover:text-violet-700"
                              title="참조인 제거"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* 제목 & 부가 필드 */}
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    문서 제목 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="예: 개발팀 테스트 서버 클라우드 비용 지출결의"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                {(activeDocMeta.showAmount || activeDocMeta.showDates) && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {activeDocMeta.showAmount && (
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          지출 / 예산 금액 (원)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={draftAmount}
                          onChange={(e) => setDraftAmount(e.target.value)}
                          placeholder="예: 250000"
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                    )}
                    {activeDocMeta.showDates && (
                      <>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            시작일 / 시행일
                          </label>
                          <input
                            type="date"
                            value={draftStartDate}
                            onChange={(e) => setDraftStartDate(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            종료일 (선택)
                          </label>
                          <input
                            type="date"
                            value={draftEndDate}
                            onChange={(e) => setDraftEndDate(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    기안 내용 <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={6}
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    placeholder="결재 요청 사유, 세부 내역, 기대 효과 등을 구체적으로 작성해 주세요."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                {/* 증빙 파일 첨부 */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    증빙 파일 첨부 (영수증·견적서·PDF 등, 선택)
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDropFiles}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
                      dragOver
                        ? 'border-indigo-400 bg-indigo-50/70'
                        : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/30'
                    }`}
                  >
                    <Upload className="h-5 w-5 text-indigo-500" />
                    <p className="mt-1.5 text-xs font-semibold text-slate-700">
                      클릭하거나 파일을 드래그해서 증빙 자료를 첨부하세요
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      이미지·PDF·문서 파일 최대 10개 (파일당 20MB 이하)
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      onChange={(e) => {
                        appendFiles(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </div>

                  {pendingFiles.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {pendingFiles.map((file, idx) => (
                        <div
                          key={`${file.name}-${idx}`}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            <span className="truncate font-medium text-slate-700">{file.name}</span>
                            <span className="shrink-0 text-slate-400">
                              ({(file.size / 1024).toFixed(1)} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingFiles((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {createError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {createError}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {creating ? '상신 중...' : '결재 상신'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. 결재 문서 상세 & 도장 타임라인 모달 */}
      {(detailDoc || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!actionBusy) {
              setDetailDoc(null);
              setDetailFiles([]);
            }
          }}
        >
          <div
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {detailLoading || !detailDoc ? (
              <div className="flex h-60 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* 기안서 헤더 + 한국식 결재 도장란 */}
                <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400">
                        {detailDoc.docNo}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${
                          getDocTypeMeta(detailDoc.docType).badgeClass
                        }`}
                      >
                        {detailDoc.docTypeLabel}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          getStatusBadge(detailDoc.status).cls
                        }`}
                      >
                        {detailDoc.statusLabel}
                      </span>
                    </div>
                    <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                      {detailDoc.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        {detailDoc.drafterDept || '-'} · {detailDoc.drafterPosition || '-'}{' '}
                        <strong className="text-slate-700">{detailDoc.drafterName}</strong>
                      </span>
                      <span>기안일시: {detailDoc.createdAt}</span>
                      {detailDoc.completedAt && <span>완료일시: {detailDoc.completedAt}</span>}
                    </div>
                  </div>

                  {/* 결재 도장 박스 */}
                  <div className="flex items-start gap-2">
                    <div className="flex overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/70">
                      {/* 기안 칸 */}
                      <div className="flex w-20 shrink-0 flex-col items-center border-r border-slate-200 p-2 text-center">
                        <span className="text-[10px] font-bold text-slate-500">기안</span>
                        <span className="mt-0.5 truncate text-[11px] font-bold text-slate-800">
                          {detailDoc.drafterName}
                        </span>
                        <div className="my-1.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-indigo-500 bg-indigo-50 text-[11px] font-extrabold text-indigo-700">
                          기안
                        </div>
                        <span className="text-[9px] text-slate-400">
                          {detailDoc.createdAt.slice(5, 10)}
                        </span>
                      </div>

                      {/* 결재선 단계별 도장 칸 */}
                      {detailDoc.lines.map((line) => (
                        <div
                          key={line.id}
                          className="flex w-20 shrink-0 flex-col items-center border-r border-slate-200 p-2 text-center last:border-r-0"
                        >
                          <span className="text-[10px] font-bold text-slate-500">
                            {line.stepOrder}차 결재
                          </span>
                          <span className="mt-0.5 truncate text-[11px] font-bold text-slate-800">
                            {line.approverName}
                          </span>
                          {line.status === 'APPROVED' ? (
                            <div className="my-1.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-emerald-600 bg-emerald-50 text-[11px] font-extrabold text-emerald-700">
                              승인
                            </div>
                          ) : line.status === 'REJECTED' ? (
                            <div className="my-1.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-rose-600 bg-rose-50 text-[11px] font-extrabold text-rose-700">
                              반려
                            </div>
                          ) : (
                            <div className="my-1.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-slate-300 text-[10px] font-semibold text-slate-400">
                              대기
                            </div>
                          )}
                          <span className="text-[9px] text-slate-400">
                            {line.actedAt ? line.actedAt.slice(5, 10) : '-'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setDetailDoc(null);
                        setDetailFiles([]);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* 금액 / 기간 메타 요약 */}
                {(detailDoc.amount != null || detailDoc.startDate) && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {detailDoc.amount != null && (
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3">
                        <div className="text-[11px] font-bold text-amber-700">지출 / 예산 금액</div>
                        <div className="mt-0.5 text-lg font-extrabold text-slate-900">
                          {formatWon(detailDoc.amount)}
                        </div>
                      </div>
                    )}
                    {detailDoc.startDate && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                        <div className="text-[11px] font-bold text-slate-500">시행 / 일정 기간</div>
                        <div className="mt-0.5 text-sm font-bold text-slate-900">
                          {detailDoc.startDate}
                          {detailDoc.endDate && detailDoc.endDate !== detailDoc.startDate
                            ? ` ~ ${detailDoc.endDate}`
                            : ''}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 참조인(CC) 표시 바 */}
                {detailDoc.referrers && detailDoc.referrers.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-200/80 bg-violet-50/50 px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-violet-700">
                        <Eye className="h-3.5 w-3.5" />
                        참조인(CC)
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {detailDoc.referrers.map((ref) => (
                          <span
                            key={ref.id}
                            className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700"
                          >
                            <span>{ref.referrerName}</span>
                            <span className="text-[11px] text-slate-400">
                              {ref.referrerDept || '-'} · {ref.referrerPosition || '-'}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                    {detailDoc.referrers.some((r) => r.referrerId === user?.userId) && (
                      <span className="text-[11px] font-semibold text-violet-600">
                        열람 전용 (참조 공유)
                      </span>
                    )}
                  </div>
                )}

                {/* 기안 본문 */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-5">
                  <div className="mb-2 text-xs font-bold text-slate-500">기안 상세 내용</div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {detailDoc.content}
                  </div>
                </div>

                {/* 증빙 첨부파일 */}
                {detailFiles.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                      증빙 첨부파일 ({detailFiles.length})
                    </div>

                    {detailFiles.some((f) => f.image) && (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {detailFiles
                          .filter((f) => f.image)
                          .map((img) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => setLightboxImage(img)}
                              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                            >
                              <img
                                src={img.url}
                                alt={img.originalName}
                                className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                              />
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/75 to-transparent px-2.5 py-1.5 text-left text-[11px] font-medium text-white truncate">
                                {img.originalName}
                              </div>
                            </button>
                          ))}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {detailFiles.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate font-semibold text-slate-700">
                              {file.originalName}
                            </span>
                            <span className="shrink-0 text-slate-400">{file.fileSizeLabel}</span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <a
                              href={file.downloadUrl}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <Download className="h-3 w-3" />
                              다운로드
                            </a>
                            {(isAdmin || user?.userId === file.uploaderId) && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteAttachment(file.id)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                title="파일 삭제"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 결재 진행 타임라인 & 의견 */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-slate-700">결재 진행 타임라인</div>
                  <div className="space-y-2">
                    {detailDoc.lines.map((line) => {
                      const isCurrent =
                        (detailDoc.status === 'PENDING' || detailDoc.status === 'IN_PROGRESS') &&
                        line.stepOrder === detailDoc.currentStep;
                      return (
                        <div
                          key={line.id}
                          className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                            line.status === 'APPROVED'
                              ? 'border-emerald-200 bg-emerald-50/40'
                              : line.status === 'REJECTED'
                                ? 'border-rose-200 bg-rose-50/50'
                                : isCurrent
                                  ? 'border-amber-200 bg-amber-50/50'
                                  : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {line.stepOrder}차
                              </span>
                              <span className="font-bold text-slate-900">{line.approverName}</span>
                              <span className="text-slate-500">
                                {line.approverDept || '-'} · {line.approverPosition || '-'}
                              </span>
                              {line.status === 'APPROVED' && (
                                <span className="font-bold text-emerald-700">승인 완료</span>
                              )}
                              {line.status === 'REJECTED' && (
                                <span className="font-bold text-rose-700">반려</span>
                              )}
                              {line.status === 'WAITING' && isCurrent && (
                                <span className="font-bold text-amber-700">결재 대기 중</span>
                              )}
                            </div>
                            {line.comment && (
                              <p className="mt-1.5 text-xs text-slate-700">“{line.comment}”</p>
                            )}
                          </div>
                          <div className="shrink-0 text-[11px] text-slate-400">
                            {line.actedAt || '-'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {detailError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {detailError}
                  </div>
                )}

                {/* 내 결재 차례일 때 승인 / 반려 액션 바 */}
                {detailDoc.canAct && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
                    <div className="text-xs font-extrabold text-indigo-900">
                      현재 회원님의 결재 차례입니다 ({detailDoc.currentStep}차 결재)
                    </div>
                    <textarea
                      rows={2}
                      value={actionComment}
                      onChange={(e) => setActionComment(e.target.value)}
                      placeholder="결재 의견을 입력하세요 (반려 시에는 반려 사유 필수)"
                      className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleReject()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        반려
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleApprove()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {actionBusy ? '처리 중...' : '결재 승인'}
                      </button>
                    </div>
                  </div>
                )}

                {/* 하단 버튼 바 */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2">
                    {detailDoc.canCancel && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleCancel()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        기안 회수
                      </button>
                    )}
                    {detailDoc.canDelete && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleDelete()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        문서 삭제
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDetailDoc(null);
                      setDetailFiles([]);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    닫기
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 이미지 라이트박스 */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxImage.url}
              alt={lightboxImage.originalName}
              className="max-h-[82vh] w-auto object-contain"
            />
            <div className="flex items-center justify-between gap-4 bg-slate-900 px-4 py-3 text-xs text-slate-200">
              <span className="truncate font-semibold">{lightboxImage.originalName}</span>
              <div className="flex items-center gap-2">
                <a
                  href={lightboxImage.downloadUrl}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 font-semibold text-white hover:bg-white/20"
                >
                  <Download className="h-3.5 w-3.5" />
                  다운로드
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="rounded-lg bg-white/10 p-1 text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
