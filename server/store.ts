import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AssessmentImportJob,
  AssessmentRecord,
  AuditLogEntry,
  BuddyActionProposal,
  BuddyChatMessage,
  ConsentState,
  LearningResource,
  NotificationItem,
  ParentConferenceBooking,
  ParentCopilotMessage,
  ParentTeacherMessage,
  RoadmapMilestone,
  SchoolRecord,
  TeacherCopilotProposal,
  TeacherInvitation,
  UserAccount,
} from './types.ts';

export class ImmutableRecordError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImmutableRecordError';
  }
}

export interface PersistedDatabase {
  users: Record<string, UserAccount>;
  sessions: Record<string, string>; // token -> userId
  schools: SchoolRecord[];
  assessments: AssessmentRecord[];
  importJobs: AssessmentImportJob[];
  consents: Record<string, ConsentState>;
  milestones: RoadmapMilestone[];
  proposals: BuddyActionProposal[];
  chatMessages: BuddyChatMessage[];
  teacherInvitations: TeacherInvitation[];
  teacherCopilotMessages: BuddyChatMessage[];
  teacherCopilotProposals: TeacherCopilotProposal[];
  resources: LearningResource[];
  notifications: NotificationItem[];
  parentMessages: ParentTeacherMessage[];
  parentConferences: ParentConferenceBooking[];
  parentCopilotMessages: ParentCopilotMessage[];
  signedGuardianEvents: Record<string, string>;
  auditLogs: AuditLogEntry[];
  nextAuditId: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'futurefit-ledger.json');

export const DEMO_VERIFIED_USER_ID = '22222222-2222-4222-8222-222222222222';
export const DEMO_TEACHER_USER_ID = '33333333-3333-4333-8333-333333333333';
export const DEMO_PARENT_USER_ID = '44444444-4444-4444-8444-444444444444';
export const DEMO_ADMIN_USER_ID = '66666666-6666-4666-8666-666666666666';
export const DEMO_LEARNER_2_ID = '22222222-2222-4222-8222-222222222202';
export const DEMO_LEARNER_3_ID = '22222222-2222-4222-8222-222222222203';
export const DEMO_ONBOARDING_USER_ID = '55555555-5555-4555-8555-555555555555';

function hashString(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function createInitialSeed(): PersistedDatabase {
  const now = new Date().toISOString();

  const schools: SchoolRecord[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      schoolCode: 'KE-NRB-001',
      name: 'Greenwood High School',
      county: 'Nairobi',
      schoolType: 'National Secondary',
      verificationStatus: 'verified',
    },
    {
      id: '11111111-1111-4111-8111-222222222222',
      schoolCode: 'KE-KMB-014',
      name: "St. Mary's Academy",
      county: 'Kiambu',
      schoolType: 'Private Secondary',
      verificationStatus: 'verified',
    },
    {
      id: '11111111-1111-4111-8111-333333333333',
      schoolCode: 'KE-NKU-008',
      name: 'Hillcrest Secondary School',
      county: 'Nakuru',
      schoolType: 'Extra-County Secondary',
      verificationStatus: 'verified',
    },
  ];

  const alexUser: UserAccount = {
    id: DEMO_VERIFIED_USER_ID,
    email: 'alex.kamau@greenwood.synth.ke',
    phoneE164: '+254700000101',
    passwordHash: hashString('FutureFitDemo!2026'),
    contactVerifiedAt: now,
    firstName: 'Alex',
    middleName: 'Mwangi',
    surname: 'Kamau',
    dateOfBirth: '2010-05-14',
    isMinor: true,
    learningStage: 'Grade 10',
    role: 'learner',
    schoolId: schools[0].id,
    schoolName: schools[0].name,
    schoolStatus: 'verified',
    learnerUpi: 'SYNTH-UPI-KE-0001',
    upiAuthoritySource: 'school_roster',
    upiStatus: 'verified',
    teacherLinkCode: 'FF-INV-9K4P',
    teacherName: 'Ms. Grace Achieng (TCH-482910)',
    teacherLinkStatus: 'active',
    guardianName: 'Samuel Kamau',
    guardianRelation: 'parent',
    guardianLinkStatus: 'verified',
    currentStage: 'S15_COMPLETED',
    completedStages: [
      'S02_REGISTER',
      'S03_CONTACT_VERIFY',
      'S04_CORE_IDENTITY',
      'S05_ROLE_SELECT',
      'S08_SCHOOL',
      'S09_UPI_LINK',
      'S10_ASSESSMENT',
      'S11_TEACHER_LINK',
      'S12_GUARDIAN_LINK',
      'S13_CONSENT_PRIVACY',
      'S14_PROFILE_REVIEW',
      'S15_COMPLETED',
    ],
    onboardingCompleted: true,
    interests: ['Science & Technology', 'Systems Design'],
    learningPreference: 'Hands-on building & guided visual walkthroughs',
    aspiration: 'Software Engineering',
    createdAt: now,
  };

  const alexAssessment: AssessmentRecord = {
    id: '99999999-9999-4999-8999-999999999901',
    learnerUserId: DEMO_VERIFIED_USER_ID,
    schoolId: schools[0].id,
    title: 'Future Fit Comprehensive Psychometric Profile',
    version: 1,
    supersedesRecordId: null,
    provenanceType: 'direct_api',
    authenticityStatus: 'verified',
    certifiedBy: 'Future Fit Assessment Connector',
    certifiedAt: now,
    sha256Hash: hashString('SYNTH-UPI-KE-0001-V1-IMMUTABLE'),
    dimensions: [
      {
        id: 'dim-1',
        dimensionType: 'strength',
        dimensionKey: 'analytical_thinking',
        displayLabel: 'Analytical Thinking',
        scoreNumeric: 89,
        scoreBand: 'High Aptitude',
      },
      {
        id: 'dim-2',
        dimensionType: 'strength',
        dimensionKey: 'problem_solving',
        displayLabel: 'Systems Problem Solving',
        scoreNumeric: 86,
        scoreBand: 'Strong',
      },
      {
        id: 'dim-3',
        dimensionType: 'aptitude',
        dimensionKey: 'numerical_reasoning',
        displayLabel: 'Numerical & Logic Reasoning',
        scoreNumeric: 84,
        scoreBand: 'Above Benchmark',
      },
      {
        id: 'dim-4',
        dimensionType: 'interest',
        dimensionKey: 'tech_design',
        displayLabel: 'Technology & Product Design',
        scoreNumeric: 91,
        scoreBand: 'Primary Interest',
      },
      {
        id: 'dim-5',
        dimensionType: 'development_area',
        dimensionKey: 'public_speaking',
        displayLabel: 'Technical Storytelling & Presentation',
        scoreNumeric: 66,
        scoreBand: 'Growth Focus',
      },
      {
        id: 'dim-6',
        dimensionType: 'career_match',
        dimensionKey: 'software_engineering',
        displayLabel: 'Software Engineering',
        scoreNumeric: 92,
        scoreBand: 'Primary Career Match',
      },
      {
        id: 'dim-7',
        dimensionType: 'career_match',
        dimensionKey: 'data_science',
        displayLabel: 'Data Science & AI Systems',
        scoreNumeric: 87,
        scoreBand: 'Strong Career Match',
      },
    ],
    createdAt: now,
  };

  const milestones: RoadmapMilestone[] = [
    {
      id: 'ms-1',
      learnerUserId: DEMO_VERIFIED_USER_ID,
      title: 'Learn basic Python & algorithmic logic',
      category: 'Software Engineering',
      dueDays: 0,
      isCompleted: true,
      sourceType: 'learner',
      completedAt: now,
      createdAt: now,
    },
    {
      id: 'ms-2',
      learnerUserId: DEMO_VERIFIED_USER_ID,
      title: 'Complete a problem-solving web mini-project',
      category: 'Software Engineering',
      dueDays: 0,
      isCompleted: true,
      sourceType: 'learner',
      completedAt: now,
      createdAt: now,
    },
    {
      id: 'ms-3',
      learnerUserId: DEMO_VERIFIED_USER_ID,
      title: 'Explore Kenyan & global university computing pathways',
      category: 'Career Exploration',
      dueDays: 7,
      isCompleted: false,
      sourceType: 'teacher',
      completedAt: null,
      createdAt: now,
    },
    {
      id: 'ms-4',
      learnerUserId: DEMO_VERIFIED_USER_ID,
      title: 'Join Greenwood STEM coding club showcase',
      category: 'Portfolio',
      dueDays: 14,
      isCompleted: false,
      sourceType: 'learner',
      completedAt: null,
      createdAt: now,
    },
    {
      id: 'ms-b1',
      learnerUserId: DEMO_LEARNER_2_ID,
      title: 'Sketch wireframes for a school library companion app',
      category: 'Digital Product & UX Design',
      dueDays: 0,
      isCompleted: true,
      sourceType: 'learner',
      completedAt: now,
      createdAt: now,
    },
    {
      id: 'ms-b2',
      learnerUserId: DEMO_LEARNER_2_ID,
      title: 'Conduct 3 peer usability interviews in Grade 10B',
      category: 'User Research',
      dueDays: 5,
      isCompleted: false,
      sourceType: 'teacher',
      completedAt: null,
      createdAt: now,
    },
  ];

  const resources: LearningResource[] = [
    {
      id: 'res-1',
      title: 'Getting Started with Software Engineering',
      resourceType: 'video',
      metaLabel: 'Video · 12 min',
      description: 'How analytical thinking translates into building real-world digital systems.',
      tag: 'Software Engineering',
      durationMinutes: 12,
    },
    {
      id: 'res-2',
      title: 'University STEM Pathways in East Africa',
      resourceType: 'guide',
      metaLabel: 'PDF · 15 pages',
      description: 'Subject combinations, portfolio tips, and scholarship readiness for Grade 10–12.',
      tag: 'Career Exploration',
      durationMinutes: 18,
    },
    {
      id: 'res-3',
      title: 'Presenting Your Technical Projects Clearly',
      resourceType: 'video',
      metaLabel: 'Video · 9 min',
      description: 'Practical communication exercises tailored to your Technical Storytelling growth area.',
      tag: 'Growth Focus',
      durationMinutes: 9,
    },
    {
      id: 'res-4',
      title: 'Understanding Your Psychometric Profile',
      resourceType: 'guide',
      metaLabel: 'Guide · 8 pages',
      description: 'How Future Fit measures strengths, aptitudes, and learning preferences transparently.',
      tag: 'Assessment Literacy',
      durationMinutes: 10,
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      userId: DEMO_VERIFIED_USER_ID,
      category: 'career',
      title: 'New career match unlocked',
      body: 'Software Engineering (92% alignment) matches your verified Analytical Thinking profile.',
      isRead: false,
      createdAt: now,
    },
    {
      id: 'notif-2',
      userId: DEMO_VERIFIED_USER_ID,
      category: 'assessment',
      title: 'Psychometric profile verified',
      body: 'Version 1 of your Future Fit report was certified via Greenwood High School.',
      isRead: false,
      createdAt: now,
    },
    {
      id: 'notif-3',
      userId: DEMO_VERIFIED_USER_ID,
      category: 'governance',
      title: 'Guardian link active',
      body: 'Samuel Kamau is verified under Kenya DPA 2019 minor protections.',
      isRead: true,
      createdAt: now,
    },
  ];

  const graceTeacher: UserAccount = {
    id: DEMO_TEACHER_USER_ID,
    email: 'grace.achieng@greenwood.synth.ke',
    phoneE164: '+254700000303',
    passwordHash: hashString('FutureFitTeacher!2026'),
    contactVerifiedAt: now,
    firstName: 'Grace',
    middleName: 'Atieno',
    surname: 'Achieng',
    dateOfBirth: '1988-09-12',
    isMinor: false,
    learningStage: 'Senior Secondary Educator',
    role: 'teacher',
    schoolId: schools[0].id,
    schoolName: schools[0].name,
    schoolStatus: 'verified',
    learnerUpi: null,
    upiAuthoritySource: null,
    upiStatus: 'none',
    teacherCode: 'TCH-482910',
    teacherDesignation: 'STEM & Career Guidance Lead',
    teacherSubjects: ['Computer Studies', 'Mathematics'],
    teacherGrades: ['Grade 10B', 'Grade 11A'],
    teacherDevelopmentGoals: ['Differentiated STEM Guidance', 'Curriculum Alignment'],
    teacherVerificationStatus: 'verified',
    teacherLinkCode: null,
    teacherName: 'Ms. Grace Achieng (TCH-482910)',
    teacherLinkStatus: 'active',
    guardianName: null,
    guardianRelation: null,
    guardianLinkStatus: 'none',
    currentStage: 'S15_COMPLETED',
    completedStages: [
      'S02_REGISTER',
      'S03_CONTACT_VERIFY',
      'S04_CORE_IDENTITY',
      'S05_ROLE_SELECT',
      'S08_SCHOOL',
      'S10T_TEACHER_ID',
      'S13_CONSENT_PRIVACY',
      'S14_PROFILE_REVIEW',
      'S15_COMPLETED',
    ],
    onboardingCompleted: true,
    interests: ['Curriculum Alignment', 'Differentiated Support', 'Career Guidance'],
    learningPreference: 'Cohort insights',
    aspiration: 'STEM Mentorship',
    createdAt: now,
  };

  const brendaLearner: UserAccount = {
    id: DEMO_LEARNER_2_ID,
    email: 'brenda.wanjiru@greenwood.synth.ke',
    phoneE164: '+254700000202',
    passwordHash: hashString('FutureFitDemo!2026'),
    contactVerifiedAt: now,
    firstName: 'Brenda',
    middleName: '',
    surname: 'Wanjiru',
    dateOfBirth: '2010-11-03',
    isMinor: true,
    learningStage: 'Grade 10B',
    role: 'learner',
    schoolId: schools[0].id,
    schoolName: schools[0].name,
    schoolStatus: 'verified',
    learnerUpi: 'SYNTH-UPI-KE-0002',
    upiAuthoritySource: 'school_roster',
    upiStatus: 'verified',
    teacherLinkCode: 'FF-INV-9K4P',
    teacherName: 'Ms. Grace Achieng (TCH-482910)',
    teacherLinkStatus: 'active',
    guardianName: 'Esther Wanjiru',
    guardianRelation: 'parent',
    guardianLinkStatus: 'verified',
    currentStage: 'S15_COMPLETED',
    completedStages: ['S15_COMPLETED'],
    onboardingCompleted: true,
    interests: ['Arts & Creativity', 'Digital Media'],
    learningPreference: 'Visual Diagrams & Storytelling',
    aspiration: 'Digital Product & UX Design',
    createdAt: now,
  };

  const brianLearner: UserAccount = {
    id: DEMO_LEARNER_3_ID,
    email: 'brian.ochieng@greenwood.synth.ke',
    phoneE164: '+254700000203',
    passwordHash: hashString('FutureFitDemo!2026'),
    contactVerifiedAt: now,
    firstName: 'Brian',
    middleName: '',
    surname: 'Ochieng',
    dateOfBirth: '2009-02-22',
    isMinor: true,
    learningStage: 'Grade 11A',
    role: 'learner',
    schoolId: schools[0].id,
    schoolName: schools[0].name,
    schoolStatus: 'verified',
    learnerUpi: 'SYNTH-UPI-KE-0003',
    upiAuthoritySource: 'school_roster',
    upiStatus: 'verified',
    teacherLinkCode: 'FF-INV-9K4P',
    teacherName: 'Ms. Grace Achieng (TCH-482910)',
    teacherLinkStatus: 'pending',
    guardianName: 'Peter Ochieng',
    guardianRelation: 'parent',
    guardianLinkStatus: 'verified',
    currentStage: 'S15_COMPLETED',
    completedStages: ['S15_COMPLETED'],
    onboardingCompleted: true,
    interests: ['Business & Finance'],
    learningPreference: 'Structured Quantitative Analysis',
    aspiration: 'FinTech & Quantitative Analysis',
    createdAt: now,
  };

  const brianAssessment: AssessmentRecord = {
    id: '99999999-9999-4999-8999-999999999903',
    learnerUserId: DEMO_LEARNER_3_ID,
    schoolId: schools[0].id,
    title: 'Future Fit Psychometric Profile',
    version: 1,
    supersedesRecordId: null,
    provenanceType: 'direct_api',
    authenticityStatus: 'verified',
    certifiedBy: 'Future Fit Assessment Connector',
    certifiedAt: now,
    sha256Hash: hashString('SYNTH-UPI-KE-0003-V1-IMMUTABLE'),
    dimensions: [
      {
        id: 'dim-b-1',
        dimensionType: 'strength',
        dimensionKey: 'quantitative_reasoning',
        displayLabel: 'Quantitative Analysis',
        scoreNumeric: 88,
        scoreBand: 'High Aptitude',
      },
      {
        id: 'dim-b-2',
        dimensionType: 'career_match',
        dimensionKey: 'fintech',
        displayLabel: 'FinTech & Quantitative Analysis',
        scoreNumeric: 85,
        scoreBand: 'Strong Career Match',
      },
    ],
    createdAt: now,
  };

  const brendaAssessment: AssessmentRecord = {
    id: '99999999-9999-4999-8999-999999999902',
    learnerUserId: DEMO_LEARNER_2_ID,
    schoolId: schools[0].id,
    title: 'Future Fit Comprehensive Psychometric Profile',
    version: 1,
    supersedesRecordId: null,
    provenanceType: 'direct_api',
    authenticityStatus: 'verified',
    certifiedBy: 'Future Fit Assessment Connector',
    certifiedAt: now,
    sha256Hash: hashString('SYNTH-UPI-KE-0002-V1-IMMUTABLE'),
    dimensions: [
      {
        id: 'dim-br-1',
        dimensionType: 'strength',
        dimensionKey: 'creative_synthesis',
        displayLabel: 'Creative Problem Framing',
        scoreNumeric: 93,
        scoreBand: 'High Aptitude',
      },
      {
        id: 'dim-br-2',
        dimensionType: 'strength',
        dimensionKey: 'visual_storytelling',
        displayLabel: 'Visual Communication & Storytelling',
        scoreNumeric: 90,
        scoreBand: 'Strong',
      },
      {
        id: 'dim-br-3',
        dimensionType: 'interest',
        dimensionKey: 'digital_product_design',
        displayLabel: 'Human-Centered Design',
        scoreNumeric: 89,
        scoreBand: 'Primary Interest',
      },
      {
        id: 'dim-br-4',
        dimensionType: 'development_area',
        dimensionKey: 'quantitative_modeling',
        displayLabel: 'Structured Quantitative Modeling',
        scoreNumeric: 70,
        scoreBand: 'Growth Focus',
      },
      {
        id: 'dim-br-5',
        dimensionType: 'career_match',
        dimensionKey: 'ux_product_design',
        displayLabel: 'Digital Product & UX Design',
        scoreNumeric: 91,
        scoreBand: 'Primary Career Match',
      },
    ],
    createdAt: now,
  };

  const brendaPendingUpload: AssessmentRecord = {
    id: '99999999-9999-4999-8999-999999999904',
    learnerUserId: DEMO_LEARNER_2_ID,
    schoolId: schools[0].id,
    title: 'Uploaded Term 2 Career Aptitude Supplement (PDF Scan)',
    version: 2,
    supersedesRecordId: brendaAssessment.id,
    provenanceType: 'user_upload_human_verified',
    authenticityStatus: 'pending_review',
    certifiedBy: null,
    certifiedAt: null,
    sha256Hash: hashString('SYNTH-UPI-KE-0002-V2-UPLOAD-PENDING'),
    dimensions: [
      {
        id: 'dim-br-u1',
        dimensionType: 'strength',
        dimensionKey: 'creative_synthesis',
        displayLabel: 'Creative Problem Framing',
        scoreNumeric: 94,
        scoreBand: 'Candidate (Pending Certification)',
      },
      {
        id: 'dim-br-u2',
        dimensionType: 'career_match',
        dimensionKey: 'interaction_design',
        displayLabel: 'Interaction & Media Architecture',
        scoreNumeric: 92,
        scoreBand: 'Candidate Match',
      },
    ],
    createdAt: now,
  };

  const samuelParent: UserAccount = {
    id: DEMO_PARENT_USER_ID,
    email: 'samuel.kamau@family.synth.ke',
    phoneE164: '+254700000404',
    passwordHash: hashString('FutureFitParent!2026'),
    contactVerifiedAt: now,
    firstName: 'Samuel',
    middleName: 'Kariuki',
    surname: 'Kamau',
    dateOfBirth: '1980-03-19',
    isMinor: false,
    learningStage: 'Parent / Legal Guardian',
    role: 'parent',
    schoolId: schools[0].id,
    schoolName: schools[0].name,
    schoolStatus: 'verified',
    learnerUpi: null,
    upiAuthoritySource: null,
    upiStatus: 'none',
    teacherLinkCode: null,
    teacherName: null,
    teacherLinkStatus: 'none',
    guardianName: null,
    guardianRelation: 'parent',
    guardianLinkStatus: 'verified',
    linkedLearnerIds: [DEMO_VERIFIED_USER_ID],
    guardianConsentAcknowledgedAt: now,
    currentStage: 'S15_COMPLETED',
    completedStages: ['S15_COMPLETED'],
    onboardingCompleted: true,
    interests: ['STEM University Readiness', 'Learner Safety'],
    learningPreference: 'Guardian summary',
    aspiration: 'Support Alex career exploration',
    createdAt: now,
  };

  const davidAdmin: UserAccount = {
    id: DEMO_ADMIN_USER_ID,
    email: 'david.omondi@greenwood.synth.ke',
    phoneE164: '+254700000505',
    passwordHash: hashString('FutureFitAdmin!2026'),
    contactVerifiedAt: now,
    firstName: 'David',
    middleName: 'Otieno',
    surname: 'Omondi',
    dateOfBirth: '1978-07-04',
    isMinor: false,
    learningStage: 'School Administrator',
    role: 'school_admin',
    schoolId: schools[0].id,
    schoolName: schools[0].name,
    schoolStatus: 'verified',
    learnerUpi: null,
    upiAuthoritySource: null,
    upiStatus: 'none',
    teacherCode: 'ADM-001042',
    teacherDesignation: 'Director of Academic Records & Guidance',
    teacherVerificationStatus: 'verified',
    teacherLinkCode: null,
    teacherName: null,
    teacherLinkStatus: 'none',
    guardianName: null,
    guardianRelation: null,
    guardianLinkStatus: 'none',
    currentStage: 'S15_COMPLETED',
    completedStages: ['S15_COMPLETED'],
    onboardingCompleted: true,
    interests: ['School Governance', 'Kenya DPA 2019 Compliance'],
    learningPreference: 'Institutional verification',
    aspiration: 'Verified School Nexus operations',
    createdAt: now,
  };

  const defaultInvitation: TeacherInvitation = {
    id: 'inv-9k4p',
    inviteCode: 'FF-INV-9K4P',
    teacherUserId: DEMO_TEACHER_USER_ID,
    teacherName: 'Ms. Grace Achieng',
    schoolId: schools[0].id,
    schoolName: schools[0].name,
    className: 'Grade 10B — Computer Studies',
    scopeType: 'class',
    maxUses: 35,
    usesCount: 2,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'active',
    createdAt: now,
  };

  return {
    users: {
      [alexUser.id]: alexUser,
      [graceTeacher.id]: graceTeacher,
      [samuelParent.id]: samuelParent,
      [davidAdmin.id]: davidAdmin,
      [brendaLearner.id]: brendaLearner,
      [brianLearner.id]: brianLearner,
    },
    sessions: {
      'demo-token-alex': alexUser.id,
      'demo-token-teacher': graceTeacher.id,
      'demo-token-parent': samuelParent.id,
      'demo-token-admin': davidAdmin.id,
    },
    schools,
    assessments: [alexAssessment, brendaAssessment, brendaPendingUpload, brianAssessment],
    importJobs: [],
    consents: {
      [alexUser.id]: {
        core_account_processing: true,
        psychometric_assessment: true,
        teacher_insight_sharing: true,
        guardian_visibility: true,
        buddy_ai_guidance: true,
        policyVersion: 'KE-DPA-2019-v1.2',
        updatedAt: now,
        updatedByUserId: alexUser.id,
      },
      [brendaLearner.id]: {
        core_account_processing: true,
        psychometric_assessment: true,
        teacher_insight_sharing: true,
        guardian_visibility: true,
        buddy_ai_guidance: true,
        policyVersion: 'KE-DPA-2019-v1.2',
        updatedAt: now,
        updatedByUserId: brendaLearner.id,
      },
      [brianLearner.id]: {
        core_account_processing: true,
        psychometric_assessment: true,
        teacher_insight_sharing: false, // Demonstrates Kenya DPA consent restriction
        guardian_visibility: true,
        buddy_ai_guidance: true,
        policyVersion: 'KE-DPA-2019-v1.2',
        updatedAt: now,
        updatedByUserId: brianLearner.id,
      },
      [graceTeacher.id]: {
        core_account_processing: true,
        psychometric_assessment: false,
        teacher_insight_sharing: true,
        guardian_visibility: false,
        buddy_ai_guidance: true,
        policyVersion: 'KE-DPA-2019-v1.2',
        updatedAt: now,
        updatedByUserId: graceTeacher.id,
      },
      [samuelParent.id]: {
        core_account_processing: true,
        psychometric_assessment: false,
        teacher_insight_sharing: false,
        guardian_visibility: true,
        buddy_ai_guidance: false,
        policyVersion: 'KE-DPA-2019-v1.2',
        updatedAt: now,
        updatedByUserId: samuelParent.id,
      },
      [davidAdmin.id]: {
        core_account_processing: true,
        psychometric_assessment: false,
        teacher_insight_sharing: false,
        guardian_visibility: false,
        buddy_ai_guidance: false,
        policyVersion: 'KE-DPA-2019-v1.2',
        updatedAt: now,
        updatedByUserId: davidAdmin.id,
      },
    },
    milestones,
    proposals: [],
    chatMessages: [
      {
        id: 'chat-welcome-1',
        learnerUserId: DEMO_VERIFIED_USER_ID,
        role: 'assistant',
        text: 'Hello Alex! Your verified Future Fit profile highlights strong Analytical Thinking and Technology & Product Design interests. Ask me to explain your results, explore careers, or suggest skills for your roadmap.',
        createdAt: now,
      },
    ],
    teacherInvitations: [defaultInvitation],
    teacherCopilotMessages: [
      {
        id: 'tchat-welcome-1',
        learnerUserId: DEMO_TEACHER_USER_ID,
        role: 'assistant',
        text: 'Good morning, Ms. Achieng. Teacher Copilot is grounded strictly in learners at Greenwood High School who have active teacher-sharing consent. Ask me to summarize cohort strengths or draft a differentiated class activity.',
        createdAt: now,
      },
    ],
    teacherCopilotProposals: [],
    resources,
    notifications,
    parentMessages: [
      {
        id: 'pmsg-seed-1',
        parentUserId: DEMO_PARENT_USER_ID,
        learnerId: DEMO_VERIFIED_USER_ID,
        mentorId: 'mentor-achieng',
        mentorName: 'Ms. Grace Achieng',
        sender: 'teacher',
        text: 'Hello Mr. Kamau — Alex did exceptionally well on today’s Big-O algorithmic complexity sprint and showed strong problem decomposition. I recommend exploring next term’s Data Structures & Robotics elective together.',
        createdAt: now,
      },
      {
        id: 'pmsg-seed-2',
        parentUserId: DEMO_PARENT_USER_ID,
        learnerId: DEMO_VERIFIED_USER_ID,
        mentorId: 'mentor-mwangi',
        mentorName: 'Mr. Daniel Mwangi',
        sender: 'teacher',
        text: 'Logged Term 2 Mathematics Core feedback: Alex scored 88% on Algebra & Functions and is ready for introductory discrete math enrichment.',
        createdAt: now,
      },
    ],
    parentConferences: [],
    parentCopilotMessages: [
      {
        id: 'pcopilot-seed-1',
        parentUserId: DEMO_PARENT_USER_ID,
        learnerId: DEMO_VERIFIED_USER_ID,
        role: 'assistant',
        text: 'Good day, Samuel! Alex is pacing well on the Software Engineering & STEM track. Ask me for tonight’s dinner conversation prompts, low-stress encouragement tips for Hash Maps & Memory Allocation, or guidance on Term 2 CBC subject alignment.',
        createdAt: now,
      },
    ],
    signedGuardianEvents: {},
    auditLogs: [
      {
        id: 1,
        actorUserId: DEMO_VERIFIED_USER_ID,
        actorRole: 'learner',
        action: 'assessment_record_certified_v1',
        targetTable: 'assessment_records',
        targetId: alexAssessment.id,
        decision: 'recorded',
        reason: 'Initial synthetic cohort baseline verified via Future Fit Assessment Connector.',
        occurredAt: now,
      },
      {
        id: 2,
        actorUserId: DEMO_TEACHER_USER_ID,
        actorRole: 'teacher',
        action: 'teacher_id_verified',
        targetTable: 'teacher_identifiers',
        targetId: DEMO_TEACHER_USER_ID,
        decision: 'allow',
        reason: 'Educator identity TCH-482910 verified for Greenwood High School.',
        occurredAt: now,
      },
    ],
    nextAuditId: 3,
  };
}

class FutureFitStore {
  private db: PersistedDatabase;

  constructor() {
    this.db = this.load();
  }

  private load(): PersistedDatabase {
    const seeded = createInitialSeed();
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
        const existingAssessments = parsed.assessments ?? [];
        const existingAssessmentIds = new Set(existingAssessments.map((a) => a.id));
        const mergedAssessments = [
          ...existingAssessments,
          ...seeded.assessments.filter((a) => !existingAssessmentIds.has(a.id)),
        ];

        const existingMilestones = parsed.milestones ?? [];
        const existingMilestoneIds = new Set(existingMilestones.map((m) => m.id));
        const mergedMilestones = [
          ...existingMilestones,
          ...seeded.milestones.filter((m) => !existingMilestoneIds.has(m.id)),
        ];

        const hydrated: PersistedDatabase = {
          ...seeded,
          ...parsed,
          users: { ...seeded.users, ...(parsed.users ?? {}) },
          sessions: { ...seeded.sessions, ...(parsed.sessions ?? {}) },
          consents: { ...seeded.consents, ...(parsed.consents ?? {}) },
          assessments: mergedAssessments,
          milestones: mergedMilestones,
          teacherInvitations:
            parsed.teacherInvitations && parsed.teacherInvitations.length > 0
              ? parsed.teacherInvitations
              : seeded.teacherInvitations,
          teacherCopilotMessages:
            parsed.teacherCopilotMessages && parsed.teacherCopilotMessages.length > 0
              ? parsed.teacherCopilotMessages
              : seeded.teacherCopilotMessages,
          teacherCopilotProposals: parsed.teacherCopilotProposals ?? [],
          parentMessages:
            parsed.parentMessages && parsed.parentMessages.length > 0
              ? parsed.parentMessages
              : seeded.parentMessages,
          parentConferences: parsed.parentConferences ?? [],
          parentCopilotMessages:
            parsed.parentCopilotMessages && parsed.parentCopilotMessages.length > 0
              ? parsed.parentCopilotMessages
              : seeded.parentCopilotMessages,
          signedGuardianEvents: parsed.signedGuardianEvents ?? {},
        };
        return hydrated;
      }
    } catch {
      // Fallback to fresh seed if file unreadable
    }
    this.persist(seeded);
    return seeded;
  }

  private persist(data: PersistedDatabase = this.db): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // Safe in-memory fallback on read-only environments
    }
  }

  public save(): void {
    this.persist();
  }

  public getDb(): PersistedDatabase {
    return this.db;
  }

  public resetDemo(): void {
    this.db = createInitialSeed();
    this.persist();
  }

  public recordAudit(entry: Omit<AuditLogEntry, 'id' | 'occurredAt'>): AuditLogEntry {
    const row: AuditLogEntry = {
      ...entry,
      id: this.db.nextAuditId++,
      occurredAt: new Date().toISOString(),
    };
    this.db.auditLogs.unshift(row);
    if (this.db.auditLogs.length > 200) {
      this.db.auditLogs.length = 200;
    }
    this.persist();
    return row;
  }

  /**
   * Assessment Immutability Enforcement:
   * Any attempt to mutate or delete an existing AssessmentRecord is rejected
   * and recorded as a 'deny' governance audit event.
   */
  public rejectAssessmentMutation(
    actorUserId: string,
    recordId: string,
    operation: 'UPDATE' | 'DELETE'
  ): never {
    this.recordAudit({
      actorUserId,
      actorRole: 'learner',
      action: `assessment_${operation.toLowerCase()}_blocked`,
      targetTable: 'assessment_records',
      targetId: recordId,
      decision: 'deny',
      reason: `Psychometric assessment records are immutable; ${operation} is strictly forbidden.`,
    });
    throw new ImmutableRecordError(
      'Assessment records and psychometric scores are immutable. Create a new versioned assessment instead.'
    );
  }

  public createAssessmentVersion(params: {
    learnerUserId: string;
    schoolId: string | null;
    title: string;
    provenanceType: AssessmentRecord['provenanceType'];
    authenticityStatus: AssessmentRecord['authenticityStatus'];
    certifiedBy: string | null;
    dimensions: AssessmentRecord['dimensions'];
    supersedesRecordId?: string | null;
  }): AssessmentRecord {
    const existing = this.db.assessments.filter(
      (a) => a.learnerUserId === params.learnerUserId
    );
    const maxVersion = existing.reduce((max, item) => Math.max(max, item.version), 0);

    const record: AssessmentRecord = {
      id: crypto.randomUUID(),
      learnerUserId: params.learnerUserId,
      schoolId: params.schoolId,
      title: params.title,
      version: maxVersion + 1,
      supersedesRecordId: params.supersedesRecordId ?? null,
      provenanceType: params.provenanceType,
      authenticityStatus: params.authenticityStatus,
      certifiedBy: params.certifiedBy,
      certifiedAt: params.authenticityStatus === 'verified' ? new Date().toISOString() : null,
      sha256Hash: hashString(JSON.stringify(params.dimensions) + Date.now()),
      dimensions: params.dimensions,
      createdAt: new Date().toISOString(),
    };

    this.db.assessments.unshift(record);
    this.recordAudit({
      actorUserId: params.learnerUserId,
      actorRole: 'learner',
      action: `assessment_created_v${record.version}`,
      targetTable: 'assessment_records',
      targetId: record.id,
      decision: 'recorded',
      reason: `Appended immutable assessment v${record.version} (${record.authenticityStatus}).`,
    });
    this.persist();
    return record;
  }
}

export const store = new FutureFitStore();
