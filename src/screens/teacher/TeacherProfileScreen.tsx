import React, { useState } from 'react';
import { CheckCircle2, Edit3, Save, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../api';
import { ResilientImage } from '../../components/ResilientImage';
import { TEACHER_AVATAR_SRC } from '../../components/TeacherShell';
import type { AuditLogEntry, UserAccount } from '../../types';

interface TeacherProfileScreenProps {
  teacher: UserAccount;
  auditLogs: AuditLogEntry[];
  onProfileUpdated: () => void;
  onSignOut: () => void;
}

export function TeacherProfileScreen({
  teacher,
  auditLogs,
  onProfileUpdated,
  onSignOut,
}: TeacherProfileScreenProps) {
  const [editing, setEditing] = useState(false);
  const [designation, setDesignation] = useState(
    teacher.teacherDesignation || 'STEM & Career Guidance Lead'
  );
  const [subjectsText, setSubjectsText] = useState(
    (teacher.teacherSubjects ?? ['Computer Studies']).join(', ')
  );
  const [gradesText, setGradesText] = useState(
    (teacher.teacherGrades ?? ['Grade 10B']).join(', ')
  );
  const [goalsText, setGoalsText] = useState(
    (teacher.teacherDevelopmentGoals ?? ['Differentiated STEM Guidance']).join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const split = (val: string) =>
      val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    try {
      await apiRequest('/api/teacher/profile', {
        method: 'PUT',
        body: JSON.stringify({
          designation,
          subjects: split(subjectsText),
          grades: split(gradesText),
          developmentGoals: split(goalsText),
        }),
      });
      setEditing(false);
      setSavedMsg('Educator profile saved and recorded in governance log.');
      onProfileUpdated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-[24px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <ResilientImage
            src={TEACHER_AVATAR_SRC}
            alt={`${teacher.firstName} educator avatar`}
            className="w-16 h-16 rounded-2xl object-cover border border-sky-400/35 shrink-0"
          />
          <div>
            <h1 className="font-display text-2xl font-semibold text-white">
              Ms. {teacher.firstName} {teacher.surname}
            </h1>
            <p className="text-sm text-slate-300">
              {teacher.teacherDesignation || 'Educator'} · {teacher.schoolName}
            </p>
            <p className="text-xs text-emerald-300 mt-1 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono">{teacher.teacherCode}</span> · School Verified
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditing((v) => !v);
              setSavedMsg(null);
            }}
            className="min-h-[44px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-sky-200 hover:text-white flex items-center gap-1.5 whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{editing ? 'Cancel Edit' : 'Edit Profile'}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-4 rounded-xl glass-panel-soft text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap"
          >
            Switch Account
          </button>
        </div>
      </section>

      {savedMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-xs text-emerald-200">
          {savedMsg}
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="glass-panel rounded-[24px] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Update Educator Focus &amp; Classes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Designation
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Assigned Classes (comma-separated)
              </label>
              <input
                type="text"
                value={gradesText}
                onChange={(e) => setGradesText(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Teaching Subjects (comma-separated)
              </label>
              <input
                type="text"
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Development Priorities (comma-separated)
              </label>
              <input
                type="text"
                value={goalsText}
                onChange={(e) => setGoalsText(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#090E23]/80 border border-indigo-400/25 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] px-5 rounded-xl cta-gradient text-xs font-semibold text-white inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save Educator Profile'}</span>
          </button>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel rounded-[20px] p-5 space-y-2">
            <p className="text-xs text-slate-400">Teaching Subjects</p>
            <p className="text-sm font-medium text-white">
              {(teacher.teacherSubjects ?? ['Computer Studies']).join(' · ')}
            </p>
          </div>
          <div className="glass-panel rounded-[20px] p-5 space-y-2">
            <p className="text-xs text-slate-400">Assigned Classes</p>
            <p className="text-sm font-medium text-white">
              {(teacher.teacherGrades ?? ['Grade 10B']).join(' · ')}
            </p>
          </div>
          <div className="glass-panel rounded-[20px] p-5 space-y-2">
            <p className="text-xs text-slate-400">Development Priorities</p>
            <p className="text-sm font-medium text-white">
              {(teacher.teacherDevelopmentGoals ?? ['STEM Guidance']).join(' · ')}
            </p>
          </div>
        </div>
      )}

      <section className="glass-panel rounded-[24px] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-white">
            Educator Governance &amp; Audit Log
          </h2>
        </div>

        <div className="space-y-2.5">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="p-3.5 rounded-xl bg-[#090E23]/70 border border-indigo-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-mono text-sky-200">{log.action}</p>
                <p className="text-slate-300 mt-0.5">{log.reason}</p>
              </div>
              <span className="font-mono text-slate-500 shrink-0">
                {new Date(log.occurredAt).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
