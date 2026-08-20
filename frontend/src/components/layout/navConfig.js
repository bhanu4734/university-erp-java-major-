import {
  LayoutDashboard, Users, UserCog, Building2, BookOpen,
  CalendarDays, DollarSign, Library, Bell, ClipboardCheck,
  BarChart3, FileText, BookMarked, GraduationCap, Layers
} from 'lucide-react'

const adminNav = [
  { path: '/admin/dashboard',     label: 'Dashboard',     icon: LayoutDashboard },
  { path: '/admin/students',      label: 'Students',      icon: GraduationCap },
  { path: '/admin/faculty',       label: 'Faculty',       icon: UserCog },
  { path: '/admin/departments',   label: 'Departments',   icon: Building2 },
  { path: '/admin/courses',       label: 'Courses',       icon: BookOpen },
  { path: '/admin/timetable',     label: 'Timetable',     icon: CalendarDays },
  { path: '/admin/fees',          label: 'Fee Management',icon: DollarSign },
  { path: '/admin/library',       label: 'Library',       icon: Library },
  { path: '/admin/notifications', label: 'Notifications', icon: Bell },
]

const facultyNav = [
  { path: '/faculty/dashboard',   label: 'Dashboard',    icon: LayoutDashboard },
  { path: '/faculty/attendance',  label: 'Attendance',   icon: ClipboardCheck },
  { path: '/faculty/marks',       label: 'Marks Entry',  icon: BarChart3 },
  { path: '/faculty/assignments', label: 'Assignments',  icon: FileText },
  { path: '/faculty/timetable',   label: 'Timetable',    icon: CalendarDays },
  { path: '/faculty/notifications', label: 'Notifications', icon: Bell },
]

const studentNav = [
  { path: '/student/dashboard',     label: 'Dashboard',     icon: LayoutDashboard },
  { path: '/student/courses',       label: 'Register for Course', icon: BookOpen },
  { path: '/student/attendance',    label: 'Attendance',    icon: ClipboardCheck },
  { path: '/student/timetable',     label: 'Timetable',     icon: CalendarDays },
  { path: '/student/marks',         label: 'Marks',         icon: BarChart3 },
  { path: '/student/assignments',   label: 'Assignments',   icon: FileText },
  { path: '/student/fees',          label: 'Fee Details',   icon: DollarSign },
  { path: '/student/library',       label: 'Library',       icon: Library },
  { path: '/student/notifications', label: 'Notifications', icon: Bell },
]

export const getNavItems = (role) => {
  if (role === 'ADMIN')   return adminNav
  if (role === 'FACULTY') return facultyNav
  if (role === 'STUDENT') return studentNav
  return []
}
