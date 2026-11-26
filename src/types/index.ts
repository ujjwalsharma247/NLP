// Core TypeScript interfaces for Voice2Work role-based campus maintenance system

export type UserRole = 'student' | 'teacher' | 'worker' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department?: Department;
  designation?: string;
  available?: boolean;
}

export type ProcessingStatus = 'pending' | 'processing' | 'processed' | 'failed';

export type WorkOrderStatus =
  | 'pending_verification'
  | 'verified'
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'on_hold'
  | 'completed'
  | 'rejected';

export type Priority = 'critical' | 'high' | 'medium' | 'low';

export type Category =
  | 'plumbing'
  | 'electrical'
  | 'fan'
  | 'ac_cooling'
  | 'housekeeping'
  | 'it_support'
  | 'furniture'
  | 'structural'
  | 'water_cooler'
  | 'civil_maintenance'
  | 'maintenance'
  | 'general_maintenance'
  | (string & {});

export type Department =
  | 'Plumbing'
  | 'Electrical'
  | 'Housekeeping'
  | 'IT Support'
  | 'Civil Maintenance'
  | 'Maintenance'
  | 'General Maintenance'
  | (string & {});

export type FeedbackType =
  | 'transcription'
  | 'classification'
  | 'segmentation'
  | 'location'
  | 'duplicate_detection'
  | 'service_quality'
  | 'other';

export interface AudioMetadata {
  fileName?: string;
  fileSize?: number;
  duration?: number;
  format?: string;
  recordedAt?: string;
  method: 'recorded' | 'uploaded' | 'manual';
  transcriptionEngine?: 'web_speech_api' | 'manual_input' | 'none';
}

export interface StatusHistoryEntry {
  status: WorkOrderStatus;
  changedAt: string;
  changedBy?: string;
  note?: string;
}

export interface CorrectionHistoryEntry {
  field: string;
  previousValue: string;
  newValue: string;
  changedAt: string;
  changedBy?: string;
}

export interface DuplicateMatch {
  workOrderId: string;
  similarity: number;
  matchedOn: string[];
  resolution?: 'kept_both' | 'linked' | 'dismissed' | 'marked_duplicate';
}

export interface ProgressNote {
  id: string;
  note: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface ResourceRequest {
  id: string;
  item: string;
  quantity?: string;
  note?: string;
  status: 'requested' | 'approved';
  requestedBy: string;
  createdAt: string;
}

export interface CompletionEvidence {
  id: string;
  fileName: string;
  dataUrl?: string;
  caption?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface ClarificationReply {
  id: string;
  message: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  targetRole?: UserRole;
  targetUserId?: string;
  title: string;
  message: string;
  workOrderId?: string;
  reportId?: string;
  read: boolean;
  createdAt: string;
}

export interface Report {
  id: string;
  originalTranscript: string;
  normalizedTranscript: string;
  audioMetadata: AudioMetadata;
  createdAt: string;
  processingStatus: ProcessingStatus;
  linkedWorkOrderIds: string[];
  language?: string;
  submittedByUserId: string;
  submittedByName: string;
  submittedByRole: UserRole;
}

export interface WorkOrder {
  id: string;
  reportId: string;
  issue: string;
  description: string;
  location: string;
  department: Department;
  category: Category;
  duration?: string;
  priority: Priority;
  confidence: number;
  status: WorkOrderStatus;
  assignedWorkerId?: string;
  assignedTo?: string;
  submittedByUserId: string;
  submittedByName: string;
  submittedByRole: UserRole;
  duplicateMatches: DuplicateMatch[];
  linkedReportIds?: string[];
  createdAt: string;
  updatedAt: string;
  dueAt?: string;
  acceptedAt?: string;
  startedAt?: string;
  completedAt?: string;
  statusHistory: StatusHistoryEntry[];
  correctionHistory: CorrectionHistoryEntry[];
  progressNotes?: ProgressNote[];
  resourceRequests?: ResourceRequest[];
  completionEvidence?: CompletionEvidence[];
  clarificationReplies?: ClarificationReply[];
  flaggedForReview?: boolean;
  flagReason?: string;
  clarificationRequested?: boolean;
  clarificationNote?: string;
  priorityReason?: string;
  adminReviewed?: boolean;
  adminReviewNote?: string;
}

export interface Feedback {
  id: string;
  reportId?: string;
  workOrderId?: string;
  submittedByUserId?: string;
  submittedByName?: string;
  submittedByRole?: UserRole;
  feedbackType: FeedbackType;
  originalValue: string;
  correctedValue: string;
  comment?: string;
  createdAt: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  confidenceThreshold: number;
  duplicateThreshold: number;
  departments: Department[];
  categories: Category[];
  locations: string[];
  defaultAssignees: Record<string, string>;
}

export interface AppState {
  users: User[];
  reports: Report[];
  workOrders: WorkOrder[];
  feedback: Feedback[];
  notifications: AppNotification[];
  settings: AppSettings;
  demoDataLoaded: boolean;
}

export interface NLPStage {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  detail?: string;
}

export interface ExtractedIssue {
  issue: string;
  description: string;
  location: string;
  department: Department;
  category: Category;
  duration?: string;
  priority: Priority;
  priorityReason?: string;
  confidence: number;
  flaggedForReview: boolean;
  flagReason?: string;
}

export const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  pending_verification: 'Pending Verification',
  verified: 'Verified',
  assigned: 'Assigned',
  accepted: 'Accepted',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  completed: 'Completed',
  rejected: 'Rejected',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  worker: 'Maintenance Worker',
  admin: 'Admin',
};

export const CATEGORY_LABELS: Record<string, string> = {
  plumbing: 'Plumbing',
  electrical: 'Electrical & Lighting',
  fan: 'Fan',
  ac_cooling: 'AC / Cooling',
  housekeeping: 'Cleaning / Housekeeping',
  it_support: 'Internet / IT Support',
  furniture: 'Furniture',
  structural: 'Structural / Civil',
  water_cooler: 'Water Cooler',
  civil_maintenance: 'Civil Maintenance',
  maintenance: 'Maintenance',
  general_maintenance: 'General Maintenance',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  confidenceThreshold: 60,
  duplicateThreshold: 70,
  departments: [
    'Plumbing', 'Electrical', 'Housekeeping', 'IT Support',
    'Civil Maintenance', 'Maintenance', 'General Maintenance',
  ],
  categories: [
    'plumbing', 'electrical', 'fan', 'ac_cooling', 'housekeeping',
    'it_support', 'furniture', 'structural', 'water_cooler', 'general_maintenance',
  ],
  locations: [
    'Hostel A', 'Hostel B', 'Hostel C', 'Hostel D',
    'Main Building', 'Academic Block 1', 'Academic Block 2',
    'Library', 'Canteen', 'Laboratory 1', 'Laboratory 2',
    'Ground Floor', 'First Floor', 'Second Floor', 'Third Floor',
    'Washroom', 'Common Room', 'Corridor', 'Classroom',
    'Computer Lab', 'Director Office', 'Admin Block',
  ],
  defaultAssignees: {
    'Plumbing': 'Ramesh Kumar',
    'Electrical': 'Suresh Sharma',
    'Housekeeping': 'Meena Devi',
    'IT Support': 'Ajay Verma',
    'Civil Maintenance': 'Bhupesh Singh',
    'Maintenance': 'Dinesh Patel',
    'General Maintenance': '',
  },
};
