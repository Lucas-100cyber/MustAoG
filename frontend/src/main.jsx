import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider } from './components/ThemeProvider.jsx'
import MemberProfile from './pages/member/Profile.jsx'
import MemberHome from './pages/member/Home.jsx'
import MemberDashboard from "./pages/member/Dashboard.jsx"
import MemberSettings from "./pages/member/Settings.jsx"
import Landing from "./pages/Landing.jsx"
import Login from "./pages/Login.jsx"
import Register from "./pages/Register.jsx"
import SecretaryMinutes from "./pages/secretary/Minutes.jsx"
import SecretaryNotices from "./pages/secretary/Notices.jsx"
import SecretaryRecords from "./pages/secretary/Records.jsx"
import SecretaryDepartment from "./pages/secretary/Department.jsx"
import SecretaryCell from "./pages/secretary/Cell.jsx"
import { RoleProfile, RoleSettings } from "./pages/RoleAccountPages.jsx"
import { AuthProvider } from "./context/AuthProvider.jsx"
import ProtectedRoute from "./components/ProtectedRoute.jsx"
import ErrorBoundary from "./components/ErrorBoundary.jsx"
import { BirthdayPushActionHandler } from "./components/BirthdayPushSetup.jsx"

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
      <AuthProvider>
      <BrowserRouter>
        <BirthdayPushActionHandler />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute roles={["member"]} />}>
            <Route path="/member" element={<Navigate to="/member/home" replace />} />
            <Route path="/member/home" element={<MemberHome />} />
            <Route path="/member/notifications" element={<MemberHome initialTab="Announcements" />} />
            <Route path="/member/dashboard" element={<MemberDashboard />} />
            <Route path="/member/profile" element={<MemberProfile />} />
            <Route path="/member/dashboard/profile" element={<Navigate to="/member/profile" replace />} />
            <Route path="/member/settings" element={<MemberSettings />} />
          </Route>
          <Route element={<ProtectedRoute roles={["cell-admin"]} />}>
            <Route path="/cell-admin" element={<MemberHome />} />
            <Route path="/cell-admin/home" element={<Navigate to="/cell-admin" replace />} />
            <Route path="/cell-admin/notifications" element={<MemberHome initialTab="Announcements" />} />
            <Route path="/cell-admin/profile" element={<RoleProfile />} />
            <Route path="/cell-admin/settings" element={<RoleSettings />} />
          </Route>
          <Route element={<ProtectedRoute roles={["church-admin"]} />}>
            <Route path="/church-admin" element={<MemberHome />} />
            <Route path="/church-admin/home" element={<Navigate to="/church-admin" replace />} />
            <Route path="/church-admin/notifications" element={<MemberHome initialTab="Announcements" />} />
            <Route path="/church-admin/profile" element={<RoleProfile />} />
            <Route path="/church-admin/settings" element={<RoleSettings />} />
          </Route>
          <Route element={<ProtectedRoute roles={["department-director"]} />}>
            <Route path="/department-director" element={<MemberHome />} />
            <Route path="/department-director/home" element={<Navigate to="/department-director" replace />} />
            <Route path="/department-director/notifications" element={<MemberHome initialTab="Announcements" />} />
            <Route path="/department-director/profile" element={<RoleProfile />} />
            <Route path="/department-director/settings" element={<RoleSettings />} />
          </Route>
          <Route path="/project-director" element={<Navigate to="/department-director" replace />} />
          <Route element={<ProtectedRoute roles={["superadmin"]} />}>
            <Route path="/superadmin" element={<MemberHome />} />
            <Route path="/superadmin/home" element={<Navigate to="/superadmin" replace />} />
            <Route path="/superadmin/notifications" element={<MemberHome initialTab="Announcements" />} />
            <Route path="/superadmin/profile" element={<RoleProfile />} />
            <Route path="/superadmin/settings" element={<RoleSettings />} />
          </Route>
          <Route element={<ProtectedRoute roles={["program-coordinator"]} />}>
            <Route path="/program-coordinator" element={<MemberHome />} />
            <Route path="/program-coordinator/home" element={<Navigate to="/program-coordinator" replace />} />
            <Route path="/program-coordinator/notifications" element={<MemberHome initialTab="Announcements" />} />
            <Route path="/program-coordinator/profile" element={<RoleProfile />} />
            <Route path="/program-coordinator/settings" element={<RoleSettings />} />
          </Route>
          <Route path="/project-coordinator" element={<Navigate to="/program-coordinator" replace />} />
          <Route element={<ProtectedRoute roles={["secretary"]} />}>
            <Route path="/secretary" element={<MemberHome />} />
            <Route path="/secretary/notifications" element={<MemberHome initialTab="Announcements" />} />
            <Route path="/secretary/minutes" element={<SecretaryMinutes />} />
            <Route path="/secretary/notices" element={<SecretaryNotices />} />
            <Route path="/secretary/records" element={<SecretaryRecords />} />
            <Route path="/secretary/profile" element={<RoleProfile />} />
            <Route path="/secretary/department" element={<SecretaryDepartment />} />
            <Route path="/secretary/cell" element={<SecretaryCell />} />
            <Route path="/secretary/settings" element={<RoleSettings />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>
)
