import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Login from './pages/Login.jsx'
import Register from "./pages/Register.jsx"
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider } from './components/ThemeProvider.jsx'
import RoleRecordsProvider from './context/RoleRecordsProvider.jsx'
import AuthProvider from './context/AuthProvider.jsx'
import RequireRole from './components/RequireRole.jsx'
import SignedInRedirect from './components/SignedInRedirect.jsx'

import MemberHome from './pages/member/Home.jsx'
import MemberServices from './pages/member/Services.jsx'
import MemberCell from './pages/member/Cell.jsx'
import MemberProfile from './pages/member/Profile.jsx'
import MemberDashboard from './pages/member/Dashboard.jsx'
import CellAdminHome from './pages/cell-admin/Home.jsx'
import CellAdminServices from './pages/cell-admin/Services.jsx'
import CellAdminCell from './pages/cell-admin/Cell.jsx'
import CellAdminProfile from './pages/cell-admin/Profile.jsx'
import CellAdminDashboard from './pages/cell-admin/Dashboard.jsx'
import ChurchAdminHome from './pages/church-admin/Home.jsx'
import ChurchAdminServices from './pages/church-admin/Services.jsx'
import ChurchAdminCell from './pages/church-admin/Cell.jsx'
import ChurchAdminProfile from './pages/church-admin/Profile.jsx'
import ChurchAdminDashboard from './pages/church-admin/Dashboard.jsx'
import DepartmentDirectorHome from './pages/department-director/Home.jsx'
import DepartmentDirectorServices from './pages/department-director/Services.jsx'
import DepartmentDirectorCell from './pages/department-director/Cell.jsx'
import DepartmentDirectorProfile from './pages/department-director/Profile.jsx'
import DepartmentDirectorDashboard from './pages/department-director/Dashboard.jsx'
import SuperadminHome from './pages/superadmin/Home.jsx'
import SuperadminServices from './pages/superadmin/Services.jsx'
import SuperadminCell from './pages/superadmin/Cell.jsx'
import SuperadminProfile from './pages/superadmin/Profile.jsx'
import SuperadminDashboard from './pages/superadmin/Dashboard.jsx'
import ProgramCoordinatorHome from './pages/program-coordinator/Home.jsx'
import ProgramCoordinatorServices from './pages/program-coordinator/Services.jsx'
import ProgramCoordinatorCell from './pages/program-coordinator/Cell.jsx'
import ProgramCoordinatorProfile from './pages/program-coordinator/Profile.jsx'
import ProgramCoordinatorDashboard from './pages/program-coordinator/Dashboard.jsx'
import SecretaryHome from './pages/secretary/Home.jsx'
import SecretaryServices from './pages/secretary/Services.jsx'
import SecretaryCell from './pages/secretary/Cell.jsx'
import SecretaryProfile from './pages/secretary/Profile.jsx'
import SecretaryDashboard from './pages/secretary/Dashboard.jsx'
import Announcements from './pages/secretary/Announcements.jsx'
import Birthdays from './pages/secretary/Birthdays.jsx'
import UpcomingServices from './pages/secretary/UpcomingServices.jsx'

const roleRoutes = [
  ["member", MemberHome, MemberServices, MemberCell, MemberProfile, MemberDashboard],
  ["cell-admin", CellAdminHome, CellAdminServices, CellAdminCell, CellAdminProfile, CellAdminDashboard],
  ["church-admin", ChurchAdminHome, ChurchAdminServices, ChurchAdminCell, ChurchAdminProfile, ChurchAdminDashboard],
  ["department-director", DepartmentDirectorHome, DepartmentDirectorServices, DepartmentDirectorCell, DepartmentDirectorProfile, DepartmentDirectorDashboard],
  ["superadmin", SuperadminHome, SuperadminServices, SuperadminCell, SuperadminProfile, SuperadminDashboard],
  ["program-coordinator", ProgramCoordinatorHome, ProgramCoordinatorServices, ProgramCoordinatorCell, ProgramCoordinatorProfile, ProgramCoordinatorDashboard],
  ["secretary", SecretaryHome, SecretaryServices, SecretaryCell, SecretaryProfile, SecretaryDashboard],
];

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <RoleRecordsProvider>
            <Routes>
              <Route path="/" element={<SignedInRedirect />} />
              {roleRoutes.map(([role, HomePage, ServicesPage, CellPage, ProfilePage, DashboardPage]) => (
                <Route key={role}>
                  <Route path={`/${role}`} element={<RequireRole role={role}><Navigate to={`/${role}/home`} replace /></RequireRole>} />
                  <Route path={`/${role}/home`} element={<RequireRole role={role}><HomePage /></RequireRole>} />
                  <Route path={`/${role}/services`} element={<RequireRole role={role}><ServicesPage /></RequireRole>} />
                  <Route path={`/${role}/cell`} element={<RequireRole role={role}><CellPage /></RequireRole>} />
                  <Route path={`/${role}/profile`} element={<RequireRole role={role}><ProfilePage /></RequireRole>} />
                  <Route path={`/${role}/dashboard`} element={<RequireRole role={role}><DashboardPage /></RequireRole>} />
                </Route>
              ))}
              <Route path="/secretary/announcements" element={<RequireRole role="secretary"><Announcements /></RequireRole>} />
              <Route path="/secretary/birthdays" element={<RequireRole role="secretary"><Birthdays /></RequireRole>} />
              <Route path="/secretary/upcoming-services" element={<RequireRole role="secretary"><UpcomingServices /></RequireRole>} />
              <Route path="/services" element={<SignedInRedirect page="services" />} />
              <Route path="/my-cell" element={<SignedInRedirect page="cell" />} />
              <Route path="/profile" element={<SignedInRedirect page="profile" />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="*" element={<SignedInRedirect />} />
            </Routes>
          </RoleRecordsProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
)
