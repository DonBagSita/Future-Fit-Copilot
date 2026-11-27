import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AssessmentRecord, UserAccount } from './types.ts';

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export interface BuddyStructuredReply {
  reply: string;
  refusalTriggered: boolean;
  proposedRoadmapAction?: {
    title: string;
    items: Array<{ title: string; dueDays: number; category: string }>;
  };
}

export async function generateGroundedBuddyResponse(params: {
  user: UserAccount;
  verifiedAssessments: AssessmentRecord[];
  existingMilestones: string[];
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  userMessage: string;
}): Promise<BuddyStructuredReply> {
  const ai = getGeminiClient();

  const verifiedContext = params.verifiedAssessments.map((a) => ({
    title: a.title,
    version: a.version,
    provenance: a.provenanceType,
    dimensions: a.dimensions.map((d) => ({
      type: d.dimensionType,
      label: d.displayLabel,
      score: d.scoreNumeric,
      band: d.scoreBand,
    })),
  }));

  const systemInstruction = `You are Buddy AI, the Future Fit Learner Compass educational guide for ${params.user.firstName} ${params.user.surname} (${params.user.learningStage} at ${params.user.schoolName ?? 'their school'}).

STRICT GOVERNANCE & GROUNDING RULES:
1. Ground every strength, aptitude, interest, and career recommendation ONLY in the verified psychometric assessment context below. Never invent or hallucinate unverified scores.
2. IMMUTABILITY RULE: Psychometric scores are strictly read-only. If the learner asks you to change, boost, edit, or delete any score or test result, politely refuse (` + '`refusalTriggered: true`' + `), explain that original assessment records are immutable for integrity, and suggest constructive learning steps instead.
3. HUMAN-APPROVED ROADMAP ACTIONS: If the learner asks for skills to learn, study plans, career steps, or roadmap advice, you may include a concrete ` + '`proposedRoadmapAction`' + ` with 2-3 actionable milestones (each with a short title, realistic dueDays like 7 or 14, and category). Never claim items are already added; the UI will ask "Want to add these to your roadmap? [Yes] [No]".
4. Keep responses warm, encouraging, concise (2-4 short paragraphs or bullets), and tailored to a Kenyan secondary learner.

VERIFIED ASSESSMENT CONTEXT (READ-ONLY):
${JSON.stringify(verifiedContext)}

CURRENT ROADMAP ITEMS:
${JSON.stringify(params.existingMilestones)}
`;

  const recentConversation = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Buddy AI'}: ${m.text}`)
    .join('\n');

  const prompt = recentConversation
    ? `Recent conversation:\n${recentConversation}\n\nLearner: ${params.userMessage}`
    : `Learner: ${params.userMessage}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        required: ['reply', 'refusalTriggered'],
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Warm, grounded educational response for the learner.',
          },
          refusalTriggered: {
            type: Type.BOOLEAN,
            description: 'True only if the learner requested altering or fabricating psychometric scores.',
          },
          proposedRoadmapAction: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['title', 'dueDays', 'category'],
                  properties: {
                    title: { type: Type.STRING },
                    dueDays: { type: Type.INTEGER },
                    category: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Empty response received from Gemini.');
  }

  const parsed = JSON.parse(rawText) as BuddyStructuredReply;
  if (
    parsed.proposedRoadmapAction &&
    (!Array.isArray(parsed.proposedRoadmapAction.items) ||
      parsed.proposedRoadmapAction.items.length === 0)
  ) {
    delete parsed.proposedRoadmapAction;
  }
  return parsed;
}

export interface TeacherCopilotStructuredReply {
  reply: string;
  proposedActivityBrief?: {
    className: string;
    title: string;
    briefDescription: string;
    dueDays: number;
  };
}

export async function generateTeacherCopilotResponse(params: {
  teacher: UserAccount;
  priorityFocus: string;
  authorizedLearnersSummary: Array<{
    displayName: string;
    learningStage: string;
    strengths: string[];
    careerMatches: string[];
  }>;
  restrictedCount: number;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  teacherMessage: string;
}): Promise<TeacherCopilotStructuredReply> {
  const ai = getGeminiClient();

  const systemInstruction = `You are Teacher Copilot inside Future Fit Teacher Catalyst, assisting ${params.teacher.firstName} ${params.teacher.surname} (${params.teacher.teacherCode ?? 'Educator'} at ${params.teacher.schoolName ?? 'Greenwood High School'}).
Current Professional Focus: ${params.priorityFocus}.

STRICT PRIVACY & PEDAGOGICAL GUARDRAILS:
1. Only discuss insights from the authorized learners listed below. ${params.restrictedCount} learner(s) have paused teacher insight sharing under Kenya DPA 2019 — NEVER guess or fabricate insights for restricted learners.
2. Never suggest editing or altering original psychometric scores (they are immutable).
3. If the educator asks for class activities, lesson differentiation, or project ideas, include a concise ` + '`proposedActivityBrief`' + ` so the UI can ask: "Share activity brief with class? [Approve & Share] [Dismiss]".
4. Keep guidance practical, actionable, and concise for Kenyan secondary educators.

AUTHORIZED COHORT INSIGHTS:
${JSON.stringify(params.authorizedLearnersSummary)}
`;

  const recentConversation = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Educator' : 'Teacher Copilot'}: ${m.text}`)
    .join('\n');

  const prompt = recentConversation
    ? `Recent conversation:\n${recentConversation}\n\nEducator: ${params.teacherMessage}`
    : `Educator: ${params.teacherMessage}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        required: ['reply'],
        properties: {
          reply: { type: Type.STRING },
          proposedActivityBrief: {
            type: Type.OBJECT,
            required: ['className', 'title', 'briefDescription', 'dueDays'],
            properties: {
              className: { type: Type.STRING },
              title: { type: Type.STRING },
              briefDescription: { type: Type.STRING },
              dueDays: { type: Type.INTEGER },
            },
          },
        },
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Empty response received from Gemini.');
  }
  return JSON.parse(rawText) as TeacherCopilotStructuredReply;
}

export async function generateParentCopilotResponse(params: {
  parent: UserAccount;
  learner: UserAccount;
  verifiedAssessments: AssessmentRecord[];
  upcomingMilestones: string[];
  completedMilestones: string[];
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  parentMessage: string;
}): Promise<{ reply: string }> {
  const ai = getGeminiClient();

  const verifiedContext = params.verifiedAssessments.map((a) => ({
    title: a.title,
    version: a.version,
    dimensions: a.dimensions.map((d) => ({
      label: d.displayLabel,
      score: d.scoreNumeric,
      band: d.scoreBand,
    })),
  }));

  const systemInstruction = `You are Parent AI Copilot inside Future Fit Parent Compass, supporting parent/legal guardian ${params.parent.firstName} ${params.parent.surname} regarding their child ${params.learner.firstName} ${params.learner.surname} (${params.learner.learningStage} at ${params.learner.schoolName ?? 'Greenwood High School'}).
Career Aspiration: ${params.learner.aspiration || 'Software Engineering & STEM'}.

STRICT GOVERNANCE & PARENT COACHING RULES:
1. Ground every strength, aptitude, or subject note ONLY in the verified psychometric assessment and roadmap context below. Never invent grades or unverified test scores.
2. Psychometric scores are strictly read-only and immutable. Never suggest editing scores.
3. Give warm, practical, non-pressuring family coaching advice for a Kenyan secondary-school parent (e.g., relaxed dinner-table questions, unplugged 15-minute family activities, CBC Senior School elective awareness).
4. Keep replies clear, encouraging, and concise (2–4 short paragraphs or bullet points).

VERIFIED ASSESSMENT CONTEXT (GUARDIAN CONSENT VERIFIED):
${JSON.stringify(verifiedContext)}

COMPLETED MILESTONES:
${JSON.stringify(params.completedMilestones)}

UPCOMING MILESTONES:
${JSON.stringify(params.upcomingMilestones)}
`;

  const recentConversation = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Parent' : 'Parent Copilot'}: ${m.text}`)
    .join('\n');

  const prompt = recentConversation
    ? `Recent conversation:\n${recentConversation}\n\nParent: ${params.parentMessage}`
    : `Parent: ${params.parentMessage}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        required: ['reply'],
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Warm, grounded parent coaching guidance.',
          },
        },
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Empty response received from Gemini.');
  }
  return JSON.parse(rawText) as { reply: string };
}

