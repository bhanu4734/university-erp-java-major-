import { useEffect, useState } from 'react'
import { Box, Grid, Card, Typography, Chip } from '@mui/material'
import { Clock, FileText, BookOpen, Users } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { timetableAPI, assignmentsAPI, coursesAPI, studentsAPI } from '../../services/api'
import { formatDate } from '../../utils/helpers'
import { useAuth } from '../../context/AuthContext'

export default function FacultyDashboard() {
  const { user } = useAuth()
  const [todayClasses, setTodayClasses] = useState([])
  const [assignments, setAssignments]   = useState([])
  const [assignmentTotal, setAssignmentTotal] = useState(0)
  const [courseCount, setCourseCount]   = useState(0)
  const [studentCount, setStudentCount] = useState(0)
  const [loading, setLoading]           = useState(true)

  useEffect(() => {
    Promise.all([
      timetableAPI.getMyToday().catch(() => ({ data: { data: [] } })),
      assignmentsAPI.getMy({ size: 5 }).catch(() => ({ data: { data: { content: [], totalElements: 0 } } })),
      coursesAPI.getMy().catch(() => ({ data: { data: [] } })),
    ]).then(async ([tt, asgn, crs]) => {
      setTodayClasses(tt.data.data || [])
      setAssignments(asgn.data.data.content || [])
      setAssignmentTotal(asgn.data.data.totalElements || 0)
      const courses = crs.data.data || []
      setCourseCount(courses.length)
      // Distinct students across the courses this faculty member teaches
      const lists = await Promise.all(courses.map(c =>
        studentsAPI.getByCourse(c.id).then(r => r.data.data || []).catch(() => [])))
      setStudentCount(new Set(lists.flat().map(s => s.id)).size)
    }).finally(() => setLoading(false))
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'

  return (
    <Box className="page-fade-in">
      <PageHeader title={`${greeting}, ${user?.firstName}!`}
        subtitle="Here's your teaching overview for today" />

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {[
          { title: "Today's Classes", value: todayClasses.length, icon: Clock,    color: '#2563EB', bgColor: '#DBEAFE' },
          { title: 'Assignments', value: assignmentTotal, icon: FileText, color: '#4F46E5', bgColor: '#EDE9FE' },
          { title: 'Courses Teaching', value: courseCount, icon: BookOpen, color: '#14B8A6', bgColor: '#CCFBF1' },
          { title: 'Students', value: studentCount, icon: Users, color: '#10B981', bgColor: '#D1FAE5' },
        ].map((s, i) => (
          <Grid item xs={12} sm={6} md={3} key={s.title}>
            <StatCard {...s} loading={loading} delay={i * 0.05} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Today&rsquo;s Schedule</Typography>
            {todayClasses.length === 0
              ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 4, fontSize: '0.9rem' }}>No classes scheduled today</Typography>
              : todayClasses.map(c => (
                <Box key={c.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  p: 1.5, mb: 1, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.courseName}</Typography>
                    <Typography sx={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      {c.courseCode} • Room {c.classroom || 'TBA'} • Sem {c.semester}{c.section ? ` ${c.section}` : ''}
                    </Typography>
                  </Box>
                  <Chip label={`${c.startTime?.substring(0,5)} – ${c.endTime?.substring(0,5)}`}
                    size="small" sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 600, fontSize: '0.75rem' }} />
                </Box>
              ))}
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Recent Assignments</Typography>
            {assignments.length === 0
              ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 4, fontSize: '0.9rem' }}>No assignments yet</Typography>
              : assignments.map(a => (
                <Box key={a.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  p: 1.5, mb: 1, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.9rem',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.title}</Typography>
                    <Typography sx={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      {a.courseName} • Due: {formatDate(a.dueDate)}
                    </Typography>
                  </Box>
                  <Chip label={`${a.submissionCount ?? 0} submitted`} size="small"
                    sx={{ bgcolor: '#D1FAE5', color: '#059669', fontWeight: 600, fontSize: '0.72rem', ml: 1 }} />
                </Box>
              ))}
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
