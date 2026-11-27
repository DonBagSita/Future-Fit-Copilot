import { useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from './api';
import { AppShell } from './components/AppShell';
import { TeacherShell } from './components/TeacherShell';
import { AuthEntryScreen } from './screens/AuthEntryScreen';
import { BuddyAiScreen } from './screens/BuddyAiScreen';
import { CompassScreen, type CompassSubTab } from './screens/CompassScreen';
import { HomeDashboardScreen } from './screens/HomeDashboardScreen';
import { ParentPortalScreen } from './screens/ParentPortalScreen';
import { ProfilePrivacyScreen } from './screens/ProfilePrivacyScreen';
import { RoadmapScreen } from './screens/RoadmapScreen';
import { SchoolAdminScreen } from './screens/SchoolAdminScreen';
import { UnifiedOnboardingScreen } from './screens/UnifiedOnboardingScreen';
import { VerificationPendingScreen } from './screens/VerificationPendingScreen';
import { TeacherCopilotScreen } from './screens/teacher/TeacherCopilotScreen';
import { TeacherHomeScreen } from './screens/teacher/TeacherHomeScreen';
import { TeacherInvitationsScreen } from './screens/teacher/TeacherInvitationsScreen';
import { TeacherLearnersScreen } from './screens/teacher/TeacherLearnersScreen';
import { TeacherProfileScreen } from './screens/teacher/TeacherProfileScreen';
import type {
  AppTab,
  DashboardPayload,
  ParentDashboardPayload,
  ProfileSubView,
  SchoolAdminDashboardPayload,
  TeacherDashboardPayload,
  TeacherTab,
  UserAccount,
} from './types';

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [resolvedGate, setResolvedGate] = useState<{
    screen: string;
    banner: string | null;
  } | null>(null);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [teacherDashboard, setTeacherDashboard] =
    useState<TeacherDashboardPayload | null>(null);
  const [parentDashboard, setParentDashboard] =
    useState<ParentDashboardPayload | null>(null);
  const [adminDashboard, setAdminDashboard] =
    useState<SchoolAdminDashboardPayload | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('home');
  const [compassSubTab, setCompassSubTab] = useState<CompassSubTab>('available');
  const [profileSubView, setProfileSubView] = useState<ProfileSubView>('overview');

  async function refreshWorkspace() {
    try {
      const { resolved, user: resolvedUser } = await apiRequest<{
        resolved: { screen: string; banner: string | null };
        user: UserAccount;
      }>('/api/workspace/resolve');
      setUser(resolvedUser);
      setResolvedGate(resolved);

      if (
        !resolvedUser.onboardingCompleted ||
        resolved.screen === 'VERIFICATION_PENDING_GATE'
      ) {
        setDashboard(null);
        setTeacherDashboard(null);
        setParentDashboard(null);
        setAdminDashboard(null);
        return;
      }

      if (resolved.screen === 'TEACHER_CATALYST') {
        const payload = await apiRequest<TeacherDashboardPayload>(
          '/api/teacher/dashboard'
        );
        setTeacherDashboard(payload);
        setDashboard(null);
        setParentDashboard(null);
        setAdminDashboard(null);
      } else if (resolved.screen === 'PARENT_PORTAL') {
        const payload = await apiRequest<ParentDashboardPayload>(
          '/api/parent/dashboard'
        );
        setParentDashboard(payload);
        setDashboard(null);
        setTeacherDashboard(null);
        setAdminDashboard(null);
      } else if (resolved.screen === 'SCHOOL_NEXUS') {
        const payload = await apiRequest<SchoolAdminDashboardPayload>(
          '/api/school-admin/dashboard'
        );
        setAdminDashboard(payload);
        setDashboard(null);
        setTeacherDashboard(null);
        setParentDashboard(null);
      } else {
        const payload = await apiRequest<DashboardPayload>(
          '/api/learner/dashboard'
        );
        setDashboard(payload);
        setTeacherDashboard(null);
        setParentDashboard(null);
        setAdminDashboard(null);
      }
    } catch {
      setStoredToken(null);
      setUser(null);
      setResolvedGate(null);
      setDashboard(null);
      setTeacherDashboard(null);
      setParentDashboard(null);
      setAdminDashboard(null);
    }
  }

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBooting(false);
      return;
    }
    refreshWorkspace().finally(() => setBooting(false));
  }, []);

  function handleSignOut() {
    setStoredToken(null);
    setUser(null);
    setResolvedGate(null);
    setDashboard(null);
    setTeacherDashboard(null);
    setParentDashboard(null);
    setAdminDashboard(null);
    setActiveTab('home');
    setTeacherTab('home');
  }

  if (booting) {
    return (
      <div className="min-h-screen aurora-canvas text-white flex items-center justify-center">
        <p className="text-sm text-slate-300">Loading Future Fit Workspace...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthEntryScreen
        onAuthenticated={async (authenticatedUser) => {
          setUser(authenticatedUser);
          setActiveTab('home');
          setTeacherTab('home');
          await refreshWorkspace();
        }}
      />
    );
  }

  if (!user.onboardingCompleted) {
    return (
      <UnifiedOnboardingScreen
        user={user}
        onUserUpdated={(updated) => setUser(updated)}
        onCompleted={async () => {
          await refreshWorkspace();
          setActiveTab('home');
          setTeacherTab('home');
        }}
        onSwitchAccount={handleSignOut}
      />
    );
  }

  if (resolvedGate?.screen === 'VERIFICATION_PENDING_GATE') {
    return (
      <VerificationPendingScreen
        user={user}
        banner={resolvedGate.banner}
        onRefresh={refreshWorkspace}
        onSignOut={handleSignOut}
      />
    );
  }

  if (user.role === 'parent' && parentDashboard) {
    return (
      <ParentPortalScreen
        data={parentDashboard}
        onUpdated={refreshWorkspace}
        onSignOut={handleSignOut}
      />
    );
  }

  if (user.role === 'school_admin' && adminDashboard) {
    return (
      <SchoolAdminScreen
        data={adminDashboard}
        onUpdated={refreshWorkspace}
        onSignOut={handleSignOut}
      />
    );
  }

  if (user.role === 'teacher') {
    return (
      <TeacherShell
        teacher={teacherDashboard?.teacher ?? user}
        activeTab={teacherTab}
        pendingLinksCount={teacherDashboard?.pendingLinks ?? 0}
        onSelectTab={setTeacherTab}
        onSignOut={handleSignOut}
      >
        {teacherTab === 'home' && teacherDashboard && (
          <TeacherHomeScreen
            data={teacherDashboard}
            onSelectTab={setTeacherTab}
          />
        )}

        {teacherTab === 'learners' && teacherDashboard && (
          <TeacherLearnersScreen
            cohort={teacherDashboard.cohort}
            onCohortUpdated={refreshWorkspace}
          />
        )}

        {teacherTab === 'copilot' && (
          <TeacherCopilotScreen
            authorizedCount={teacherDashboard?.consentAuthorizedCount ?? 0}
            restrictedCount={teacherDashboard?.consentRestrictedCount ?? 0}
          />
        )}

        {teacherTab === 'invitations' && teacherDashboard && (
          <TeacherInvitationsScreen
            teacher={teacherDashboard.teacher}
            invitations={teacherDashboard.invitations}
            onUpdated={refreshWorkspace}
          />
        )}

        {teacherTab === 'profile' && teacherDashboard && (
          <TeacherProfileScreen
            teacher={teacherDashboard.teacher}
            auditLogs={teacherDashboard.auditLogs}
            onProfileUpdated={refreshWorkspace}
            onSignOut={handleSignOut}
          />
        )}
      </TeacherShell>
    );
  }

  return (
    <AppShell
      user={user}
      activeTab={activeTab}
      unreadNotifications={dashboard?.unreadNotifications ?? 0}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        if (tab === 'profile') setProfileSubView('overview');
      }}
      onOpenNotifications={() => {
        setProfileSubView('notifications');
        setActiveTab('profile');
      }}
      onOpenPrivacy={() => {
        setProfileSubView('privacy');
        setActiveTab('profile');
      }}
      onSignOut={handleSignOut}
    >
      {activeTab === 'home' && dashboard && (
        <HomeDashboardScreen
          data={dashboard}
          onNavigateTab={(tab) => {
            if (tab === 'compass') setCompassSubTab('completed');
            setActiveTab(tab);
          }}
          onOpenCareers={() => {
            setCompassSubTab('careers');
            setActiveTab('compass');
          }}
          onOpenResources={() => {
            setCompassSubTab('resources');
            setActiveTab('compass');
          }}
        />
      )}

      {activeTab === 'compass' && (
        <CompassScreen
          user={user}
          initialSubTab={compassSubTab}
          onDataChanged={refreshWorkspace}
        />
      )}

      {activeTab === 'buddy' && (
        <BuddyAiScreen
          user={user}
          onOpenPrivacySettings={() => {
            setProfileSubView('privacy');
            setActiveTab('profile');
          }}
          onRoadmapUpdated={refreshWorkspace}
        />
      )}

      {activeTab === 'roadmap' && (
        <RoadmapScreen onMilestoneChanged={refreshWorkspace} />
      )}

      {activeTab === 'profile' && (
        <ProfilePrivacyScreen
          user={user}
          initialView={profileSubView}
          onConsentChanged={refreshWorkspace}
          onOpenAssessmentHistory={() => {
            setCompassSubTab('completed');
            setActiveTab('compass');
          }}
          onSignOut={handleSignOut}
        />
      )}
    </AppShell>
  );
}
