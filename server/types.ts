export type RoleType = 'learner' | 'teacher' | 'parent' | 'school_admin';

export type OnboardingStage =
  | 'S02_REGISTER'
  | 'S03_CONTACT_VERIFY'
  | 'S04_CORE_IDENTITY'
  | 'S05_ROLE_SELECT'
  | 'S08_SCHOOL'
  | 'S09_UPI_LINK'
  | 'S10_ASSESSMENT'
  | 'S11_TEACHER_LINK'
  | 'S12_GUARDIAN_LINK'
  | 'S10T_TEACHER_ID'
  | 'S13_CONSENT_PRIVACY'
  | 'S14_PROFILE_REVIEW'
  | 'S15_COMPLETED';

export type ConsentPurpose =
  | 'core_account_processing'
  | 'psychometric_assessment'
  | 'teacher_insight_sharing'
  | 'guardian_visibility'
  | 'buddy_ai_guidance';

export interface UserAccount {
  id: string;
  email: string | null;
  phoneE164: string | null;
  passwordHash: string;
  contactVerifiedAt: string | null;
  firstName: string;
  middleName: string;
  surname: string;
  dateOfBirth: string | null;
  isMinor: boolean;
  learningStage: string;
  role: RoleType | null;
  schoolId: string | null;
  schoolName: string | null;
  schoolStatus: 'none' | 'pending' | 'verified';
  learnerUpi: string | null;
  upiAuthoritySource: 'school_roster' | 'school_assisted' | 'external_registry' | null;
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
  linkedLearnerIds?: string[];
  guardianConsentAcknowledgedAt?: string | null;
  currentStage: OnboardingStage;
  completedStages: OnboardingStage[];
  onboardingCompleted: boolean;
  interests: string[];
  learningPreference: string;
  aspiration: string;
  careerCluster?: string;
  learningPace?: 'fast_track' | 'balanced' | 'gentle';
  subjectBaseline?: Record<string, number>;
  createdAt: string;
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

export interface TeacherCopilotProposal {
  id: string;
  teacherUserId: string;
  className: string;
  title: string;
  briefDescription: string;
  dueDays: number;
  decision: 'pending' | 'approved' | 'rejected';
  decidedAt: string | null;
  createdAt: string;
}

export interface SchoolRecord {
  id: string;
  schoolCode: string;
  name: string;
  county: string;
  schoolType: string;
  verificationStatus: 'verified' | 'pending';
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
  schoolId: string | null;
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
  learnerUserId: string;
  sourceType: 'direct_api' | 'mobile_upload';
  fileName?: string;
  mimeType?: string;
  sha256Hash: string;
  status: 'preview_ready' | 'human_review' | 'confirmed' | 'rejected';
  reviewRequired: boolean;
  reviewReason: string;
  extractedSummary: {
    detectedName: string;
    detectedUpi: string | null;
    ocrConfidence: number;
    dimensions: AssessmentDimension[];
  };
  createdAt: string;
}

export interface ConsentState {
  core_account_processing: boolean;
  psychometric_assessment: boolean;
  teacher_insight_sharing: boolean;
  guardian_visibility: boolean;
  buddy_ai_guidance: boolean;
  policyVersion: string;
  updatedAt: string;
  updatedByUserId: string;
}

export interface RoadmapMilestone {
  id: string;
  learnerUserId: string;
  title: string;
  category: string;
  dueDays: number;
  isCompleted: boolean;
  sourceType: 'learner' | 'buddy_ai_approved' | 'teacher';
  completedAt: string | null;
  createdAt: string;
}

export interface BuddyActionProposal {
  id: string;
  learnerUserId: string;
  promptSummary: string;
  proposalTitle: string;
  proposedItems: Array<{ title: string; dueDays: number; category: string }>;
  decision: 'pending' | 'approved' | 'rejected';
  decidedAt: string | null;
  createdAt: string;
}

export interface BuddyChatMessage {
  id: string;
  learnerUserId: string;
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
  durationMinutes: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  category: 'career' | 'milestone' | 'assessment' | 'governance';
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  actorUserId: string | null;
  actorRole: string;
  action: string;
  targetTable: string;
  targetId: string | null;
  decision: 'allow' | 'deny' | 'recorded';
  reason: string;
  occurredAt: string;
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

export type ResolvedWorkspace =
  | {
      screen: 'RESUMABLE_ONBOARDING';
      stage: OnboardingStage;
      banner: null;
    }
  | {
      screen: 'VERIFICATION_PENDING_GATE';
      pendingType: 'school' | 'guardian';
      banner: string;
    }
  | {
      screen: 'TEACHER_CATALYST';
      banner: null;
    }
  | {
      screen: 'PARENT_PORTAL';
      banner: null;
    }
  | {
      screen: 'SCHOOL_NEXUS';
      banner: null;
    }
  | {
      screen: 'LEARNER_COMPASS';
      banner: 'ASSESSMENT_MISSING' | 'TEACHER_PENDING' | 'ASSESSMENT_PENDING_REVIEW' | 'ASSESSMENT_IMPORTED';
    };
