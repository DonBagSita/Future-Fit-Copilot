export type AppTab = 'home' | 'compass' | 'buddy' | 'roadmap' | 'profile';

export type TeacherTab = 'home' | 'learners' | 'copilot' | 'invitations' | 'profile';

export type ProfileSubView =
  | 'overview'
  | 'school'
  | 'history'
  | 'privacy'
  | 'notifications'
  | 'support';

export interface UserAccount {
  id: string;
  email: string | null;
  phoneE164: string | null;
  contactVerifiedAt: string | null;
  firstName: string;
  middleName: string;
  surname: string;
  dateOfBirth: string | null;
  isMinor: boolean;
  learningStage: string;
  role: 'learner' | 'teacher' | 'parent' | 'school_admin' | null;
  schoolId: string | null;
  schoolName: string | null;
  schoolStatus: 'none' | 'pending' | 'verified';
  learnerUpi: string | null;
  upiAuthoritySource: string | null;
  upiStatus: 'none' | 'pending' | 'verified';
  teacherCode?: string | null;
  teacherDesignation?: string | null;
  teacherSubjects?: string[];
  teacherGrades?: string[];
  teacherDevelopmentGoals?: string[];
  teacherVerificationStatus?: 'none' | 'pending' | 'verified';
  teacherLinkCode: string | null;
  teacherName: string | null;
  teacherLinkStatus: 'none' | 'pending' | 'active';
  guardianName: string | null;
  guardianRelation: 'parent' | 'legal_guardian' | null;
  guardianLinkStatus: 'none' | 'pending' | 'verified';
  guardianConsentAcknowledgedAt?: string | null;
  currentStage: string;
  completedStages: string[];
  onboardingCompleted: boolean;
  interests: string[];
  learningPreference: string;
  aspiration: string;
  careerCluster?: string;
  learningPace?: 'fast_track' | 'balanced' | 'gentle';
  subjectBaseline?: Record<string, number>;
}

export interface TeacherInvitation {
  id: string;
  inviteCode: string;
  teacherUserId: string;
  teacherName: string;
  schoolId: string;
  schoolName: string;
  className: string;
  scopeType: 'class' | 'learner';
  maxUses: number;
  usesCount: number;
  expiresAt: string;
  status: 'active' | 'revoked' | 'expired';
  createdAt: string;
}

export interface TeacherCohortLearner {
  id: string;
  fullName: string;
  learningStage: string;
  learnerUpi: string | null;
  linkStatus: 'active' | 'pending' | 'none';
  consentAllowed: boolean;
  assessmentStatus: 'verified' | 'pending';
  roadmapPct: number | null;
  insights: {
    reportTitle: string;
    version: number;
    dimensions: AssessmentDimension[];
  } | null;
}

export interface TeacherDashboardPayload {
  teacher: UserAccount;
  totalConnected: number;
  pendingLinks: number;
  consentAuthorizedCount: number;
  consentRestrictedCount: number;
  activeInvitationsCount: number;
  cohort: TeacherCohortLearner[];
  invitations: TeacherInvitation[];
  auditLogs: AuditLogEntry[];
}

export interface TeacherCopilotProposal {
  id: string;
  className: string;
  title: string;
  briefDescription: string;
  dueDays: number;
  decision: 'pending' | 'approved' | 'rejected';
  decidedAt: string | null;
}

export interface SchoolRecord {
  id: string;
  schoolCode: string;
  name: string;
  county: string;
  schoolType: string;
  verificationStatus: string;
}

export interface AssessmentDimension {
  id: string;
  dimensionType: 'strength' | 'interest' | 'aptitude' | 'development_area' | 'career_match';
  dimensionKey: string;
  displayLabel: string;
  scoreNumeric: number;
  scoreBand: string;
}

export interface AssessmentRecord {
  id: string;
  learnerUserId: string;
  title: string;
  version: number;
  supersedesRecordId: string | null;
  provenanceType: 'direct_api' | 'user_upload_human_verified' | 'native_session';
  authenticityStatus: 'verified' | 'pending_review' | 'superseded' | 'rejected';
  certifiedBy: string | null;
  certifiedAt: string | null;
  sha256Hash: string;
  dimensions: AssessmentDimension[];
  createdAt: string;
}

export interface AssessmentImportJob {
  id: string;
  sourceType: 'direct_api' | 'mobile_upload';
  fileName?: string;
  status: string;
  reviewRequired: boolean;
  reviewReason: string;
  extractedSummary: {
    detectedName: string;
    detectedUpi: string | null;
    ocrConfidence: number;
    dimensions: AssessmentDimension[];
  };
}

export interface ConsentState {
  core_account_processing: boolean;
  psychometric_assessment: boolean;
  teacher_insight_sharing: boolean;
  guardian_visibility: boolean;
  buddy_ai_guidance: boolean;
  policyVersion: string;
  updatedAt: string;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  category: string;
  dueDays: number;
  isCompleted: boolean;
  sourceType: 'learner' | 'buddy_ai_approved' | 'teacher';
  completedAt: string | null;
}

export interface BuddyActionProposal {
  id: string;
  proposalTitle: string;
  proposedItems: Array<{ title: string; dueDays: number; category: string }>;
  decision: 'pending' | 'approved' | 'rejected';
  decidedAt: string | null;
}

export interface BuddyChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  proposalId?: string;
  refusalTriggered?: boolean;
  createdAt: string;
}

export interface LearningResource {
  id: string;
  title: string;
  resourceType: 'video' | 'guide';
  metaLabel: string;
  description: string;
  tag: string;
}

export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  action: string;
  targetTable: string;
  decision: 'allow' | 'deny' | 'recorded';
  reason: string;
  occurredAt: string;
}

export interface DashboardPayload {
  user: UserAccount;
  resolved: {
    screen: string;
    stage?: string;
    banner: string | null;
  };
  progressPct: number;
  completedMilestones: number;
  totalMilestones: number;
  nextMilestone: RoadmapMilestone | null;
  assessments: AssessmentRecord[];
  consent: ConsentState;
  unreadNotifications: number;
}

export interface ParentTeacherMessage {
  id: string;
  parentUserId: string;
  learnerId: string;
  mentorId: string;
  mentorName: string;
  sender: 'teacher' | 'parent';
  text: string;
  createdAt: string;
}

export interface ParentConferenceBooking {
  id: string;
  parentUserId: string;
  learnerId: string;
  mentorName: string;
  conferenceType: 'one_on_one' | 'joint_multi_teacher';
  slotLabel: string;
  topic: string;
  status: 'confirmed';
  createdAt: string;
}

export interface ParentCopilotMessage {
  id: string;
  parentUserId: string;
  learnerId: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface ParentChildSummary {
  id: string;
  fullName: string;
  learningStage: string;
  schoolName: string | null;
  schoolStatus: string;
  learnerUpi: string | null;
  teacherName: string | null;
  teacherLinkStatus: string;
  aspiration: string;
  isMinor: boolean;
  guardianLinkStatus: string;
  guardianConsentAllowed: boolean;
  roadmapPct: number | null;
  completedMilestones: number | null;
  totalMilestones: number | null;
  upcomingMilestones: RoadmapMilestone[];
  completedMilestonesList: RoadmapMilestone[];
  insights: {
    reportTitle: string;
    version: number;
    certifiedBy: string | null;
    dimensions: AssessmentDimension[];
  } | null;
}

export interface ParentDashboardPayload {
  parent: UserAccount;
  children: ParentChildSummary[];
  messages: ParentTeacherMessage[];
  conferences: ParentConferenceBooking[];
  copilotMessages: ParentCopilotMessage[];
  signedEvents: Record<string, string>;
  auditLogs: AuditLogEntry[];
}

export interface SchoolAdminDashboardPayload {
  admin: UserAccount;
  school: SchoolRecord;
  stats: {
    totalLearners: number;
    totalTeachers: number;
    pendingCertifications: number;
    pendingMemberships: number;
  };
  pendingAssessments: Array<{
    id: string;
    learnerUserId: string;
    learnerName: string;
    learnerUpi: string;
    title: string;
    version: number;
    provenanceType: string;
    sha256Hash: string;
    dimensionCount: number;
    dimensions: AssessmentDimension[];
    createdAt: string;
  }>;
  pendingMemberships: Array<{
    id: string;
    fullName: string;
    role: string | null;
    learningStage: string;
    schoolStatus: string;
    learnerUpi: string | null;
    upiStatus: string;
    createdAt: string;
  }>;
  rosterSummary: Array<{
    id: string;
    fullName: string;
    role: string | null;
    identifier: string | null | undefined;
    learningStage: string;
    schoolStatus: string;
    verificationStatus: string | undefined;
  }>;
  auditLogs: AuditLogEntry[];
}
