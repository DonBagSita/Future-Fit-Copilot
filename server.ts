import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  generateGroundedBuddyResponse,
  generateParentCopilotResponse,
  generateTeacherCopilotResponse,
} from './server/gemini.ts';
import {
  calculateIsMinor,
  computeNextOnboardingStage,
  evaluateExtractionCertification,
  resolveWorkspaceState,
  verifyLearnerUpiHybrid,
} from './server/stateMachine.ts';
import {
  DEMO_ADMIN_USER_ID,
  DEMO_PARENT_USER_ID,
  DEMO_TEACHER_USER_ID,
  DEMO_VERIFIED_USER_ID,
  ImmutableRecordError,
  store,
} from './server/store.ts';
import type { OnboardingStage, RoleType, UserAccount } from './server/types.ts';

dotenv.config();

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '10mb' }));

function getSessionUser(req: express.Request): UserAccount | null {
  const authHeader = req.header('authorization');
  const tokenHeader = req.header('x-ff-session');
  const rawToken =
    tokenHeader ||
    (authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
  if (!rawToken) return null;
  const db = store.getDb();
  const userId = db.sessions[rawToken];
  if (!userId) return null;
  return db.users[userId] ?? null;
}

function requireUser(
  req: express.Request,
  res: express.Response
): UserAccount | null {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({
      code: 'UNAUTHORIZED',
      message: 'Valid session token is required.',
    });
    return null;
  }
  return user;
}

function markStageComplete(user: UserAccount, stage: OnboardingStage): void {
  if (!user.completedStages.includes(stage)) {
    user.completedStages.push(stage);
  }
}

// ============================================================================
// AUTHENTICATION & DEMO SESSION ENDPOINTS
// ============================================================================
app.post('/api/auth/demo-session', (req, res) => {
  const { mode } = req.body as {
    mode?: 'verified' | 'teacher' | 'parent' | 'school_admin' | 'new_onboarding';
  };
  const db = store.getDb();

  if (mode === 'teacher') {
    const teacher = db.users[DEMO_TEACHER_USER_ID];
    return res.json({ token: 'demo-token-teacher', user: teacher });
  }

  if (mode === 'parent') {
    const parent = db.users[DEMO_PARENT_USER_ID];
    return res.json({ token: 'demo-token-parent', user: parent });
  }

  if (mode === 'school_admin') {
    const admin = db.users[DEMO_ADMIN_USER_ID];
    return res.json({ token: 'demo-token-admin', user: admin });
  }

  if (mode === 'new_onboarding') {
    const newId = crypto.randomUUID();
    const now = new Date().toISOString();
    const newUser: UserAccount = {
      id: newId,
      email: `user.${newId.slice(0, 6)}@futurefit.synth.ke`,
      phoneE164: '+254712345678',
      passwordHash: 'demo',
      contactVerifiedAt: null,
      firstName: '',
      middleName: '',
      surname: '',
      dateOfBirth: null,
      isMinor: true,
      learningStage: 'Grade 10',
      role: null,
      schoolId: null,
      schoolName: null,
      schoolStatus: 'none',
      learnerUpi: null,
      upiAuthoritySource: null,
      upiStatus: 'none',
      teacherCode: null,
      teacherDesignation: null,
      teacherSubjects: [],
      teacherGrades: [],
      teacherDevelopmentGoals: [],
      teacherVerificationStatus: 'none',
      teacherLinkCode: null,
      teacherName: null,
      teacherLinkStatus: 'none',
      guardianName: null,
      guardianRelation: null,
      guardianLinkStatus: 'none',
      currentStage: 'S03_CONTACT_VERIFY',
      completedStages: ['S02_REGISTER'],
      onboardingCompleted: false,
      interests: [],
      learningPreference: '',
      aspiration: '',
      createdAt: now,
    };
    db.users[newId] = newUser;
    db.consents[newId] = {
      core_account_processing: true,
      psychometric_assessment: true,
      teacher_insight_sharing: false,
      guardian_visibility: false,
      buddy_ai_guidance: true,
      policyVersion: 'KE-DPA-2019-v1.2',
      updatedAt: now,
      updatedByUserId: newId,
    };
    const token = `session-${crypto.randomUUID()}`;
    db.sessions[token] = newId;
    store.recordAudit({
      actorUserId: newId,
      actorRole: 'learner',
      action: 'onboarding_session_started',
      targetTable: 'users',
      targetId: newId,
      decision: 'recorded',
      reason: 'Started new unified onboarding flow.',
    });
    store.save();
    return res.status(201).json({ token, user: newUser });
  }

  const alex = db.users[DEMO_VERIFIED_USER_ID];
  return res.json({ token: 'demo-token-alex', user: alex });
});

app.post('/api/auth/register', (req, res) => {
  const { email, phoneE164, password } = req.body as {
    email?: string;
    phoneE164?: string;
    password?: string;
  };
  if ((!email && !phoneE164) || !password || password.length < 6) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Provide an email or phone number and a password (min 6 characters).',
    });
  }
  const db = store.getDb();
  const normalizedEmail = email?.trim().toLowerCase() ?? null;
  if (
    normalizedEmail &&
    Object.values(db.users).some((u) => u.email?.toLowerCase() === normalizedEmail)
  ) {
    return res.status(409).json({
      code: 'ACCOUNT_EXISTS',
      message: 'An account with this email already exists. Please sign in.',
    });
  }

  const now = new Date().toISOString();
  const newId = crypto.randomUUID();
  const user: UserAccount = {
    id: newId,
    email: normalizedEmail,
    phoneE164: phoneE164?.trim() || null,
    passwordHash: crypto.createHash('sha256').update(password).digest('hex'),
    contactVerifiedAt: null,
    firstName: '',
    middleName: '',
    surname: '',
    dateOfBirth: null,
    isMinor: true,
    learningStage: 'Grade 10',
    role: null,
    schoolId: null,
    schoolName: null,
    schoolStatus: 'none',
    learnerUpi: null,
    upiAuthoritySource: null,
    upiStatus: 'none',
    teacherLinkCode: null,
    teacherName: null,
    teacherLinkStatus: 'none',
    guardianName: null,
    guardianRelation: null,
    guardianLinkStatus: 'none',
    currentStage: 'S03_CONTACT_VERIFY',
    completedStages: ['S02_REGISTER'],
    onboardingCompleted: false,
    interests: [],
    learningPreference: '',
    aspiration: '',
    createdAt: now,
  };
  db.users[newId] = user;
  db.consents[newId] = {
    core_account_processing: true,
    psychometric_assessment: true,
    teacher_insight_sharing: false,
    guardian_visibility: false,
    buddy_ai_guidance: true,
    policyVersion: 'KE-DPA-2019-v1.2',
    updatedAt: now,
    updatedByUserId: newId,
  };
  const token = `session-${crypto.randomUUID()}`;
  db.sessions[token] = newId;
  store.recordAudit({
    actorUserId: newId,
    actorRole: 'unassigned',
    action: 'user_registered',
    targetTable: 'users',
    targetId: newId,
    decision: 'recorded',
    reason: 'Account created; awaiting OTP contact verification.',
  });
  store.save();
  return res.status(201).json({ token, user, demoOtpHint: '482910' });
});

app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body as {
    identifier?: string;
    password?: string;
  };
  if (!identifier || !password) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Email/phone and password are required.',
    });
  }
  const db = store.getDb();
  const normalized = identifier.trim().toLowerCase();
  const user = Object.values(db.users).find(
    (u) =>
      u.email?.toLowerCase() === normalized ||
      u.phoneE164?.toLowerCase() === normalized
  );
  if (!user) {
    return res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      message: 'No Future Fit account matched that email or phone.',
    });
  }
  const hashed = crypto.createHash('sha256').update(password).digest('hex');
  if (user.passwordHash !== hashed && user.passwordHash !== 'demo') {
    return res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      message: 'Incorrect password. Please try again.',
    });
  }
  const token =
    user.id === DEMO_VERIFIED_USER_ID
      ? 'demo-token-alex'
      : `session-${crypto.randomUUID()}`;
  db.sessions[token] = user.id;
  store.save();
  return res.json({ token, user });
});

app.post('/api/auth/verify-otp', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { otpCode } = req.body as { otpCode?: string };
  if (!otpCode || !/^\d{6}$/.test(otpCode.trim())) {
    return res.status(400).json({
      code: 'INVALID_OTP',
      message: 'Enter a valid 6-digit verification code.',
    });
  }
  user.contactVerifiedAt = new Date().toISOString();
  markStageComplete(user, 'S03_CONTACT_VERIFY');
  const assessments = store
    .getDb()
    .assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);
  store.save();
  return res.json({ verified: true, user });
});

// ============================================================================
// UNIFIED ONBOARDING STATE MACHINE ENDPOINTS
// ============================================================================
app.get('/api/onboarding/progress', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const assessments = store
    .getDb()
    .assessments.filter((a) => a.learnerUserId === user.id);
  const nextStage = computeNextOnboardingStage(user, assessments);
  user.currentStage = nextStage;
  return res.json({
    currentStage: nextStage,
    completedStages: user.completedStages,
    isCompleted: user.onboardingCompleted,
    user,
  });
});

app.post('/api/onboarding/identity', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { firstName, middleName, surname, dateOfBirth, learningStage } =
    req.body as {
      firstName?: string;
      middleName?: string;
      surname?: string;
      dateOfBirth?: string;
      learningStage?: string;
    };
  if (!firstName?.trim() || !surname?.trim() || !dateOfBirth) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'First name, surname, and date of birth are required.',
    });
  }
  user.firstName = firstName.trim();
  user.middleName = middleName?.trim() ?? '';
  user.surname = surname.trim();
  user.dateOfBirth = dateOfBirth;
  user.isMinor = calculateIsMinor(dateOfBirth);
  if (learningStage?.trim()) user.learningStage = learningStage.trim();
  markStageComplete(user, 'S04_CORE_IDENTITY');
  const assessments = store
    .getDb()
    .assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);
  store.save();
  return res.json({ user, isMinor: user.isMinor });
});

app.post('/api/onboarding/role', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { role } = req.body as { role?: RoleType };
  if (!role || !['learner', 'teacher', 'parent'].includes(role)) {
    return res.status(400).json({
      code: 'INVALID_ROLE',
      message: 'Choose learner, teacher, or parent.',
    });
  }
  user.role = role;
  markStageComplete(user, 'S05_ROLE_SELECT');
  const assessments = store
    .getDb()
    .assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);
  store.save();
  return res.json({ user });
});

app.get('/api/schools/search', (req, res) => {
  const q = String(req.query.q ?? '').trim().toLowerCase();
  const county = String(req.query.county ?? '').trim().toLowerCase();
  const schools = store.getDb().schools;
  const filtered = schools.filter((s) => {
    const matchesCounty =
      !county || county === 'all' || s.county.toLowerCase() === county;
    const matchesQuery =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.county.toLowerCase().includes(q) ||
      s.schoolCode.toLowerCase().includes(q);
    return matchesCounty && matchesQuery;
  });
  return res.json({ schools: filtered });
});

app.post('/api/schools/connect', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { schoolId, verificationMethod } = req.body as {
    schoolId?: string;
    verificationMethod?: 'instant_code' | 'admin_approval';
  };
  const db = store.getDb();
  const school = db.schools.find((s) => s.id === schoolId);
  if (!school) {
    return res.status(404).json({
      code: 'SCHOOL_NOT_FOUND',
      message: 'Selected school was not found in School Nexus.',
    });
  }
  user.schoolId = school.id;
  user.schoolName = school.name;
  user.schoolStatus =
    verificationMethod === 'admin_approval' ? 'pending' : 'verified';
  markStageComplete(user, 'S08_SCHOOL');
  const assessments = db.assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);
  store.recordAudit({
    actorUserId: user.id,
    actorRole: user.role ?? 'learner',
    action: 'school_membership_connected',
    targetTable: 'schools',
    targetId: school.id,
    decision: 'recorded',
    reason: `Connected to ${school.name} (${user.schoolStatus}).`,
  });
  store.save();
  return res.json({ user, school });
});

app.post('/api/identity/learner/verify-upi', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { learnerUpi, confirmIdentity } = req.body as {
    learnerUpi?: string;
    confirmIdentity?: boolean;
  };
  if (!learnerUpi?.trim()) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Enter a Learner UPI or choose school-assisted identification.',
    });
  }
  const outcome = verifyLearnerUpiHybrid(learnerUpi, user.schoolId ?? '');
  if (outcome.status === 'verified' && !confirmIdentity) {
    return res.json({
      requiresConfirmation: true,
      match: {
        maskedName: outcome.maskedName,
        learningStage: outcome.learningStage,
        authoritySource: outcome.authoritySource,
      },
    });
  }

  user.learnerUpi = learnerUpi.trim().toUpperCase();
  user.upiAuthoritySource = outcome.authoritySource;
  user.upiStatus = outcome.status === 'verified' ? 'verified' : 'pending';
  markStageComplete(user, 'S09_UPI_LINK');
  const assessments = store
    .getDb()
    .assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);
  store.recordAudit({
    actorUserId: user.id,
    actorRole: 'learner',
    action: 'learner_upi_linked',
    targetTable: 'learner_identifiers',
    targetId: user.id,
    decision: 'recorded',
    reason: `UPI ${user.learnerUpi} -> ${user.upiStatus} via ${user.upiAuthoritySource}.`,
  });
  store.save();
  return res.json({ requiresConfirmation: false, outcome, user });
});

app.post('/api/assessments/import', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  if (!user.learnerUpi) {
    return res.status(400).json({
      code: 'UPI_REQUIRED',
      message: 'Link your Learner UPI before retrieving an existing report.',
    });
  }
  const db = store.getDb();
  const jobId = crypto.randomUUID();
  const job = {
    id: jobId,
    learnerUserId: user.id,
    sourceType: 'direct_api' as const,
    sha256Hash: crypto
      .createHash('sha256')
      .update(`${user.learnerUpi}-${Date.now()}`)
      .digest('hex'),
    status: 'preview_ready' as const,
    reviewRequired: false,
    reviewReason: 'Retrieved via verified Future Fit Assessment Connector.',
    extractedSummary: {
      detectedName: `${user.firstName || 'Alex'} ${user.surname || 'Kamau'}`,
      detectedUpi: user.learnerUpi,
      ocrConfidence: 1.0,
      dimensions: [
        {
          id: `dim-${Date.now()}-1`,
          dimensionType: 'strength' as const,
          dimensionKey: 'analytical_thinking',
          displayLabel: 'Analytical Thinking',
          scoreNumeric: 89,
          scoreBand: 'High Aptitude',
        },
        {
          id: `dim-${Date.now()}-2`,
          dimensionType: 'interest' as const,
          dimensionKey: 'tech_design',
          displayLabel: 'Technology & Product Design',
          scoreNumeric: 91,
          scoreBand: 'Primary Interest',
        },
        {
          id: `dim-${Date.now()}-3`,
          dimensionType: 'career_match' as const,
          dimensionKey: 'software_engineering',
          displayLabel: 'Software Engineering',
          scoreNumeric: 92,
          scoreBand: 'Primary Career Match',
        },
      ],
    },
    createdAt: new Date().toISOString(),
  };
  db.importJobs.unshift(job);
  store.save();
  return res.status(202).json({ job });
});

app.post('/api/assessments/upload', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { fileName, mimeType } = req.body as {
    fileName?: string;
    mimeType?: string;
  };
  const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!fileName || !mimeType || !allowed.includes(mimeType)) {
    return res.status(400).json({
      code: 'INVALID_FILE_TYPE',
      message: 'Only PDF, JPG, or PNG assessment reports are accepted.',
    });
  }

  const gate = evaluateExtractionCertification({
    sourceType: 'mobile_upload',
    extractedUpi: user.learnerUpi,
    verifiedLearnerUpi: user.learnerUpi,
    ocrConfidence: 0.94,
  });

  const db = store.getDb();
  const job = {
    id: crypto.randomUUID(),
    learnerUserId: user.id,
    sourceType: 'mobile_upload' as const,
    fileName,
    mimeType,
    sha256Hash: crypto
      .createHash('sha256')
      .update(`${user.id}-${fileName}-${Date.now()}`)
      .digest('hex'),
    status: 'human_review' as const,
    reviewRequired: gate.requiresHumanReview,
    reviewReason: gate.reason,
    extractedSummary: {
      detectedName: `${user.firstName || 'Learner'} ${user.surname || ''}`.trim(),
      detectedUpi: user.learnerUpi,
      ocrConfidence: 0.94,
      dimensions: [
        {
          id: `dim-${Date.now()}-1`,
          dimensionType: 'strength' as const,
          dimensionKey: 'creative_synthesis',
          displayLabel: 'Creative Problem Framing',
          scoreNumeric: 85,
          scoreBand: 'Strong (Pending Review)',
        },
        {
          id: `dim-${Date.now()}-2`,
          dimensionType: 'career_match' as const,
          dimensionKey: 'product_engineering',
          displayLabel: 'Digital Product Design',
          scoreNumeric: 88,
          scoreBand: 'Candidate Match',
        },
      ],
    },
    createdAt: new Date().toISOString(),
  };
  db.importJobs.unshift(job);
  store.recordAudit({
    actorUserId: user.id,
    actorRole: 'learner',
    action: 'assessment_document_uploaded',
    targetTable: 'assessment_import_jobs',
    targetId: job.id,
    decision: 'recorded',
    reason: gate.reason,
  });
  store.save();
  return res.status(202).json({ job });
});

app.post('/api/assessments/:jobId/confirm', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const job = db.importJobs.find(
    (j) => j.id === req.params.jobId && j.learnerUserId === user.id
  );
  if (!job) {
    return res.status(404).json({
      code: 'JOB_NOT_FOUND',
      message: 'Assessment import job not found.',
    });
  }
  job.status = 'confirmed';
  const authenticityStatus =
    job.sourceType === 'direct_api' ? 'verified' : 'pending_review';
  const record = store.createAssessmentVersion({
    learnerUserId: user.id,
    schoolId: user.schoolId,
    title:
      job.sourceType === 'direct_api'
        ? 'Future Fit Psychometric Report (Connector)'
        : `Uploaded Report (${job.fileName ?? 'Document'})`,
    provenanceType:
      job.sourceType === 'direct_api'
        ? 'direct_api'
        : 'user_upload_human_verified',
    authenticityStatus,
    certifiedBy:
      authenticityStatus === 'verified'
        ? 'Future Fit Assessment Connector'
        : null,
    dimensions: job.extractedSummary.dimensions,
  });

  markStageComplete(user, 'S10_ASSESSMENT');
  const assessments = db.assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);

  // Seed default milestones if none exist yet for new learner
  if (!db.milestones.some((m) => m.learnerUserId === user.id)) {
    db.milestones.push({
      id: `ms-${Date.now()}-1`,
      learnerUserId: user.id,
      title: 'Review your verified strength profile in Compass',
      category: 'Self Discovery',
      dueDays: 3,
      isCompleted: false,
      sourceType: 'learner',
      completedAt: null,
      createdAt: new Date().toISOString(),
    });
  }

  store.save();
  return res.json({ record, user });
});

// Explicit Immutability Enforcement Routes (Demonstrate Engine Guard)
app.patch('/api/assessments/:recordId', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  try {
    store.rejectAssessmentMutation(user.id, req.params.recordId, 'UPDATE');
  } catch (err) {
    if (err instanceof ImmutableRecordError) {
      return res.status(403).json({
        code: 'IMMUTABLE_RECORD_VIOLATION',
        message: err.message,
      });
    }
    throw err;
  }
});

app.delete('/api/assessments/:recordId', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  try {
    store.rejectAssessmentMutation(user.id, req.params.recordId, 'DELETE');
  } catch (err) {
    if (err instanceof ImmutableRecordError) {
      return res.status(403).json({
        code: 'IMMUTABLE_RECORD_VIOLATION',
        message: err.message,
      });
    }
    throw err;
  }
});

app.post('/api/learners/teacher-link', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const { inviteCode, skip } = req.body as {
    inviteCode?: string;
    skip?: boolean;
  };
  if (skip) {
    markStageComplete(user, 'S11_TEACHER_LINK');
  } else {
    const normalized = (inviteCode ?? '').trim().toUpperCase();
    if (!normalized) {
      return res.status(400).json({
        code: 'INVALID_INVITE',
        message: 'Enter a teacher invitation code (e.g. FF-INV-9K4P) or skip for now.',
      });
    }
    const matchingInvite = db.teacherInvitations.find(
      (inv) =>
        inv.inviteCode === normalized &&
        inv.status === 'active' &&
        inv.usesCount < inv.maxUses &&
        new Date(inv.expiresAt).getTime() > Date.now()
    );

    user.teacherLinkCode = normalized;
    if (matchingInvite) {
      if (user.schoolId && matchingInvite.schoolId !== user.schoolId) {
        return res.status(403).json({
          code: 'SCHOOL_BOUNDARY_MISMATCH',
          message:
            'This invitation belongs to a different school in School Nexus.',
        });
      }
      matchingInvite.usesCount += 1;
      user.teacherName = `${matchingInvite.teacherName} (${matchingInvite.className})`;
      user.teacherLinkStatus = 'active';
    } else {
      user.teacherName = `Educator Invite ${normalized}`;
      user.teacherLinkStatus = 'pending';
    }
    markStageComplete(user, 'S11_TEACHER_LINK');
    store.recordAudit({
      actorUserId: user.id,
      actorRole: 'learner',
      action: 'teacher_invitation_redeemed',
      targetTable: 'learner_teacher_links',
      targetId: user.id,
      decision: 'recorded',
      reason: `Redeemed scoped invite ${normalized} (${user.teacherLinkStatus}).`,
    });
  }
  const assessments = db.assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);
  store.save();
  return res.json({ user });
});

app.post('/api/guardians/link-request', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { guardianName, relationshipType } = req.body as {
    guardianName?: string;
    relationshipType?: 'parent' | 'legal_guardian';
  };
  if (!guardianName?.trim()) {
    return res.status(400).json({
      code: 'GUARDIAN_REQUIRED',
      message: 'Enter parent or legal guardian name to initiate verification.',
    });
  }
  user.guardianName = guardianName.trim();
  user.guardianRelation = relationshipType ?? 'parent';
  user.guardianLinkStatus = 'pending';
  markStageComplete(user, 'S12_GUARDIAN_LINK');
  const assessments = store
    .getDb()
    .assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);
  store.recordAudit({
    actorUserId: user.id,
    actorRole: 'learner',
    action: 'guardian_link_requested',
    targetTable: 'guardian_relationships',
    targetId: user.id,
    decision: 'recorded',
    reason: `Guardian verification queued for ${user.guardianName} (UPI-only lookup blocked).`,
  });
  store.save();
  return res.status(202).json({ user });
});

app.post('/api/onboarding/complete', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { consents } = req.body as {
    consents?: Partial<{
      psychometric_assessment: boolean;
      teacher_insight_sharing: boolean;
      guardian_visibility: boolean;
      buddy_ai_guidance: boolean;
    }>;
  };
  const db = store.getDb();
  const existingConsent = db.consents[user.id];
  if (existingConsent && consents) {
    db.consents[user.id] = {
      ...existingConsent,
      ...consents,
      core_account_processing: true,
      updatedAt: new Date().toISOString(),
      updatedByUserId: user.id,
    };
  }
  markStageComplete(user, 'S13_CONSENT_PRIVACY');
  markStageComplete(user, 'S14_PROFILE_REVIEW');
  markStageComplete(user, 'S15_COMPLETED');
  user.onboardingCompleted = true;
  user.currentStage = 'S15_COMPLETED';
  store.recordAudit({
    actorUserId: user.id,
    actorRole: user.role ?? 'learner',
    action: 'onboarding_completed',
    targetTable: 'onboarding_sessions',
    targetId: user.id,
    decision: 'allow',
    reason: 'Completed unified onboarding with Kenya DPA 2019 consent record.',
  });
  store.save();
  return res.json({ user, consents: db.consents[user.id] });
});

app.get('/api/workspace/resolve', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const assessments = db.assessments.filter((a) => a.learnerUserId === user.id);
  const resolved = resolveWorkspaceState(user, assessments);
  return res.json({ resolved, user });
});

// ============================================================================
// LEARNER COMPASS DASHBOARD, ROADMAP, ASSESSMENTS, RESOURCES & PRIVACY
// ============================================================================
app.get('/api/learner/dashboard', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const assessments = db.assessments.filter((a) => a.learnerUserId === user.id);
  const milestones = db.milestones.filter((m) => m.learnerUserId === user.id);
  const completedCount = milestones.filter((m) => m.isCompleted).length;
  const progressPct =
    milestones.length > 0
      ? Math.round((completedCount / milestones.length) * 100)
      : 0;
  const nextMilestone = milestones.find((m) => !m.isCompleted) ?? null;
  const consent = db.consents[user.id];
  const resolved = resolveWorkspaceState(user, assessments);
  const unreadNotifications = db.notifications.filter(
    (n) => n.userId === user.id && !n.isRead
  ).length;

  return res.json({
    user,
    resolved,
    progressPct,
    completedMilestones: completedCount,
    totalMilestones: milestones.length,
    nextMilestone,
    assessments,
    consent,
    unreadNotifications,
  });
});

app.get('/api/learner/assessments', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const records = db.assessments.filter((a) => a.learnerUserId === user.id);
  const jobs = db.importJobs.filter((j) => j.learnerUserId === user.id);
  return res.json({ records, jobs });
});

app.post('/api/learner/assessments/sessions', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { moduleTitle, answers } = req.body as {
    moduleTitle?: string;
    answers?: Record<string, string>;
  };
  if (!moduleTitle || !answers) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Assessment answers are required.',
    });
  }
  const primaryInterest = answers.interest ?? 'Science & Technology';
  const workStyle = answers.style ?? 'Hands-on Prototyping';
  const careerFocus =
    primaryInterest.includes('Arts')
      ? 'Digital Product & UX Design'
      : primaryInterest.includes('Business')
      ? 'FinTech & Quantitative Analysis'
      : 'Software Engineering';

  const record = store.createAssessmentVersion({
    learnerUserId: user.id,
    schoolId: user.schoolId,
    title: `${moduleTitle} (Interactive Session)`,
    provenanceType: 'native_session',
    authenticityStatus: 'verified',
    certifiedBy: 'Future Fit Learner Compass Engine',
    dimensions: [
      {
        id: `dim-${Date.now()}-1`,
        dimensionType: 'interest',
        dimensionKey: 'session_interest',
        displayLabel: primaryInterest,
        scoreNumeric: 90,
        scoreBand: 'Primary Interest',
      },
      {
        id: `dim-${Date.now()}-2`,
        dimensionType: 'strength',
        dimensionKey: 'session_style',
        displayLabel: workStyle,
        scoreNumeric: 85,
        scoreBand: 'Strong Preference',
      },
      {
        id: `dim-${Date.now()}-3`,
        dimensionType: 'career_match',
        dimensionKey: 'session_career',
        displayLabel: careerFocus,
        scoreNumeric: 88,
        scoreBand: 'Recommended Pathway',
      },
    ],
  });

  user.interests = Array.from(new Set([...user.interests, primaryInterest]));
  user.aspiration = careerFocus;
  store.save();
  return res.status(201).json({ record, user });
});

app.get('/api/learner/roadmap', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const milestones = store
    .getDb()
    .milestones.filter((m) => m.learnerUserId === user.id);
  const completedCount = milestones.filter((m) => m.isCompleted).length;
  const progressPct =
    milestones.length > 0
      ? Math.round((completedCount / milestones.length) * 100)
      : 0;
  return res.json({
    careerGoal: user.aspiration || 'Software Engineering',
    progressPct,
    statusLabel: progressPct >= 50 ? 'On Track' : 'Building Momentum',
    milestones,
  });
});

app.put('/api/learner/calibration', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { careerCluster, aspiration, learningPace, subjectBaseline } = req.body as {
    careerCluster?: string;
    aspiration?: string;
    learningPace?: 'fast_track' | 'balanced' | 'gentle';
    subjectBaseline?: Record<string, number>;
  };
  if (careerCluster?.trim()) {
    user.careerCluster = careerCluster.trim();
  }
  if (aspiration?.trim()) {
    user.aspiration = aspiration.trim();
  }
  if (learningPace && ['fast_track', 'balanced', 'gentle'].includes(learningPace)) {
    user.learningPace = learningPace;
    user.learningPreference =
      learningPace === 'fast_track'
        ? 'Fast Track · 30 min/day intensive'
        : learningPace === 'gentle'
        ? 'Gentle · Weekend focused sprints'
        : 'Balanced · 15 min/day steady';
  }
  if (subjectBaseline && typeof subjectBaseline === 'object') {
    const sanitized: Record<string, number> = {};
    for (const [key, val] of Object.entries(subjectBaseline)) {
      const n = Number(val);
      if (Number.isFinite(n) && n >= 1 && n <= 5) {
        sanitized[key] = Math.round(n);
      }
    }
    user.subjectBaseline = sanitized;
  }
  store.recordAudit({
    actorUserId: user.id,
    actorRole: user.role ?? 'learner',
    action: 'learner_career_calibration_updated',
    targetTable: 'users',
    targetId: user.id,
    decision: 'recorded',
    reason: `Calibrated track=${user.careerCluster ?? user.aspiration}, pace=${user.learningPace ?? 'balanced'}.`,
  });
  store.save();
  return res.json({ user });
});

app.post('/api/learner/roadmap/milestones', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { title, dueDays, category, isCompleted, sourceType } = req.body as {
    title?: string;
    dueDays?: number;
    category?: string;
    isCompleted?: boolean;
    sourceType?: 'learner' | 'buddy_ai_approved' | 'teacher';
  };
  if (!title?.trim()) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Milestone title is required.',
    });
  }
  const now = new Date().toISOString();
  const completed = Boolean(isCompleted);
  const milestone = {
    id: `ms-${Date.now()}`,
    learnerUserId: user.id,
    title: title.trim(),
    category: category?.trim() || 'Personal Goal',
    dueDays: dueDays ?? 7,
    isCompleted: completed,
    sourceType:
      sourceType === 'buddy_ai_approved' || sourceType === 'teacher'
        ? sourceType
        : ('learner' as const),
    completedAt: completed ? now : null,
    createdAt: now,
  };
  store.getDb().milestones.push(milestone);
  store.save();
  return res.status(201).json({ milestone });
});

app.patch('/api/learner/roadmap/milestones/:milestoneId', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const milestone = db.milestones.find(
    (m) => m.id === req.params.milestoneId && m.learnerUserId === user.id
  );
  if (!milestone) {
    return res.status(404).json({
      code: 'NOT_FOUND',
      message: 'Milestone not found.',
    });
  }
  milestone.isCompleted = !milestone.isCompleted;
  milestone.completedAt = milestone.isCompleted ? new Date().toISOString() : null;
  store.save();
  return res.json({ milestone });
});

app.get('/api/learner/resources', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const type = String(req.query.type ?? 'all');
  const all = store.getDb().resources;
  const resources =
    type === 'video' || type === 'guide'
      ? all.filter((r) => r.resourceType === type)
      : all;
  return res.json({ resources });
});

app.get('/api/notifications', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const notifications = store
    .getDb()
    .notifications.filter((n) => n.userId === user.id);
  return res.json({ notifications });
});

app.post('/api/notifications/mark-read', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  for (const n of db.notifications) {
    if (n.userId === user.id) n.isRead = true;
  }
  store.save();
  return res.json({ ok: true });
});

// ============================================================================
// KENYA DPA 2019 PRIVACY, CONSENT & AUDIT TRAIL ENDPOINTS
// ============================================================================
app.get('/api/settings/privacy', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const consent = db.consents[user.id];
  const auditLogs = db.auditLogs
    .filter((a) => a.actorUserId === user.id)
    .slice(0, 30);
  return res.json({ consent, auditLogs, isMinor: user.isMinor });
});

app.put('/api/settings/privacy', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const updates = req.body as Partial<{
    psychometric_assessment: boolean;
    teacher_insight_sharing: boolean;
    guardian_visibility: boolean;
    buddy_ai_guidance: boolean;
  }>;
  const db = store.getDb();
  const current = db.consents[user.id];
  const next = {
    ...current,
    ...updates,
    core_account_processing: true, // Always required for account operation
    updatedAt: new Date().toISOString(),
    updatedByUserId: user.id,
  };
  db.consents[user.id] = next;
  store.recordAudit({
    actorUserId: user.id,
    actorRole: user.role ?? 'learner',
    action: 'kenya_dpa_consent_updated',
    targetTable: 'consent_records',
    targetId: user.id,
    decision: 'recorded',
    reason: `Updated consents: buddy_ai=${next.buddy_ai_guidance}, teacher=${next.teacher_insight_sharing}, guardian=${next.guardian_visibility}.`,
  });
  store.save();
  return res.json({ consent: next });
});

app.get('/api/settings/export-data', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  store.recordAudit({
    actorUserId: user.id,
    actorRole: user.role ?? 'learner',
    action: 'kenya_dpa_data_export',
    targetTable: 'users',
    targetId: user.id,
    decision: 'allow',
    reason: 'Learner exercised Kenya DPA 2019 right of data portability.',
  });
  return res.json({
    exportedAt: new Date().toISOString(),
    policy: 'Kenya Data Protection Act 2019',
    profile: user,
    consents: db.consents[user.id],
    assessments: db.assessments.filter((a) => a.learnerUserId === user.id),
    roadmapMilestones: db.milestones.filter((m) => m.learnerUserId === user.id),
  });
});

// ============================================================================
// LIVE BUDDY AI (SERVER-SIDE GEMINI + CONSENT GUARD + HUMAN APPROVALS)
// ============================================================================
app.get('/api/buddy/history', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const db = store.getDb();
  const messages = db.chatMessages.filter((m) => m.learnerUserId === user.id);
  const proposals = db.proposals.filter((p) => p.learnerUserId === user.id);
  const consent = db.consents[user.id];
  return res.json({
    messages,
    proposals,
    buddyConsentActive: Boolean(consent?.buddy_ai_guidance),
  });
});

app.post('/api/buddy/chat', async (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { message } = req.body as { message?: string };
  if (!message?.trim()) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Message text is required.',
    });
  }

  const db = store.getDb();
  const consent = db.consents[user.id];
  if (!consent?.buddy_ai_guidance) {
    store.recordAudit({
      actorUserId: user.id,
      actorRole: 'learner',
      action: 'buddy_ai_blocked_by_consent',
      targetTable: 'consent_records',
      targetId: user.id,
      decision: 'deny',
      reason: 'Buddy AI guidance consent is disabled under Kenya DPA 2019 controls.',
    });
    return res.status(403).json({
      code: 'CONSENT_REQUIRED',
      message:
        'Buddy AI guidance is currently paused in your Kenya DPA 2019 Privacy & Consent settings.',
    });
  }

  const verifiedAssessments = db.assessments.filter(
    (a) => a.learnerUserId === user.id && a.authenticityStatus === 'verified'
  );
  if (verifiedAssessments.length === 0) {
    store.recordAudit({
      actorUserId: user.id,
      actorRole: 'learner',
      action: 'buddy_ai_blocked_unverified_assessment',
      targetTable: 'assessment_records',
      targetId: user.id,
      decision: 'deny',
      reason: 'No verified psychometric assessment record available for grounding.',
    });
    return res.status(409).json({
      code: 'VERIFIED_ASSESSMENT_REQUIRED',
      message:
        'Buddy AI only explains verified assessment records. Import a verified report or complete an assessment session in Compass first.',
    });
  }

  const userMsg = {
    id: `msg-${Date.now()}-u`,
    learnerUserId: user.id,
    role: 'user' as const,
    text: message.trim(),
    createdAt: new Date().toISOString(),
  };
  db.chatMessages.push(userMsg);

  try {
    const history = db.chatMessages
      .filter((m) => m.learnerUserId === user.id)
      .slice(0, -1)
      .map((m) => ({ role: m.role, text: m.text }));
    const existingMilestones = db.milestones
      .filter((m) => m.learnerUserId === user.id)
      .map((m) => m.title);

    const structured = await generateGroundedBuddyResponse({
      user,
      verifiedAssessments,
      existingMilestones,
      history,
      userMessage: userMsg.text,
    });

    let createdProposal = null;
    if (structured.proposedRoadmapAction) {
      createdProposal = {
        id: crypto.randomUUID(),
        learnerUserId: user.id,
        promptSummary: userMsg.text,
        proposalTitle: structured.proposedRoadmapAction.title,
        proposedItems: structured.proposedRoadmapAction.items,
        decision: 'pending' as const,
        decidedAt: null,
        createdAt: new Date().toISOString(),
      };
      db.proposals.push(createdProposal);
    }

    const assistantMsg = {
      id: `msg-${Date.now()}-a`,
      learnerUserId: user.id,
      role: 'assistant' as const,
      text: structured.reply,
      proposalId: createdProposal?.id,
      refusalTriggered: structured.refusalTriggered,
      createdAt: new Date().toISOString(),
    };
    db.chatMessages.push(assistantMsg);

    store.recordAudit({
      actorUserId: user.id,
      actorRole: 'learner',
      action: structured.refusalTriggered
        ? 'buddy_ai_refused_score_mutation'
        : 'buddy_ai_grounded_response',
      targetTable: 'buddy_action_proposals',
      targetId: createdProposal?.id ?? null,
      decision: structured.refusalTriggered ? 'deny' : 'allow',
      reason: structured.refusalTriggered
        ? 'Learner requested psychometric score mutation; Buddy AI enforced immutability.'
        : 'Generated grounded response from verified assessment record.',
    });

    store.save();
    return res.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      proposal: createdProposal,
    });
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : 'Upstream Gemini service error';
    return res.status(502).json({
      code: 'GEMINI_UPSTREAM_ERROR',
      message: errorMessage,
    });
  }
});

app.post('/api/buddy/actions/:actionId/confirm', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { decision } = req.body as { decision?: 'approved' | 'rejected' };
  if (decision !== 'approved' && decision !== 'rejected') {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Decision must be approved or rejected.',
    });
  }
  const db = store.getDb();
  const proposal = db.proposals.find(
    (p) => p.id === req.params.actionId && p.learnerUserId === user.id
  );
  if (!proposal) {
    return res.status(404).json({
      code: 'NOT_FOUND',
      message: 'Roadmap proposal not found.',
    });
  }
  if (proposal.decision !== 'pending') {
    return res.status(409).json({
      code: 'ALREADY_DECIDED',
      message: `Proposal was already ${proposal.decision}.`,
    });
  }

  proposal.decision = decision;
  proposal.decidedAt = new Date().toISOString();

  const addedMilestones = [];
  if (decision === 'approved') {
    for (const item of proposal.proposedItems) {
      const ms = {
        id: `ms-${crypto.randomUUID().slice(0, 8)}`,
        learnerUserId: user.id,
        title: item.title,
        category: item.category || 'Buddy AI Plan',
        dueDays: item.dueDays ?? 7,
        isCompleted: false,
        sourceType: 'buddy_ai_approved' as const,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
      db.milestones.push(ms);
      addedMilestones.push(ms);
    }
  }

  store.recordAudit({
    actorUserId: user.id,
    actorRole: 'learner',
    action: `buddy_proposal_${decision}`,
    targetTable: 'roadmap_milestones',
    targetId: proposal.id,
    decision: decision === 'approved' ? 'allow' : 'recorded',
    reason:
      decision === 'approved'
        ? `Learner approved adding ${addedMilestones.length} Buddy AI milestones.`
        : 'Learner declined Buddy AI roadmap suggestion.',
  });
  store.save();
  return res.json({ proposal, addedMilestones });
});

// ============================================================================
// TEACHER CATALYST ENDPOINTS (M-TCH-01 TO M-TCH-05 + ONBOARDING S10T)
// ============================================================================
app.post('/api/teachers/verify-code', (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const { designation, subjects, grades, developmentGoals } = req.body as {
    designation?: string;
    subjects?: string[];
    grades?: string[];
    developmentGoals?: string[];
  };
  const randomCode = `TCH-${Math.floor(100000 + Math.random() * 900000)}`;
  user.teacherCode = user.teacherCode || randomCode;
  user.teacherDesignation = designation?.trim() || 'Subject Educator';
  user.teacherSubjects =
    subjects && subjects.length > 0 ? subjects : ['Computer Studies'];
  user.teacherGrades = grades && grades.length > 0 ? grades : ['Grade 10B'];
  user.teacherDevelopmentGoals =
    developmentGoals && developmentGoals.length > 0
      ? developmentGoals
      : ['Differentiated STEM Guidance'];
  user.teacherVerificationStatus = 'verified';
  markStageComplete(user, 'S10T_TEACHER_ID');

  const assessments = store
    .getDb()
    .assessments.filter((a) => a.learnerUserId === user.id);
  user.currentStage = computeNextOnboardingStage(user, assessments);

  store.recordAudit({
    actorUserId: user.id,
    actorRole: 'teacher',
    action: 'teacher_id_issued',
    targetTable: 'teacher_identifiers',
    targetId: user.id,
    decision: 'allow',
    reason: `Issued permanent Teacher ID ${user.teacherCode} (ADR-003) at ${user.schoolName}.`,
  });
  store.save();
  return res.json({ user, teacherCode: user.teacherCode });
});

function buildTeacherCohortView(teacher: UserAccount) {
  const db = store.getDb();
  const schoolLearners = Object.values(db.users).filter(
    (u) =>
      u.role === 'learner' &&
      u.schoolId === teacher.schoolId &&
      (u.teacherLinkStatus === 'active' || u.teacherLinkStatus === 'pending')
  );

  return schoolLearners.map((learner) => {
    const consent = db.consents[learner.id];
    const insightSharingAllowed = Boolean(consent?.teacher_insight_sharing);
    const verifiedAssessments = db.assessments.filter(
      (a) => a.learnerUserId === learner.id && a.authenticityStatus === 'verified'
    );
    const latest = verifiedAssessments[0] ?? null;

    const milestones = db.milestones.filter(
      (m) => m.learnerUserId === learner.id
    );
    const completed = milestones.filter((m) => m.isCompleted).length;
    const roadmapPct =
      milestones.length > 0
        ? Math.round((completed / milestones.length) * 100)
        : 0;

    return {
      id: learner.id,
      fullName: `${learner.firstName} ${learner.surname}`.trim(),
      learningStage: learner.learningStage,
      learnerUpi: learner.learnerUpi,
      linkStatus: learner.teacherLinkStatus,
      consentAllowed: insightSharingAllowed,
      assessmentStatus: latest ? 'verified' : 'pending',
      roadmapPct: insightSharingAllowed ? roadmapPct : null,
      // Strictly redact psychometric insights when Kenya DPA teacher_insight_sharing is false
      insights:
        insightSharingAllowed && latest
          ? {
              reportTitle: latest.title,
              version: latest.version,
              dimensions: latest.dimensions,
            }
          : null,
    };
  });
}

app.get('/api/teacher/dashboard', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher) return;
  if (teacher.role !== 'teacher') {
    return res.status(403).json({
      code: 'FORBIDDEN',
      message: 'Teacher Catalyst role required.',
    });
  }
  const db = store.getDb();
  const cohort = buildTeacherCohortView(teacher);
  const invitations = db.teacherInvitations.filter(
    (inv) => inv.teacherUserId === teacher.id
  );
  const auditLogs = db.auditLogs
    .filter((a) => a.actorUserId === teacher.id)
    .slice(0, 20);

  return res.json({
    teacher,
    totalConnected: cohort.filter((l) => l.linkStatus === 'active').length,
    pendingLinks: cohort.filter((l) => l.linkStatus === 'pending').length,
    consentAuthorizedCount: cohort.filter((l) => l.consentAllowed && l.assessmentStatus === 'verified').length,
    consentRestrictedCount: cohort.filter((l) => !l.consentAllowed).length,
    activeInvitationsCount: invitations.filter((i) => i.status === 'active').length,
    cohort,
    invitations,
    auditLogs,
  });
});

app.post('/api/teacher/learners/:learnerId/approve-link', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const { decision } = req.body as { decision?: 'active' | 'rejected' };
  const db = store.getDb();
  const learner = db.users[req.params.learnerId];
  if (!learner || learner.schoolId !== teacher.schoolId) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Learner not found in your school.' });
  }
  learner.teacherLinkStatus = decision === 'rejected' ? 'none' : 'active';
  learner.teacherName =
    decision === 'rejected'
      ? null
      : `${teacher.firstName} ${teacher.surname} (${teacher.teacherCode})`;
  store.recordAudit({
    actorUserId: teacher.id,
    actorRole: 'teacher',
    action: `teacher_learner_link_${decision === 'rejected' ? 'rejected' : 'approved'}`,
    targetTable: 'learner_teacher_links',
    targetId: learner.id,
    decision: decision === 'rejected' ? 'deny' : 'allow',
    reason: `Teacher ${teacher.teacherCode} updated link for ${learner.firstName} ${learner.surname}.`,
  });
  store.save();
  return res.json({ cohort: buildTeacherCohortView(teacher) });
});

app.get('/api/teachers/invitations', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const invitations = store
    .getDb()
    .teacherInvitations.filter((inv) => inv.teacherUserId === teacher.id);
  return res.json({ invitations });
});

app.post('/api/teachers/invitations', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const { className, scopeType, expiresInDays, maxUses } = req.body as {
    className?: string;
    scopeType?: 'class' | 'learner';
    expiresInDays?: number;
    maxUses?: number;
  };
  if (!className?.trim()) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Provide a class or learner group name.',
    });
  }
  const days = Math.min(90, Math.max(1, Number(expiresInDays ?? 7)));
  const uses = Math.min(200, Math.max(1, Number(maxUses ?? 35)));
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const invitation = {
    id: `inv-${crypto.randomUUID().slice(0, 8)}`,
    inviteCode: `FF-INV-${suffix}`,
    teacherUserId: teacher.id,
    teacherName: `Ms. ${teacher.firstName} ${teacher.surname}`,
    schoolId: teacher.schoolId || '11111111-1111-4111-8111-111111111111',
    schoolName: teacher.schoolName || 'Greenwood High School',
    className: className.trim(),
    scopeType: scopeType === 'learner' ? ('learner' as const) : ('class' as const),
    maxUses: uses,
    usesCount: 0,
    expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
    status: 'active' as const,
    createdAt: new Date().toISOString(),
  };

  store.getDb().teacherInvitations.unshift(invitation);
  store.recordAudit({
    actorUserId: teacher.id,
    actorRole: 'teacher',
    action: 'teacher_invitation_created',
    targetTable: 'invitations',
    targetId: invitation.id,
    decision: 'allow',
    reason: `Generated scoped invite ${invitation.inviteCode} for ${invitation.className} (max ${uses}, ${days}d).`,
  });
  store.save();
  return res.status(201).json({ invitation });
});

app.delete('/api/teachers/invitations/:id', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const db = store.getDb();
  const inv = db.teacherInvitations.find(
    (i) => i.id === req.params.id && i.teacherUserId === teacher.id
  );
  if (!inv) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Invitation not found.' });
  }
  inv.status = 'revoked';
  store.recordAudit({
    actorUserId: teacher.id,
    actorRole: 'teacher',
    action: 'teacher_invitation_revoked',
    targetTable: 'invitations',
    targetId: inv.id,
    decision: 'recorded',
    reason: `Revoked invitation ${inv.inviteCode}.`,
  });
  store.save();
  return res.json({ invitation: inv });
});

app.get('/api/teacher/copilot/history', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const db = store.getDb();
  const messages = db.teacherCopilotMessages.filter(
    (m) => m.learnerUserId === teacher.id
  );
  const proposals = db.teacherCopilotProposals.filter(
    (p) => p.teacherUserId === teacher.id
  );
  return res.json({ messages, proposals });
});

app.post('/api/teacher/copilot/chat', async (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const { message, priorityFocus } = req.body as {
    message?: string;
    priorityFocus?: string;
  };
  if (!message?.trim()) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Message is required.' });
  }

  const db = store.getDb();
  const cohort = buildTeacherCohortView(teacher);
  const authorized = cohort.filter((l) => l.consentAllowed && l.insights);
  const restrictedCount = cohort.filter((l) => !l.consentAllowed).length;

  const userMsg = {
    id: `tmsg-${Date.now()}-u`,
    learnerUserId: teacher.id,
    role: 'user' as const,
    text: message.trim(),
    createdAt: new Date().toISOString(),
  };
  db.teacherCopilotMessages.push(userMsg);

  try {
    const history = db.teacherCopilotMessages
      .filter((m) => m.learnerUserId === teacher.id)
      .slice(0, -1)
      .map((m) => ({ role: m.role, text: m.text }));

    const structured = await generateTeacherCopilotResponse({
      teacher,
      priorityFocus: priorityFocus || 'Career Guidance',
      authorizedLearnersSummary: authorized.map((l) => ({
        displayName: l.fullName,
        learningStage: l.learningStage,
        strengths:
          l.insights?.dimensions
            .filter((d) => d.dimensionType === 'strength')
            .map((d) => `${d.displayLabel} (${d.scoreNumeric})`) ?? [],
        careerMatches:
          l.insights?.dimensions
            .filter((d) => d.dimensionType === 'career_match')
            .map((d) => d.displayLabel) ?? [],
      })),
      restrictedCount,
      history,
      teacherMessage: userMsg.text,
    });

    let createdProposal = null;
    if (structured.proposedActivityBrief) {
      createdProposal = {
        id: crypto.randomUUID(),
        teacherUserId: teacher.id,
        className: structured.proposedActivityBrief.className,
        title: structured.proposedActivityBrief.title,
        briefDescription: structured.proposedActivityBrief.briefDescription,
        dueDays: structured.proposedActivityBrief.dueDays,
        decision: 'pending' as const,
        decidedAt: null,
        createdAt: new Date().toISOString(),
      };
      db.teacherCopilotProposals.push(createdProposal);
    }

    const assistantMsg = {
      id: `tmsg-${Date.now()}-a`,
      learnerUserId: teacher.id,
      role: 'assistant' as const,
      text: structured.reply,
      proposalId: createdProposal?.id,
      createdAt: new Date().toISOString(),
    };
    db.teacherCopilotMessages.push(assistantMsg);

    store.recordAudit({
      actorUserId: teacher.id,
      actorRole: 'teacher',
      action: 'teacher_copilot_grounded_response',
      targetTable: 'teacher_copilot_proposals',
      targetId: createdProposal?.id ?? null,
      decision: 'allow',
      reason: `Copilot grounded on ${authorized.length} consented learners (${restrictedCount} redacted per DPA).`,
    });
    store.save();
    return res.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      proposal: createdProposal,
    });
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : 'Upstream Gemini service error';
    return res.status(502).json({
      code: 'GEMINI_UPSTREAM_ERROR',
      message: errorMessage,
    });
  }
});

app.post('/api/teacher/copilot/actions/:actionId/confirm', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const { decision } = req.body as { decision?: 'approved' | 'rejected' };
  if (decision !== 'approved' && decision !== 'rejected') {
    return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Invalid decision.' });
  }
  const db = store.getDb();
  const proposal = db.teacherCopilotProposals.find(
    (p) => p.id === req.params.actionId && p.teacherUserId === teacher.id
  );
  if (!proposal) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Proposal not found.' });
  }
  proposal.decision = decision;
  proposal.decidedAt = new Date().toISOString();

  let distributedCount = 0;
  if (decision === 'approved') {
    const activeLearners = Object.values(db.users).filter(
      (u) =>
        u.role === 'learner' &&
        u.schoolId === teacher.schoolId &&
        u.teacherLinkStatus === 'active'
    );
    for (const learner of activeLearners) {
      db.milestones.push({
        id: `ms-${crypto.randomUUID().slice(0, 8)}`,
        learnerUserId: learner.id,
        title: `${proposal.title} (${proposal.className})`,
        category: 'Teacher Activity',
        dueDays: proposal.dueDays,
        isCompleted: false,
        sourceType: 'teacher',
        completedAt: null,
        createdAt: new Date().toISOString(),
      });
      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: learner.id,
        category: 'milestone',
        title: `New Teacher Activity from Ms. ${teacher.surname}`,
        body: `${proposal.title}: ${proposal.briefDescription}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      distributedCount++;
    }
  }

  store.recordAudit({
    actorUserId: teacher.id,
    actorRole: 'teacher',
    action: `teacher_activity_brief_${decision}`,
    targetTable: 'roadmap_milestones',
    targetId: proposal.id,
    decision: decision === 'approved' ? 'allow' : 'recorded',
    reason:
      decision === 'approved'
        ? `Shared "${proposal.title}" with ${distributedCount} linked learner(s).`
        : 'Teacher dismissed Copilot activity brief.',
  });
  store.save();
  return res.json({ proposal, distributedCount });
});

app.put('/api/teacher/profile', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const { designation, subjects, grades, developmentGoals } = req.body as {
    designation?: string;
    subjects?: string[];
    grades?: string[];
    developmentGoals?: string[];
  };
  if (designation?.trim()) teacher.teacherDesignation = designation.trim();
  if (Array.isArray(subjects) && subjects.length > 0) {
    teacher.teacherSubjects = subjects.map((s) => s.trim()).filter(Boolean);
  }
  if (Array.isArray(grades) && grades.length > 0) {
    teacher.teacherGrades = grades.map((s) => s.trim()).filter(Boolean);
  }
  if (Array.isArray(developmentGoals) && developmentGoals.length > 0) {
    teacher.teacherDevelopmentGoals = developmentGoals
      .map((s) => s.trim())
      .filter(Boolean);
  }
  store.recordAudit({
    actorUserId: teacher.id,
    actorRole: 'teacher',
    action: 'teacher_profile_updated',
    targetTable: 'users',
    targetId: teacher.id,
    decision: 'allow',
    reason: `Updated educator profile metadata for ${teacher.teacherCode}.`,
  });
  store.save();
  return res.json({ teacher });
});

app.post('/api/teacher/learners/:learnerId/assign-activity', (req, res) => {
  const teacher = requireUser(req, res);
  if (!teacher || teacher.role !== 'teacher') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Teacher role required.' });
  }
  const { title, category, dueDays } = req.body as {
    title?: string;
    category?: string;
    dueDays?: number;
  };
  if (!title?.trim()) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Activity title is required.' });
  }
  const db = store.getDb();
  const learner = db.users[req.params.learnerId];
  if (!learner || learner.schoolId !== teacher.schoolId || learner.teacherLinkStatus !== 'active') {
    return res.status(403).json({
      code: 'LINK_REQUIRED',
      message: 'You can only assign activities to active linked learners within your school.',
    });
  }
  const milestone = {
    id: `ms-${crypto.randomUUID().slice(0, 8)}`,
    learnerUserId: learner.id,
    title: title.trim(),
    category: category?.trim() || 'Teacher Activity',
    dueDays: Math.min(90, Math.max(1, Number(dueDays ?? 7))),
    isCompleted: false,
    sourceType: 'teacher' as const,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };
  db.milestones.push(milestone);
  db.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: learner.id,
    category: 'milestone',
    title: `Targeted Activity from Ms. ${teacher.surname}`,
    body: `${milestone.title} (Due in ${milestone.dueDays} days)`,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  store.recordAudit({
    actorUserId: teacher.id,
    actorRole: 'teacher',
    action: 'teacher_targeted_activity_assigned',
    targetTable: 'roadmap_milestones',
    targetId: milestone.id,
    decision: 'allow',
    reason: `Assigned "${milestone.title}" to ${learner.firstName} ${learner.surname}.`,
  });
  store.save();
  return res.status(201).json({ milestone });
});

// ============================================================================
// PARENT / LEGAL GUARDIAN PORTAL (KENYA DPA 2019 GUARDIAN VISIBILITY GATE)
// ============================================================================
app.get('/api/parent/dashboard', (req, res) => {
  const parent = requireUser(req, res);
  if (!parent || parent.role !== 'parent') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Parent or legal guardian role required.' });
  }
  const db = store.getDb();
  const linkedIds = parent.linkedLearnerIds?.length
    ? parent.linkedLearnerIds
    : [DEMO_VERIFIED_USER_ID];

  const children = linkedIds
    .map((id) => db.users[id])
    .filter((u): u is UserAccount => Boolean(u))
    .map((learner) => {
      const consent = db.consents[learner.id];
      const guardianAllowed = Boolean(consent?.guardian_visibility);
      const verified = db.assessments.filter(
        (a) => a.learnerUserId === learner.id && a.authenticityStatus === 'verified'
      );
      const latest = verified[0] ?? null;
      const milestones = db.milestones.filter((m) => m.learnerUserId === learner.id);
      const completed = milestones.filter((m) => m.isCompleted).length;
      const roadmapPct =
        milestones.length > 0 ? Math.round((completed / milestones.length) * 100) : 0;

      return {
        id: learner.id,
        fullName: `${learner.firstName} ${learner.surname}`.trim(),
        learningStage: learner.learningStage,
        schoolName: learner.schoolName,
        schoolStatus: learner.schoolStatus,
        learnerUpi: learner.learnerUpi,
        teacherName: learner.teacherName,
        teacherLinkStatus: learner.teacherLinkStatus,
        aspiration: learner.aspiration || 'Software Engineering & STEM',
        isMinor: learner.isMinor,
        guardianLinkStatus: learner.guardianLinkStatus,
        guardianConsentAllowed: guardianAllowed,
        roadmapPct: guardianAllowed ? roadmapPct : null,
        completedMilestones: guardianAllowed ? completed : null,
        totalMilestones: guardianAllowed ? milestones.length : null,
        upcomingMilestones: guardianAllowed
          ? milestones.filter((m) => !m.isCompleted).slice(0, 6)
          : [],
        completedMilestonesList: guardianAllowed
          ? milestones.filter((m) => m.isCompleted).slice(0, 6)
          : [],
        insights:
          guardianAllowed && latest
            ? {
                reportTitle: latest.title,
                version: latest.version,
                certifiedBy: latest.certifiedBy,
                dimensions: latest.dimensions,
              }
            : null,
      };
    });

  const messages = (db.parentMessages ?? []).filter(
    (m) => m.parentUserId === parent.id
  );
  const conferences = (db.parentConferences ?? []).filter(
    (c) => c.parentUserId === parent.id
  );
  const copilotMessages = (db.parentCopilotMessages ?? []).filter(
    (m) => m.parentUserId === parent.id
  );
  const signedEvents: Record<string, string> = {};
  const prefix = `${parent.id}:`;
  for (const [k, v] of Object.entries(db.signedGuardianEvents ?? {})) {
    if (k.startsWith(prefix)) {
      signedEvents[k.slice(prefix.length)] = v;
    }
  }

  const auditLogs = db.auditLogs
    .filter(
      (a) =>
        a.actorUserId === parent.id ||
        (a.targetId && linkedIds.includes(a.targetId) && a.action.includes('guardian'))
    )
    .slice(0, 20);

  return res.json({
    parent,
    children,
    messages,
    conferences,
    copilotMessages,
    signedEvents,
    auditLogs,
  });
});

app.post('/api/parent/learners/:learnerId/guardian-consent', (req, res) => {
  const parent = requireUser(req, res);
  if (!parent || parent.role !== 'parent') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Parent or legal guardian role required.' });
  }
  const db = store.getDb();
  const learner = db.users[req.params.learnerId];
  if (!learner) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Linked learner not found.' });
  }
  learner.guardianLinkStatus = 'verified';
  parent.guardianConsentAcknowledgedAt = new Date().toISOString();
  db.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: learner.id,
    category: 'governance',
    title: 'Guardian Kenya DPA Consent Confirmed',
    body: `${parent.firstName} ${parent.surname} re-confirmed minor guardian consent under Kenya DPA 2019.`,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  store.recordAudit({
    actorUserId: parent.id,
    actorRole: 'parent',
    action: 'guardian_minor_consent_acknowledged',
    targetTable: 'guardian_relationships',
    targetId: learner.id,
    decision: 'allow',
    reason: `Verified guardian ${parent.firstName} ${parent.surname} acknowledged Kenya DPA 2019 minor data safeguards.`,
  });
  store.save();
  return res.json({ acknowledgedAt: parent.guardianConsentAcknowledgedAt });
});

app.post('/api/parent/messages', (req, res) => {
  const parent = requireUser(req, res);
  if (!parent || parent.role !== 'parent') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Parent or legal guardian role required.' });
  }
  const { learnerId, mentorId, mentorName, text } = req.body as {
    learnerId?: string;
    mentorId?: string;
    mentorName?: string;
    text?: string;
  };
  if (!text?.trim() || !mentorName?.trim()) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Mentor name and message text are required.',
    });
  }
  const db = store.getDb();
  const now = new Date().toISOString();
  const msg = {
    id: `pmsg-${crypto.randomUUID().slice(0, 8)}`,
    parentUserId: parent.id,
    learnerId: learnerId || DEMO_VERIFIED_USER_ID,
    mentorId: mentorId || 'mentor-achieng',
    mentorName: mentorName.trim(),
    sender: 'parent' as const,
    text: text.trim(),
    createdAt: now,
  };
  db.parentMessages.push(msg);
  store.recordAudit({
    actorUserId: parent.id,
    actorRole: 'parent',
    action: 'parent_educator_message_sent',
    targetTable: 'school_nexus_messages',
    targetId: msg.id,
    decision: 'recorded',
    reason: `Encrypted School Nexus message sent to ${msg.mentorName}.`,
  });
  store.save();
  return res.status(201).json({ message: msg });
});

app.post('/api/parent/conferences', (req, res) => {
  const parent = requireUser(req, res);
  if (!parent || parent.role !== 'parent') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Parent or legal guardian role required.' });
  }
  const { learnerId, mentorName, conferenceType, slotLabel, topic } = req.body as {
    learnerId?: string;
    mentorName?: string;
    conferenceType?: 'one_on_one' | 'joint_multi_teacher';
    slotLabel?: string;
    topic?: string;
  };
  if (!mentorName?.trim() || !slotLabel?.trim()) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Mentor and preferred time slot are required.',
    });
  }
  const db = store.getDb();
  const booking = {
    id: `conf-${crypto.randomUUID().slice(0, 8)}`,
    parentUserId: parent.id,
    learnerId: learnerId || DEMO_VERIFIED_USER_ID,
    mentorName: mentorName.trim(),
    conferenceType:
      conferenceType === 'joint_multi_teacher'
        ? ('joint_multi_teacher' as const)
        : ('one_on_one' as const),
    slotLabel: slotLabel.trim(),
    topic: topic?.trim() || 'Term 2 CBC Pathway & Elective Alignment',
    status: 'confirmed' as const,
    createdAt: new Date().toISOString(),
  };
  db.parentConferences.unshift(booking);
  store.recordAudit({
    actorUserId: parent.id,
    actorRole: 'parent',
    action: 'parent_conference_booked',
    targetTable: 'school_nexus_conferences',
    targetId: booking.id,
    decision: 'allow',
    reason: `Booked ${booking.conferenceType} with ${booking.mentorName} (${booking.slotLabel}).`,
  });
  store.save();
  return res.status(201).json({ conference: booking });
});

app.post('/api/parent/events/:eventId/sign', (req, res) => {
  const parent = requireUser(req, res);
  if (!parent || parent.role !== 'parent') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Parent or legal guardian role required.' });
  }
  const { label } = req.body as { label?: string };
  const eventId = req.params.eventId.trim();
  const db = store.getDb();
  const now = new Date().toISOString();
  db.signedGuardianEvents[`${parent.id}:${eventId}`] = now;
  store.recordAudit({
    actorUserId: parent.id,
    actorRole: 'parent',
    action: `guardian_event_signed_${eventId}`,
    targetTable: 'guardian_event_consents',
    targetId: eventId,
    decision: 'allow',
    reason: `Guardian ${parent.firstName} ${parent.surname} signed: ${label || eventId}.`,
  });
  store.save();
  return res.json({ eventId, signedAt: now });
});

app.post('/api/parent/copilot', async (req, res) => {
  const parent = requireUser(req, res);
  if (!parent || parent.role !== 'parent') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Parent or legal guardian role required.' });
  }
  const { learnerId, message } = req.body as {
    learnerId?: string;
    message?: string;
  };
  if (!message?.trim()) {
    return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Message text is required.' });
  }
  const db = store.getDb();
  const targetId = learnerId || parent.linkedLearnerIds?.[0] || DEMO_VERIFIED_USER_ID;
  const learner = db.users[targetId];
  if (!learner) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Linked learner not found.' });
  }
  const consent = db.consents[learner.id];
  if (!consent?.guardian_visibility) {
    store.recordAudit({
      actorUserId: parent.id,
      actorRole: 'parent',
      action: 'parent_copilot_blocked_by_consent',
      targetTable: 'consent_records',
      targetId: learner.id,
      decision: 'deny',
      reason: 'Learner paused guardian_visibility under Kenya DPA 2019 controls.',
    });
    return res.status(403).json({
      code: 'CONSENT_REQUIRED',
      message: `${learner.firstName} has paused Guardian Visibility in Learner Compass privacy settings. Parent AI Copilot cannot access learner records until re-enabled.`,
    });
  }

  const verifiedAssessments = db.assessments.filter(
    (a) => a.learnerUserId === learner.id && a.authenticityStatus === 'verified'
  );
  const milestones = db.milestones.filter((m) => m.learnerUserId === learner.id);

  const userMsg = {
    id: `pcop-${Date.now()}-u`,
    parentUserId: parent.id,
    learnerId: learner.id,
    role: 'user' as const,
    text: message.trim(),
    createdAt: new Date().toISOString(),
  };
  db.parentCopilotMessages.push(userMsg);

  try {
    const history = db.parentCopilotMessages
      .filter((m) => m.parentUserId === parent.id && m.learnerId === learner.id)
      .slice(0, -1)
      .map((m) => ({ role: m.role, text: m.text }));

    const result = await generateParentCopilotResponse({
      parent,
      learner,
      verifiedAssessments,
      upcomingMilestones: milestones.filter((m) => !m.isCompleted).map((m) => m.title),
      completedMilestones: milestones.filter((m) => m.isCompleted).map((m) => m.title),
      history,
      parentMessage: userMsg.text,
    });

    const assistantMsg = {
      id: `pcop-${Date.now()}-a`,
      parentUserId: parent.id,
      learnerId: learner.id,
      role: 'assistant' as const,
      text: result.reply,
      createdAt: new Date().toISOString(),
    };
    db.parentCopilotMessages.push(assistantMsg);
    store.recordAudit({
      actorUserId: parent.id,
      actorRole: 'parent',
      action: 'parent_copilot_grounded_guidance',
      targetTable: 'assessment_records',
      targetId: learner.id,
      decision: 'allow',
      reason: 'Generated consent-verified parent coaching response.',
    });
    store.save();
    return res.json({ userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : 'Upstream Gemini service error';
    return res.status(502).json({
      code: 'GEMINI_UPSTREAM_ERROR',
      message: errorMessage,
    });
  }
});

// ============================================================================
// SCHOOL NEXUS ADMIN (ADR-001 MEMBERSHIP/UPI & ADR-002 HUMAN CERTIFICATION)
// ============================================================================
app.get('/api/school-admin/dashboard', (req, res) => {
  const admin = requireUser(req, res);
  if (!admin || admin.role !== 'school_admin') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'School Admin role required.' });
  }
  const db = store.getDb();
  const schoolUsers = Object.values(db.users).filter(
    (u) => u.schoolId === admin.schoolId
  );

  // ADR-002 Certification Queue: Uploaded assessments awaiting human review
  const pendingAssessments = db.assessments
    .filter(
      (a) =>
        a.schoolId === admin.schoolId && a.authenticityStatus === 'pending_review'
    )
    .map((a) => {
      const learner = db.users[a.learnerUserId];
      return {
        id: a.id,
        learnerUserId: a.learnerUserId,
        learnerName: learner
          ? `${learner.firstName} ${learner.surname}`.trim()
          : 'Unknown Learner',
        learnerUpi: learner?.learnerUpi ?? 'Unlinked',
        title: a.title,
        version: a.version,
        provenanceType: a.provenanceType,
        sha256Hash: a.sha256Hash,
        dimensionCount: a.dimensions.length,
        dimensions: a.dimensions,
        createdAt: a.createdAt,
      };
    });

  // ADR-001 Membership & School-Assisted UPI Verification Queue
  const pendingMemberships = schoolUsers
    .filter((u) => u.schoolStatus === 'pending' || u.upiStatus === 'pending')
    .map((u) => ({
      id: u.id,
      fullName: `${u.firstName} ${u.surname}`.trim() || u.email || 'New User',
      role: u.role,
      learningStage: u.learningStage,
      schoolStatus: u.schoolStatus,
      learnerUpi: u.learnerUpi,
      upiStatus: u.upiStatus,
      createdAt: u.createdAt,
    }));

  // Operational Roster Summary ONLY — strictly omits unconsented psychometric scores
  const rosterSummary = schoolUsers
    .filter((u) => u.role === 'learner' || u.role === 'teacher')
    .map((u) => ({
      id: u.id,
      fullName: `${u.firstName} ${u.surname}`.trim(),
      role: u.role,
      identifier: u.role === 'teacher' ? u.teacherCode : u.learnerUpi,
      learningStage: u.learningStage,
      schoolStatus: u.schoolStatus,
      verificationStatus:
        u.role === 'teacher' ? u.teacherVerificationStatus : u.upiStatus,
    }));

  const school = db.schools.find((s) => s.id === admin.schoolId) ?? db.schools[0];

  return res.json({
    admin,
    school,
    stats: {
      totalLearners: schoolUsers.filter((u) => u.role === 'learner').length,
      totalTeachers: schoolUsers.filter((u) => u.role === 'teacher').length,
      pendingCertifications: pendingAssessments.length,
      pendingMemberships: pendingMemberships.length,
    },
    pendingAssessments,
    pendingMemberships,
    rosterSummary,
    auditLogs: db.auditLogs.slice(0, 25),
  });
});

app.post('/api/school-admin/assessments/:assessmentId/certify', (req, res) => {
  const admin = requireUser(req, res);
  if (!admin || admin.role !== 'school_admin') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'School Admin role required.' });
  }
  const { decision } = req.body as { decision?: 'verified' | 'rejected' };
  if (decision !== 'verified' && decision !== 'rejected') {
    return res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Decision must be verified or rejected.' });
  }
  const db = store.getDb();
  const record = db.assessments.find(
    (a) => a.id === req.params.assessmentId && a.schoolId === admin.schoolId
  );
  if (!record) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Pending assessment record not found.' });
  }
  record.authenticityStatus = decision;
  record.certifiedBy =
    decision === 'verified'
      ? `School Nexus (${admin.firstName} ${admin.surname})`
      : null;
  record.certifiedAt = decision === 'verified' ? new Date().toISOString() : null;

  db.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: record.learnerUserId,
    category: 'assessment',
    title:
      decision === 'verified'
        ? 'Uploaded Report Certified by School Nexus'
        : 'Uploaded Report Returned for Resubmission',
    body:
      decision === 'verified'
        ? `"${record.title}" (v${record.version}) passed ADR-002 human certification.`
        : `"${record.title}" could not be certified. Please upload a clearer official report.`,
    isRead: false,
    createdAt: new Date().toISOString(),
  });

  store.recordAudit({
    actorUserId: admin.id,
    actorRole: 'school_admin',
    action: `adr002_assessment_${decision}`,
    targetTable: 'assessment_records',
    targetId: record.id,
    decision: decision === 'verified' ? 'allow' : 'deny',
    reason: `School Admin ${admin.firstName} ${admin.surname} marked "${record.title}" as ${decision}.`,
  });
  store.save();
  return res.json({ record });
});

app.post('/api/school-admin/users/:userId/verify-membership', (req, res) => {
  const admin = requireUser(req, res);
  if (!admin || admin.role !== 'school_admin') {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'School Admin role required.' });
  }
  const db = store.getDb();
  const target = db.users[req.params.userId];
  if (!target || target.schoolId !== admin.schoolId) {
    return res.status(404).json({ code: 'NOT_FOUND', message: 'Pending school member not found.' });
  }
  target.schoolStatus = 'verified';
  if (target.upiStatus === 'pending') {
    target.upiStatus = 'verified';
  }
  db.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: target.id,
    category: 'governance',
    title: 'School Membership & Identity Verified',
    body: `${admin.schoolName} confirmed your School Nexus membership. Full workspace access is unlocked.`,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  store.recordAudit({
    actorUserId: admin.id,
    actorRole: 'school_admin',
    action: 'adr001_school_membership_verified',
    targetTable: 'users',
    targetId: target.id,
    decision: 'allow',
    reason: `Verified school membership and UPI status for ${target.firstName} ${target.surname}.`,
  });
  store.save();
  return res.json({ user: target });
});

// Reset demo helper for testing
app.post('/api/demo/reset', (_req, res) => {
  store.resetDemo();
  return res.json({ ok: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Future Fit Learner Compass running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
