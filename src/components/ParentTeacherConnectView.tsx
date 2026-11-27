import React, { useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FileSignature,
  MessageSquare,
  Send,
  ShieldCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { apiRequest } from '../api';
import { ResilientImage } from './ResilientImage';
import { TEACHER_AVATAR_SRC } from './TeacherShell';
import type {
  ParentChildSummary,
  ParentConferenceBooking,
  ParentTeacherMessage,
} from '../types';

interface ParentTeacherConnectViewProps {
  child: ParentChildSummary;
  messages: ParentTeacherMessage[];
  conferences: ParentConferenceBooking[];
  signedEvents: Record<string, string>;
  onUpdated: () => void;
}

interface FacultyMentor {
  id: string;
  name: string;
  initials: string;
  roleTitle: string;
  department: string;
  availability: string;
  officeHours: string;
  tags?: string[];
  recentLog?: string;
  primary?: boolean;
  actionNeeded?: boolean;
  avatarUrl?: string;
}

const FACULTY_MENTORS: FacultyMentor[] = [
  {
    id: 'mentor-achieng',
    name: 'Ms. Grace Achieng',
    initials: 'GA',
    roleTitle: 'Class Teacher (10-Alpha) & STEM Lead',
    department: 'Primary Contact',
    availability: 'Available Today',
    officeHours: 'Office Hours: 2:00 PM – 4:00 PM EAT',
    tags: ['Attendance', 'General Welfare', 'Core CBC Guidance'],
    primary: true,
    avatarUrl: TEACHER_AVATAR_SRC,
  },
  {
    id: 'mentor-mwangi',
    name: 'Mr. Daniel Mwangi',
    initials: 'DM',
    roleTitle: 'Senior Mathematics Specialist',
    department: 'Math & Logic',
    availability: 'Next slot: Today 3:30 PM',
    officeHours: 'Mon–Fri · 3:00 PM – 4:30 PM EAT',
    recentLog:
      'Logged feedback on Unit 1 Algebra & Functions — recommended Alex explore introductory discrete math enrichment.',
  },
  {
    id: 'mentor-kimani',
    name: 'Dr. Faith Kimani',
    initials: 'FK',
    roleTitle: 'Career Guidance & University Advisor',
    department: 'Pathway & Admissions',
    availability: 'Available for Term 2 Subject Selection',
    officeHours: 'Tue & Thu · 10:00 AM – 3:00 PM EAT',
  },
  {
    id: 'mentor-kiprop',
    name: 'Coach Brian Kiprop',
    initials: 'BK',
    roleTitle: 'Robotics & Coding Olympiad Lead',
    department: 'STEM Co-Curricular',
    availability: 'Regional STEM Hackathon Invite',
    officeHours: 'Wed & Fri · 3:30 PM – 5:00 PM EAT',
    actionNeeded: true,
  },
];

const TIME_SLOTS = [
  'Tomorrow · 2:30 PM EAT (25 min)',
  'Thursday · 3:30 PM EAT (25 min)',
  'Friday · 11:00 AM EAT (25 min)',
];

export function ParentTeacherConnectView({
  child,
  messages,
  conferences,
  signedEvents,
  onUpdated,
}: ParentTeacherConnectViewProps) {
  const [activeMentorId, setActiveMentorId] = useState<string>('mentor-achieng');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  // Conference Booking Modal
  const [bookingModal, setBookingModal] = useState<{
    mentorName: string;
    conferenceType: 'one_on_one' | 'joint_multi_teacher';
    defaultTopic: string;
  } | null>(null);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [bookingTopic, setBookingTopic] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);

  // Hackathon Consent Modal
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [signingConsent, setSigningConsent] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const activeMentor =
    FACULTY_MENTORS.find((m) => m.id === activeMentorId) ?? FACULTY_MENTORS[0];
  const hackathonSignedAt = signedEvents['stem_hackathon_2026'];

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim() || sending) return;
    setSending(true);
    setBanner(null);
    try {
      await apiRequest('/api/parent/messages', {
        method: 'POST',
        body: JSON.stringify({
          learnerId: child.id,
          mentorId: activeMentor.id,
          mentorName: activeMentor.name,
          text: replyText.trim(),
        }),
      });
      setReplyText('');
      setBanner(`Message sent to ${activeMentor.name} via encrypted School Nexus log.`);
      onUpdated();
    } finally {
      setSending(false);
    }
  }

  async function handleConfirmBooking() {
    if (!bookingModal || bookingBusy) return;
    setBookingBusy(true);
    setBanner(null);
    try {
      await apiRequest('/api/parent/conferences', {
        method: 'POST',
        body: JSON.stringify({
          learnerId: child.id,
          mentorName: bookingModal.mentorName,
          conferenceType: bookingModal.conferenceType,
          slotLabel: selectedSlot,
          topic: bookingTopic.trim() || bookingModal.defaultTopic,
        }),
      });
      setBanner(
        `Confirmed ${
          bookingModal.conferenceType === 'joint_multi_teacher'
            ? 'Joint Multi-Teacher Briefing'
            : `call with ${bookingModal.mentorName}`
        } for ${selectedSlot}.`
      );
      setBookingModal(null);
      setBookingTopic('');
      onUpdated();
    } finally {
      setBookingBusy(false);
    }
  }

  async function handleSignHackathonConsent() {
    if (signingConsent) return;
    setSigningConsent(true);
    setBanner(null);
    try {
      await apiRequest('/api/parent/events/stem_hackathon_2026/sign', {
        method: 'POST',
        body: JSON.stringify({
          label: `Regional STEM Hackathon Participation Consent for ${child.fullName}`,
        }),
      });
      setShowConsentModal(false);
      setBanner(
        `Digital guardian consent signed for ${child.fullName}’s Regional STEM Hackathon and logged to School Nexus.`
      );
      onUpdated();
    } finally {
      setSigningConsent(false);
    }
  }

  const mentorMessages = messages.filter(
    (m) => m.mentorId === activeMentor.id || m.mentorName === activeMentor.name
  );

  return (
    <div className="space-y-6">
      {/* Direct School Portal Hero */}
      <section className="glass-panel rounded-[24px] p-6 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-sky-300">
              Direct School Portal · {child.schoolName || 'Greenwood High School'}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white">
              Teacher Connect &amp; Support
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Verified School Nexus communication channels for {child.fullName} ({child.learningStage}).
            </p>
          </div>
          <span className="text-xs font-medium text-emerald-300 whitespace-nowrap shrink-0">
            School Open · 4 Assigned Mentors
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#090E23]/70 border border-indigo-400/20 flex items-center gap-3 text-xs text-slate-200">
          <Clock className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-amber-200">Office Hours:</strong> 8:00 AM – 4:30 PM EAT · Urgent welfare queries are routed directly to the Dean of Students.
          </span>
        </div>
      </section>

      {banner && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-sm text-emerald-200 flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{banner}</span>
        </div>
      )}

      {/* Faculty Mentors Grid (2-column on desktop, 1-column on mobile) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-white">
            Faculty Mentors
          </h2>
          <span className="text-xs text-slate-400">
            {child.schoolName || 'Greenwood High School'} · Term 2 Roster
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {FACULTY_MENTORS.map((mentor) => {
            const isSelected = activeMentor.id === mentor.id;
            return (
              <article
                key={mentor.id}
                className={`rounded-[22px] p-5 border flex flex-col justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'bg-sky-500/10 border-sky-400/50'
                    : 'glass-panel border-indigo-400/20'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    {mentor.avatarUrl ? (
                      <ResilientImage
                        src={mentor.avatarUrl}
                        alt={mentor.name}
                        className="w-12 h-12 rounded-2xl object-cover border border-sky-400/35 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center font-display text-sm font-bold text-sky-200 shrink-0">
                        {mentor.initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-white truncate">
                          {mentor.name}
                        </h3>
                        <span
                          className={`text-xs font-medium shrink-0 ${
                            mentor.actionNeeded && !hackathonSignedAt
                              ? 'text-amber-300'
                              : mentor.primary
                              ? 'text-sky-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {mentor.actionNeeded
                            ? hackathonSignedAt
                              ? 'Consent Signed'
                              : 'Action Needed'
                            : mentor.department}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 truncate">{mentor.roleTitle}</p>
                      <p className="text-[11px] text-emerald-300 mt-1">
                        {mentor.officeHours}
                      </p>
                    </div>
                  </div>

                  {mentor.tags && (
                    <p className="text-xs text-slate-400">
                      Focus: {mentor.tags.join(' · ')}
                    </p>
                  )}

                  {mentor.recentLog && (
                    <div className="p-3 rounded-xl bg-[#090E23]/70 border border-indigo-400/15 text-xs text-slate-300 leading-relaxed">
                      <span className="font-semibold text-sky-200">Recent Log: </span>
                      {mentor.recentLog}
                    </div>
                  )}

                  {mentor.actionNeeded && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-2.5 text-xs text-amber-100">
                      <Award className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        {child.fullName} has been invited to represent {child.schoolName || 'Greenwood High'} at next month&apos;s Regional STEM Hackathon.
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Row */}
                <div className="flex items-center gap-2.5 pt-2 border-t border-indigo-400/15">
                  {mentor.actionNeeded ? (
                    <button
                      type="button"
                      onClick={() => setShowConsentModal(true)}
                      className={`w-full min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 ${
                        hackathonSignedAt
                          ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200'
                          : 'cta-gradient text-white'
                      }`}
                    >
                      <FileSignature className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {hackathonSignedAt
                          ? 'Hackathon Consent Signed · View Receipt'
                          : 'View & Sign Hackathon Consent'}
                      </span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveMentorId(mentor.id)}
                        className="flex-1 min-h-[42px] px-3 rounded-xl cta-gradient text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Message</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBookingModal({
                            mentorName: mentor.name,
                            conferenceType: 'one_on_one',
                            defaultTopic: `1-on-1 Consultation for ${child.fullName}`,
                          });
                          setSelectedSlot(TIME_SLOTS[0]);
                        }}
                        className="flex-1 min-h-[42px] px-3 rounded-xl glass-panel-soft hover:border-sky-400/45 text-xs font-medium text-sky-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Book Call</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Live Educator Thread + Multi-Teacher Conference Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Direct Thread & Quick Reply */}
        <section className="lg:col-span-7 glass-panel rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Direct Thread · {activeMentor.name}
                </h2>
                <p className="text-xs text-slate-400">{activeMentor.roleTitle}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {FACULTY_MENTORS.slice(0, 3).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMentorId(m.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      activeMentor.id === m.id
                        ? 'bg-indigo-600 text-white'
                        : 'glass-panel-soft text-slate-300 hover:text-white'
                    }`}
                  >
                    {m.name.split(' ').slice(-1)[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {mentorMessages.length === 0 ? (
                <p className="text-xs text-slate-400 p-4 rounded-xl bg-[#090E23]/60">
                  Start an encrypted School Nexus conversation with {activeMentor.name} below.
                </p>
              ) : (
                mentorMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'parent'
                        ? 'bg-sky-500/18 border border-sky-400/35 text-white ml-8'
                        : 'bg-[#090E23]/75 border border-indigo-400/20 text-slate-200 mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-slate-400">
                      <span className="font-semibold text-sky-200">
                        {msg.sender === 'parent' ? 'You (Guardian)' : msg.mentorName}
                      </span>
                      <span className="font-mono">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p>{msg.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleSendMessage} className="flex items-center gap-2.5 pt-2 border-t border-indigo-400/15">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Write to ${activeMentor.name}...`}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#090E23]/85 border border-indigo-400/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={sending || !replyText.trim()}
              aria-label="Send encrypted message"
              className="min-h-[44px] px-4 rounded-xl cta-gradient text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </section>

        {/* Joint Multi-Teacher Conference + Confirmed Bookings */}
        <section className="lg:col-span-5 glass-panel rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sky-300">
              <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-white">
                Multi-Teacher Alignment
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Sync with {child.fullName}’s STEM Lead, Mathematics Specialist, and Career Advisor together in a structured 25-minute digital briefing.
            </p>
            <button
              type="button"
              onClick={() => {
                setBookingModal({
                  mentorName: 'STEM Lead, Math Specialist & Career Advisor',
                  conferenceType: 'joint_multi_teacher',
                  defaultTopic: `Term 2 CBC Pathway & Elective Alignment for ${child.fullName}`,
                });
                setSelectedSlot(TIME_SLOTS[0]);
              }}
              className="w-full min-h-[46px] px-4 rounded-xl cta-gradient text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Request Joint Multi-Teacher Conference</span>
            </button>
          </div>

          {conferences.length > 0 && (
            <div className="pt-4 border-t border-indigo-400/15 space-y-2.5">
              <p className="text-xs font-semibold text-slate-300">
                Scheduled Consultations ({conferences.length})
              </p>
              {conferences.slice(0, 3).map((conf) => (
                <div
                  key={conf.id}
                  className="p-3 rounded-xl glass-panel-soft text-xs space-y-0.5"
                >
                  <p className="font-semibold text-white">{conf.mentorName}</p>
                  <p className="text-emerald-300 font-mono">{conf.slotLabel}</p>
                  <p className="text-slate-400 truncate">{conf.topic}</p>
                </div>
              ))}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#090E23]/75 border border-indigo-400/15 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-slate-200">School Nexus Safeguard:</strong> Communications are encrypted, archived in the school administrative ledger, and compliant with Kenya DPA 2019.
            </span>
          </div>
        </section>
      </div>

      {/* Conference Booking Modal */}
      {bookingModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="conference-modal-title"
          className="fixed inset-0 z-50 bg-[#050816]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md glass-panel rounded-[24px] p-6 border border-sky-400/30 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-sky-300">
                  {bookingModal.conferenceType === 'joint_multi_teacher'
                    ? 'Joint Briefing'
                    : '1-on-1 Educator Call'}
                </p>
                <h2
                  id="conference-modal-title"
                  className="mt-0.5 font-display text-lg font-semibold text-white"
                >
                  {bookingModal.mentorName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBookingModal(null)}
                aria-label="Close booking dialog"
                className="min-h-[38px] min-w-[38px] rounded-xl glass-panel-soft flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">Select Available Slot</p>
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={`w-full min-h-[44px] px-4 rounded-xl border text-left text-xs font-medium transition-colors ${
                    selectedSlot === slot
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'glass-panel-soft border-indigo-400/20 text-slate-300'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Discussion Focus (Optional)
              </label>
              <input
                type="text"
                value={bookingTopic}
                onChange={(e) => setBookingTopic(e.target.value)}
                placeholder={bookingModal.defaultTopic}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#090E23]/85 border border-indigo-400/25 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <button
              type="button"
              disabled={bookingBusy}
              onClick={handleConfirmBooking}
              className="w-full min-h-[46px] rounded-xl cta-gradient text-xs sm:text-sm font-semibold text-white"
            >
              {bookingBusy ? 'Confirming Slot...' : 'Confirm School Nexus Booking'}
            </button>
          </div>
        </div>
      )}

      {/* Regional STEM Hackathon Digital Consent Modal */}
      {showConsentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hackathon-consent-title"
          className="fixed inset-0 z-50 bg-[#050816]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md glass-panel rounded-[24px] p-6 border border-amber-400/35 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-amber-300">
                  Coach Brian Kiprop · Co-Curricular Authorization
                </p>
                <h2
                  id="hackathon-consent-title"
                  className="mt-0.5 font-display text-lg font-semibold text-white"
                >
                  Regional STEM Hackathon Consent
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowConsentModal(false)}
                aria-label="Close consent dialog"
                className="min-h-[38px] min-w-[38px] rounded-xl glass-panel-soft flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 rounded-2xl glass-panel-soft text-xs text-slate-200 space-y-2 leading-relaxed">
              <p>
                <strong className="text-white">Learner:</strong> {child.fullName} ({child.learningStage} · {child.learnerUpi})
              </p>
              <p>
                <strong className="text-white">Event:</strong> Nairobi Regional Secondary STEM &amp; Robotics Hackathon (Hosted at Strathmore Innovation Hub, supervised by Greenwood High faculty).
              </p>
              <p className="text-slate-400">
                Digital guardian authorization is archived under Kenya DPA 2019 Section 33 minor protection controls.
              </p>
            </div>

            {hackathonSignedAt ? (
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Signed digitally on {new Date(hackathonSignedAt).toLocaleString()}.
                </span>
              </div>
            ) : (
              <button
                type="button"
                disabled={signingConsent}
                onClick={handleSignHackathonConsent}
                className="w-full min-h-[46px] rounded-xl cta-gradient text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
              >
                <FileSignature className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {signingConsent ? 'Recording Signature...' : 'Sign Guardian Authorization'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
