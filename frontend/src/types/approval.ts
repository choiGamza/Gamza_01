export type ApprovalDocType = 'EXPENSE' | 'PROPOSAL' | 'TRIP' | 'GENERAL';

export type ApprovalStatus = 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'CANCELED';

export type ApprovalLineStatus = 'WAITING' | 'APPROVED' | 'REJECTED';

export type ApprovalBox = 'inbox' | 'sent' | 'referenced' | 'completed' | 'all';

export interface ApprovalLineItem {
  id: number;
  stepOrder: number;
  approverId: string;
  approverName: string;
  approverDept?: string | null;
  approverPosition?: string | null;
  status: ApprovalLineStatus;
  comment?: string | null;
  actedAt?: string | null;
}

export interface ApprovalReferenceItem {
  id: number;
  referrerId: string;
  referrerName: string;
  referrerDept?: string | null;
  referrerPosition?: string | null;
}

export interface ApprovalDocument {
  id: number;
  docNo: string;
  docType: ApprovalDocType;
  docTypeLabel: string;
  title: string;
  content: string;
  amount?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  drafterId: string;
  drafterName: string;
  drafterDept?: string | null;
  drafterPosition?: string | null;
  status: ApprovalStatus;
  statusLabel: string;
  currentStep: number;
  totalSteps: number;
  currentApproverName?: string | null;
  createdAt: string;
  completedAt?: string | null;
  canAct: boolean;
  canCancel: boolean;
  canDelete: boolean;
  lines: ApprovalLineItem[];
  referrers: ApprovalReferenceItem[];
}

export interface ApprovalBoxCounts {
  inbox: number;
  sent: number;
  referenced: number;
  completed: number;
  all: number;
}

export interface ApprovalListResponse {
  items: ApprovalDocument[];
  counts: ApprovalBoxCounts;
}

export interface ApprovalCreatePayload {
  docType: ApprovalDocType;
  title: string;
  content: string;
  amount?: number | null;
  startDate?: string;
  endDate?: string;
  approverIds: string[];
  referrerIds?: string[];
}
