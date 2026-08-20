import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider, CssBaseline } from '@mui/material'
import { Toaster } from 'react-hot-toast'
import theme from './theme/theme'
import { AuthProvider, useAuth } from './context/AuthContext'

// Auth Pages
import LoginPage      from './pages/auth/LoginPage'
import RegisterPage   from './pages/auth/RegisterPage'

// Admin Pages
import AdminDashboard   from './pages/admin/AdminDashboard'
import StudentsPage     from './pages/admin/StudentsPage'
import FacultyPage      from './pages/admin/FacultyPage'
import DepartmentsPage  from './pages/admin/DepartmentsPage'
import CoursesPage      from './pages/admin/CoursesPage'
import TimetablePage    from './pages/admin/TimetablePage'
import FeeManagementPage from './pages/admin/FeeManagementPage'
import LibraryPage      from './pages/admin/LibraryPage'
import NotificationsPage from './pages/admin/NotificationsPage'

// Faculty Pages
import FacultyDashboard   from './pages/faculty/FacultyDashboard'
import AttendancePage     from './pages/faculty/AttendancePage'
import MarksEntryPage     from './pages/faculty/MarksEntryPage'
import AssignmentsPage    from './pages/faculty/AssignmentsPage'
import FacultyTimetable   from './pages/faculty/FacultyTimetable'
import FacultyNotifications from './pages/faculty/FacultyNotifications'

// Student Pages
import StudentDashboard  from './pages/student/StudentDashboard'
import StudentCourses    from './pages/student/StudentCourses'
import StudentAttendance from './pages/student/StudentAttendance'
import StudentTimetable  from './pages/student/StudentTimetable'
import StudentMarks      from './pages/student/StudentMarks'
import StudentAssignments from './pages/student/StudentAssignments'
import StudentFees       from './pages/student/StudentFees'
import StudentLibrary    from './pages/student/StudentLibrary'
import StudentNotifications from './pages/student/StudentNotifications'

// Shared
import ProfilePage from './pages/shared/ProfilePage'
import Layout      from './components/layout/Layout'
import NotFoundPage from './pages/shared/NotFoundPage'

// ── Guards ───────────────────────────────────────────────────────────────────

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to="/" replace />
  return children
}

const RoleRedirect = () => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'ADMIN')   return <Navigate to="/admin/dashboard" replace />
  if (user.role === 'FACULTY') return <Navigate to="/faculty/dashboard" replace />
  if (user.role === 'STUDENT') return <Navigate to="/student/dashboard" replace />
  return <Navigate to="/login" replace />
}

// ── App ──────────────────────────────────────────────────────────────────────

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" toastOptions={{ duration: 3500,
            style: { borderRadius: 12, fontFamily: 'Inter', fontSize: 14 } }} />
          <Routes>
            {/* Public */}
            <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

            {/* Root redirect */}
            <Route path="/" element={<ProtectedRoute><RoleRedirect /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><Layout /></ProtectedRoute>}>
              <Route path="dashboard"    element={<AdminDashboard />} />
              <Route path="students"     element={<StudentsPage />} />
              <Route path="faculty"      element={<FacultyPage />} />
              <Route path="departments"  element={<DepartmentsPage />} />
              <Route path="courses"      element={<CoursesPage />} />
              <Route path="timetable"    element={<TimetablePage />} />
              <Route path="fees"         element={<FeeManagementPage />} />
              <Route path="library"      element={<LibraryPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile"      element={<ProfilePage />} />
            </Route>

            {/* Faculty */}
            <Route path="/faculty" element={<ProtectedRoute roles={['FACULTY']}><Layout /></ProtectedRoute>}>
              <Route path="dashboard"   element={<FacultyDashboard />} />
              <Route path="attendance"  element={<AttendancePage />} />
              <Route path="marks"       element={<MarksEntryPage />} />
              <Route path="assignments" element={<AssignmentsPage />} />
              <Route path="timetable"   element={<FacultyTimetable />} />
              <Route path="notifications" element={<FacultyNotifications />} />
              <Route path="profile"     element={<ProfilePage />} />
            </Route>

            {/* Student */}
            <Route path="/student" element={<ProtectedRoute roles={['STUDENT']}><Layout /></ProtectedRoute>}>
              <Route path="dashboard"     element={<StudentDashboard />} />
              <Route path="courses"       element={<StudentCourses />} />
              <Route path="attendance"    element={<StudentAttendance />} />
              <Route path="timetable"     element={<StudentTimetable />} />
              <Route path="marks"         element={<StudentMarks />} />
              <Route path="assignments"   element={<StudentAssignments />} />
              <Route path="fees"          element={<StudentFees />} />
              <Route path="library"       element={<StudentLibrary />} />
              <Route path="notifications" element={<StudentNotifications />} />
              <Route path="profile"       element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
