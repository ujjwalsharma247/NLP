import type { ReactNode } from 'react';
import type { Priority, WorkOrderStatus, ProcessingStatus, UserRole } from '../../types';
import { ROLE_LABELS, STATUS_LABELS, PRIORITY_LABELS } from '../../types';

// Semantic color usage only: Completed = Green, Pending/Warning = Amber, Critical = Crimson, In Progress = Sage/Teal
const PRIORITY_STYLES: Record<Priority, string> = {
  critical: 'bg-[#C65C55]/12 text-[#A7443E] dark:text-[#E88C86] border-[#C65C55]/30',
  high: 'bg-[#D58B58]/14 text-[#A96030] dark:text-[#E8B98D] border-[#D58B58]/30',
  medium: 'bg-[#D49A45]/12 text-[#9B6D22] dark:text-[#E5B869] border-[#D49A45]/30',
  low: 'bg-[#E9EEE7] dark:bg-[#2B3631] text-[#4E6B5C] dark:text-[#A5B0A8] border-[#D6DDD3] dark:border-[#3A4842]',
};

const STATUS_STYLES: Record<WorkOrderStatus, string> = {
  pending_verification: 'bg-[#D49A45]/12 text-[#9B6D22] dark:text-[#E5B869] border-[#D49A45]/30',
  verified: 'bg-[#4E8B78]/12 text-[#183D35] dark:text-[#78A891] border-[#4E8B78]/30',
  assigned: 'bg-[#D49A45]/10 text-[#9B6D22] dark:text-[#E5B869] border-[#D49A45]/25',
  accepted: 'bg-[#4E8B78]/14 text-[#265D51] dark:text-[#8CC0A7] border-[#4E8B78]/30',
  in_progress: 'bg-[#4E8B78]/18 text-[#183D35] dark:text-[#78A891] border-[#4E8B78]/35',
  on_hold: 'bg-[#D58B58]/14 text-[#A96030] dark:text-[#E8B98D] border-[#D58B58]/30',
  completed: 'bg-[#3C8967]/15 text-[#276348] dark:text-[#6CC49D] border-[#3C8967]/30',
  rejected: 'bg-[#C65C55]/12 text-[#A7443E] dark:text-[#E88C86] border-[#C65C55]/30',
};

const PROCESSING_STYLES: Record<ProcessingStatus, string> = {
  pending: 'bg-[#D49A45]/12 text-[#9B6D22] dark:text-[#E5B869] border-[#D49A45]/25',
  processing: 'bg-[#4E8B78]/15 text-[#183D35] dark:text-[#78A891] border-[#4E8B78]/30',
  processed: 'bg-[#3C8967]/15 text-[#276348] dark:text-[#6CC49D] border-[#3C8967]/30',
  failed: 'bg-[#C65C55]/12 text-[#A7443E] dark:text-[#E88C86] border-[#C65C55]/30',
};

const PROCESSING_LABELS: Record<ProcessingStatus, string> = {
  pending: 'Pending', processing: 'Processing', processed: 'Processed', failed: 'Failed',
};

const ROLE_STYLES: Record<UserRole, string> = {
  admin: 'bg-[#183D35]/10 dark:bg-[#78A891]/18 text-[#183D35] dark:text-[#78A891] border-[#183D35]/20 dark:border-[#78A891]/30',
  worker: 'bg-[#D58B58]/15 dark:bg-[#D5A46B]/18 text-[#9E5B2D] dark:text-[#D5A46B] border-[#D58B58]/30',
  student: 'bg-[#E9EEE7] dark:bg-[#2B3631] text-[#2B5447] dark:text-[#A8C9B8] border-[#D1DDD3] dark:border-[#3E4E46]',
  teacher: 'bg-[#4E8B78]/14 dark:bg-[#4E8B78]/20 text-[#235446] dark:text-[#89BFA8] border-[#4E8B78]/30',
};

interface BadgeProps {
  children: ReactNode;
  className?: string;
}

export function Badge({ children, className = '' }: BadgeProps) {
  return <span className={`badge border ${className}`}>{children}</span>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge className={PRIORITY_STYLES[priority]}>{PRIORITY_LABELS[priority]}</Badge>;
}

export function StatusBadge({ status }: { status: WorkOrderStatus }) {
  return <Badge className={STATUS_STYLES[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function ProcessingBadge({ status }: { status: ProcessingStatus }) {
  return <Badge className={PROCESSING_STYLES[status]}>{PROCESSING_LABELS[status]}</Badge>;
}

export function RoleBadge({ role }: { role: UserRole }) {
  return <Badge className={ROLE_STYLES[role]}>{ROLE_LABELS[role]}</Badge>;
}

export function ConfidenceBadge({ confidence, threshold = 60 }: { confidence: number; threshold?: number }) {
  const isLow = confidence < threshold;
  return (
    <span
      className={`badge border ${
        isLow
          ? 'bg-[#D49A45]/14 text-[#9B6D22] dark:text-[#E5B869] border-[#D49A45]/30'
          : 'bg-[#3C8967]/12 text-[#276348] dark:text-[#6CC49D] border-[#3C8967]/25'
      }`}
    >
      {confidence}%{isLow && ' · Review'}
    </span>
  );
}

export function DeptBadge({ dept }: { dept: string }) {
  return (
    <Badge className="bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-subtle)]">
      {dept}
    </Badge>
  );
}
