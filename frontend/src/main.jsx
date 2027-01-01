import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./components/ThemeProvider.jsx";
import MemberProfile from "./pages/member/Profile.jsx";
import MemberHome from "./pages/member/Home.jsx";
import MemberSettings from "./pages/member/Settings.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Departments from "./pages/Departments.jsx";
import Reports from "./pages/Reports.jsx";
import SuperadminUsers from "./pages/superadmin/Users.jsx";
import SecretaryMinutes from "./pages/secretary/Minutes.jsx";
import SecretaryNotices from "./pages/secretary/Notices.jsx";
import SecretaryRecords from "./pages/secretary/Records.jsx";
import SecretaryDepartment from "./pages/secretary/Department.jsx";
import CellWorkspace from "./pages/cell/CellWorkspace.jsx";
import CellAdminOversight from "./pages/cell/CellAdmin.jsx";
import ChurchLeadership from "./pages/church-admin/Leadership.jsx";
import LearnHub from "./pages/LearnHub.jsx";
import MoreHub, { GroupChatsPage, NotebookPage } from "./pages/MoreHub.jsx";
import EmbeddedTool from "./pages/EmbeddedTool.jsx";
import HelpCenter from "./pages/HelpCenter.jsx";
import LiveServices from "./pages/LiveServices.jsx";
import FeedbackCenter from "./pages/FeedbackCenter.jsx";
import { RoleProfile, RoleSettings } from "./pages/RoleAccountPages.jsx";
import { AuthProvider } from "./context/AuthProvider.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { BirthdayPushActionHandler } from "./components/BirthdayPushSetup.jsx";
import ScrollToTopOnNavigate from "./components/ScrollToTopOnNavigate.jsx";
import PwaInstallPrompt from "./components/PwaInstallPrompt.jsx";
import OfflineBanner from "./components/OfflineBanner.jsx";
import { allAccountRoles, expandedRoleBases } from "./lib/rolePaths.js";

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/push-sw.js", { scope: "/", updateViaCache: "none" })
    .catch((error) =>
      console.warn("Service worker registration failed:", error),
    );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTopOnNavigate />
            <PwaInstallPrompt />
            <OfflineBanner />
            <BirthdayPushActionHandler />
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route element={<ProtectedRoute roles={allAccountRoles} />}>
                <Route path="/cell" element={<CellWorkspace />} />
              </Route>
              <Route element={<ProtectedRoute roles={allAccountRoles} />}>
                <Route path="/learn" element={<LearnHub />} />
                <Route path="/more" element={<MoreHub />} />
                <Route path="/help" element={<HelpCenter />} />
                <Route path="/live-services" element={<LiveServices />} />
                <Route path="/feedback" element={<FeedbackCenter />} />
                <Route path="/notebook" element={<NotebookPage />} />
                <Route path="/group-chats" element={<GroupChatsPage />} />
                <Route path="/departments" element={<Departments />} />
                <Route path="/reports" element={<Reports />} />
                <Route
                  path="/tools/hymnbook"
                  element={
                    <EmbeddedTool
                      title="Hymnbook"
                      url="https://hymne-app.vercel.app"
                    />
                  }
                />
                <Route
                  path="/tools/bible"
                  element={
                    <EmbeddedTool
                      title="Bible"
                      url="https://www.biblegateway.com/"
                    />
                  }
                />
              </Route>
              <Route element={<ProtectedRoute roles={["member"]} />}>
                <Route
                  path="/member"
                  element={<Navigate to="/member/home" replace />}
                />
                <Route path="/member/home" element={<MemberHome />} />
                <Route
                  path="/member/notifications"
                  element={<MemberHome initialTab="Announcements" />}
                />
                <Route
                  path="/member/dashboard"
                  element={<Navigate to="/member/profile" replace />}
                />
                <Route path="/member/profile" element={<MemberProfile />} />
                <Route
                  path="/member/dashboard/profile"
                  element={<Navigate to="/member/profile" replace />}
                />
                <Route path="/member/settings" element={<MemberSettings />} />
              </Route>
              <Route element={<ProtectedRoute roles={["cell-admin"]} />}>
                <Route path="/cell-admin" element={<MemberHome />} />
                <Route
                  path="/cell-admin/home"
                  element={<Navigate to="/cell-admin" replace />}
                />
                <Route
                  path="/cell-admin/notifications"
                  element={
                    <Navigate to="/cell-admin?tab=announcements" replace />
                  }
                />
                <Route
                  path="/cell-admin/cells"
                  element={<CellAdminOversight />}
                />
                <Route path="/cell-admin/profile" element={<RoleProfile />} />
                <Route path="/cell-admin/settings" element={<RoleSettings />} />
              </Route>
              <Route element={<ProtectedRoute roles={["church-admin"]} />}>
                <Route path="/church-admin" element={<MemberHome />} />
                <Route
                  path="/church-admin/home"
                  element={<Navigate to="/church-admin" replace />}
                />
                <Route
                  path="/church-admin/notifications"
                  element={<MemberHome initialTab="Announcements" />}
                />
                <Route
                  path="/church-admin/leadership"
                  element={<ChurchLeadership />}
                />
                <Route path="/church-admin/profile" element={<RoleProfile />} />
                <Route
                  path="/church-admin/settings"
                  element={<RoleSettings />}
                />
              </Route>
              <Route
                element={<ProtectedRoute roles={["department-director"]} />}
              >
                <Route path="/department-director" element={<MemberHome />} />
                <Route
                  path="/department-director/home"
                  element={<Navigate to="/department-director" replace />}
                />
                <Route
                  path="/department-director/notifications"
                  element={<MemberHome initialTab="Announcements" />}
                />
                <Route
                  path="/department-director/profile"
                  element={<RoleProfile />}
                />
                <Route
                  path="/department-director/settings"
                  element={<RoleSettings />}
                />
              </Route>
              <Route
                path="/project-director"
                element={<Navigate to="/department-director" replace />}
              />
              <Route element={<ProtectedRoute roles={["superadmin"]} />}>
                <Route path="/superadmin" element={<MemberHome />} />
                <Route
                  path="/superadmin/home"
                  element={<Navigate to="/superadmin" replace />}
                />
                <Route
                  path="/superadmin/notifications"
                  element={<MemberHome initialTab="Announcements" />}
                />
                <Route path="/superadmin/users" element={<SuperadminUsers />} />
                <Route
                  path="/superadmin/leadership"
                  element={<ChurchLeadership />}
                />
                <Route path="/superadmin/profile" element={<RoleProfile />} />
                <Route path="/superadmin/settings" element={<RoleSettings />} />
              </Route>
              <Route
                element={<ProtectedRoute roles={["program-coordinator"]} />}
              >
                <Route path="/program-coordinator" element={<MemberHome />} />
                <Route
                  path="/program-coordinator/home"
                  element={<Navigate to="/program-coordinator" replace />}
                />
                <Route
                  path="/program-coordinator/notifications"
                  element={<MemberHome initialTab="Announcements" />}
                />
                <Route
                  path="/program-coordinator/profile"
                  element={<RoleProfile />}
                />
                <Route
                  path="/program-coordinator/settings"
                  element={<RoleSettings />}
                />
              </Route>
              <Route
                path="/project-coordinator"
                element={<Navigate to="/program-coordinator" replace />}
              />
              <Route
                element={
                  <ProtectedRoute roles={["secretary", "vice-secretary"]} />
                }
              >
                <Route path="/secretary" element={<MemberHome />} />
                <Route
                  path="/secretary/notifications"
                  element={<MemberHome initialTab="Announcements" />}
                />
                <Route
                  path="/secretary/minutes"
                  element={<SecretaryMinutes />}
                />
                <Route
                  path="/secretary/notices"
                  element={<SecretaryNotices />}
                />
                <Route
                  path="/secretary/records"
                  element={<SecretaryRecords />}
                />
                <Route path="/secretary/profile" element={<RoleProfile />} />
                <Route
                  path="/secretary/department"
                  element={<SecretaryDepartment />}
                />
                <Route path="/secretary/cell" element={<CellWorkspace />} />
                <Route path="/secretary/settings" element={<RoleSettings />} />
              </Route>
              {expandedRoleBases.map((role) => (
                <Route
                  key={role}
                  element={<ProtectedRoute roles={[role]} />}
                >
                  <Route path={`/${role}`} element={<MemberHome />} />
                  <Route
                    path={`/${role}/home`}
                    element={<Navigate to={`/${role}`} replace />}
                  />
                  <Route
                    path={`/${role}/notifications`}
                    element={<MemberHome initialTab="Announcements" />}
                  />
                  <Route
                    path={`/${role}/profile`}
                    element={<RoleProfile />}
                  />
                  <Route
                    path={`/${role}/settings`}
                    element={<RoleSettings />}
                  />
                </Route>
              ))}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
);
