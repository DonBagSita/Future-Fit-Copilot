import type {
  AssessmentRecord,
  OnboardingStage,
  ResolvedWorkspace,
  UserAccount,
} from './types.ts';

export function calculateIsMinor(dateOfBirth: string | null): boolean {
  if (!dateOfBirth) return true;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return true;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  return age < 18;
}

export function computeNextOnboardingStage(
  user: UserAccount,
  assessments: AssessmentRecord[]
): OnboardingStage {
  if (!user.contactVerifiedAt) return 'S03_CONTACT_VERIFY';
  if (!user.firstName.trim() || !user.surname.trim() || !user.dateOfBirth) {
    return 'S04_CORE_IDENTITY';
  }
  if (!user.role) return 'S05_ROLE_SELECT';
  if (user.schoolStatus === 'none') return 'S08_SCHOOL';
  if (user.role === 'learner') {
    if (user.upiStatus === 'none') return 'S09_UPI_LINK';
    const hasAttemptedAssessment =
      assessments.length > 0 || user.completedStages.includes('S10_ASSESSMENT');
    if (!hasAttemptedAssessment) return 'S10_ASSESSMENT';
    if (
      user.teacherLinkStatus === 'none' &&
      !user.completedStages.includes('S11_TEACHER_LINK')
    ) {
      return 'S11_TEACHER_LINK';
    }
    if (
      user.isMinor &&
      user.guardianLinkStatus === 'none' &&
      !user.completedStages.includes('S12_GUARDIAN_LINK')
    ) {
      return 'S12_GUARDIAN_LINK';
    }
  }
  if (user.role === 'teacher') {
    if (
      (!user.teacherCode || user.teacherVerificationStatus === 'none') &&
      !user.completedStages.includes('S10T_TEACHER_ID')
    ) {
      return 'S10T_TEACHER_ID';
    }
  }
  if (!user.completedStages.includes('S13_CONSENT_PRIVACY')) {
    return 'S13_CONSENT_PRIVACY';
  }
  if (!user.onboardingCompleted) return 'S14_PROFILE_REVIEW';
  return 'S15_COMPLETED';
}

export function resolveWorkspaceState(
  user: UserAccount,
  assessments: AssessmentRecord[]
): ResolvedWorkspace {
  if (!user.onboardingCompleted) {
    return {
      screen: 'RESUMABLE_ONBOARDING',
      stage: computeNextOnboardingStage(user, assessments),
      banner: null,
    };
  }
  if (user.schoolStatus === 'pending') {
    return {
      screen: 'VERIFICATION_PENDING_GATE',
      pendingType: 'school',
      banner: 'School membership verification is pending admin approval.',
    };
  }
  if (user.role === 'teacher') {
    return {
      screen: 'TEACHER_CATALYST',
      banner: null,
    };
  }
  if (user.role === 'parent') {
    return {
      screen: 'PARENT_PORTAL',
      banner: null,
    };
  }
  if (user.role === 'school_admin') {
    return {
      screen: 'SCHOOL_NEXUS',
      banner: null,
    };
  }
  const hasVerified = assessments.some((a) => a.authenticityStatus === 'verified');
  const hasPending = assessments.some((a) => a.authenticityStatus === 'pending_review');
  if (!hasVerified && hasPending) {
    return { screen: 'LEARNER_COMPASS', banner: 'ASSESSMENT_PENDING_REVIEW' };
  }
  if (!hasVerified) {
    return { screen: 'LEARNER_COMPASS', banner: 'ASSESSMENT_MISSING' };
  }
  if (user.teacherLinkStatus === 'pending') {
    return { screen: 'LEARNER_COMPASS', banner: 'TEACHER_PENDING' };
  }
  return { screen: 'LEARNER_COMPASS', banner: 'ASSESSMENT_IMPORTED' };
}

/**
 * ADR-001 Hybrid School UPI Adapter
 * Validates against known verified synthetic/school roster records first,
 * otherwise routes cleanly into School-Assisted Manual Verification without
 * blocking onboarding on unconfirmed external registry formats.
 */
const SYNTHETIC_SCHOOL_ROSTER: Record<
  string,
  { maskedName: string; learningStage: string; schoolId: string }
> = {
  'SYNTH-UPI-KE-0001': {
    maskedName: 'Alex K.',
    learningStage: 'Grade 10',
    schoolId: '11111111-1111-4111-8111-111111111111',
  },
  'FF-UPI-2026-8841': {
    maskedName: 'New L.',
    learningStage: 'Grade 10',
    schoolId: '11111111-1111-4111-8111-111111111111',
  },
  'FF-UPI-2026-4410': {
    maskedName: 'Amina W.',
    learningStage: 'Grade 11',
    schoolId: '11111111-1111-4111-8111-222222222222',
  },
};

export function verifyLearnerUpiHybrid(
  upiRaw: string,
  schoolId: string
):
  | {
      status: 'verified';
      authoritySource: 'school_roster';
      maskedName: string;
      learningStage: string;
    }
  | {
      status: 'manual_review_required';
      authoritySource: 'school_assisted';
      reason: string;
    } {
  const normalized = upiRaw.trim().toUpperCase();
  const match = SYNTHETIC_SCHOOL_ROSTER[normalized];
  if (match && (!schoolId || match.schoolId === schoolId || schoolId === '11111111-1111-4111-8111-111111111111')) {
    return {
      status: 'verified',
      authoritySource: 'school_roster',
      maskedName: match.maskedName,
      learningStage: match.learningStage,
    };
  }
  return {
    status: 'manual_review_required',
    authoritySource: 'school_assisted',
    reason:
      'UPI not matched in instant school roster; queued for School Admin verification per ADR-001.',
  };
}

/**
 * ADR-002 Extraction & Certification Gate
 * AI-assisted OCR may parse uploads, but uploaded documents NEVER self-certify
 * without human review confirmation.
 */
export function evaluateExtractionCertification(params: {
  sourceType: 'direct_api' | 'mobile_upload';
  extractedUpi: string | null;
  verifiedLearnerUpi: string | null;
  ocrConfidence: number;
}): { requiresHumanReview: boolean; reason: string } {
  if (params.sourceType === 'direct_api') {
    return {
      requiresHumanReview: false,
      reason: 'Retrieved directly from verified Future Fit Assessment Connector.',
    };
  }
  if (!params.extractedUpi || params.extractedUpi !== params.verifiedLearnerUpi) {
    return {
      requiresHumanReview: true,
      reason: 'Uploaded report UPI differs or is unverified; queued for human verification.',
    };
  }
  return {
    requiresHumanReview: true,
    reason: 'User-uploaded reports require human certification before altering intelligence profiles.',
  };
}
