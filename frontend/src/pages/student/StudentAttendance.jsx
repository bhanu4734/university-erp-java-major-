import { useEffect, useState } from 'react'
import { Box, Card, Typography, Grid, CircularProgress, LinearProgress, Chip, Select, MenuItem, FormControl, InputLabel } from '@mui/material'
import { CheckCircle, XCircle, Clock } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { attendanceAPI, studentsAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function StudentAttendance() {
  const [attendance, setAttendance] = useState([])
  const [courses, setCourses]       = useState([])
  const [selectedCourse, setSelectedCourse] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    studentsAPI.getMe()
      .then(r => attendanceAPI.getByStudent(r.data.data.id))
      .then(ar => {
        const data = ar.data.data || []
        setAttendance(data)
        const courseMap = {}
        data.forEach(a => { courseMap[a.courseId] = a.courseName })
        setCourses(Object.entries(courseMap).map(([id, name]) => ({ id: Number(id), name })))
      })
      .catch(e => toast.error(errorMessage(e, 'Could not load your attendance')))
      .finally(() => setLoading(false))
  }, [])

  const filtered = (selectedCourse ? attendance.filter(a => a.courseId === selectedCourse) : attendance)
    .slice().sort((a, b) => String(b.attendanceDate).localeCompare(String(a.attendanceDate)))

  // Per-course summary: late counts as attended, excused classes are left out (same rule as the server)
  const courseSummary = courses.map(c => {
    const ca = attendance.filter(a => a.courseId === c.id && a.status !== 'EXCUSED')
    const present = ca.filter(a => a.status === 'PRESENT' || a.status === 'LATE').length
    const pct = ca.length ? Math.round((present / ca.length) * 1000) / 10 : 0
    return { ...c, total: ca.length, present, pct }
  })

  const statusColor = { PRESENT: '#10B981', ABSENT: '#EF4444', LATE: '#F59E0B', EXCUSED: '#6B7280' }
  const statusBg    = { PRESENT: '#D1FAE5', ABSENT: '#FEE2E2', LATE: '#FEF3C7', EXCUSED: '#F1F5F9' }

  return (
    <Box className="page-fade-in">
      <PageHeader title="My Attendance" subtitle="Track your attendance across all courses" />

      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box> : (
        <>
          {/* Course-wise summary */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {courseSummary.map(c => (
              <Grid item xs={12} sm={6} md={4} key={c.id}>
                <Card sx={{ borderRadius: '16px', border: '1px solid #F1F5F9', p: 2.5,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', mb: 0.5 }}>{c.name}</Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography sx={{ fontSize: '0.8rem', color: '#6B7280' }}>
                      {c.present}/{c.total} classes
                    </Typography>
                    <Typography sx={{ fontSize: '0.9rem', fontWeight: 700,
                      color: c.pct >= 75 ? '#10B981' : c.pct >= 60 ? '#F59E0B' : '#EF4444' }}>
                      {c.pct}%
                    </Typography>
                  </Box>
                  <LinearProgress variant="determinate" value={c.pct}
                    sx={{ borderRadius: 100, height: 6,
                      bgcolor: '#F1F5F9',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: c.pct >= 75 ? '#10B981' : c.pct >= 60 ? '#F59E0B' : '#EF4444'
                      }
                    }} />
                  {c.pct < 75 && (
                    <Typography sx={{ fontSize: '0.72rem', color: '#EF4444', mt: 0.8, fontWeight: 500 }}>
                      ⚠ Below 75% attendance requirement
                    </Typography>
                  )}
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Filter & detail */}
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Box sx={{ p: 2.5, borderBottom: '1px solid #F1F5F9', display: 'flex', gap: 2, alignItems: 'center' }}>
              <Typography sx={{ fontWeight: 700, fontSize: '1rem', flex: 1 }}>Attendance Records</Typography>
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Filter by Course</InputLabel>
                <Select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}
                  label="Filter by Course" sx={{ borderRadius: '10px' }}>
                  <MenuItem value="">All Courses</MenuItem>
                  {courses.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Box>
            {filtered.length === 0
              ? <Box sx={{ textAlign: 'center', py: 6 }}>
                  <Typography sx={{ color: '#9CA3AF' }}>No attendance records found</Typography>
                </Box>
              : filtered.slice(0, 50).map(a => (
                <Box key={a.id} sx={{ display: 'flex', alignItems: 'center', px: 2.5, py: 1.5,
                  borderBottom: '1px solid #F8FAFC', '&:hover': { bgcolor: '#FAFAFA' } }}>
                  <Box sx={{ width: 36, height: 36, borderRadius: '10px', mr: 2,
                    bgcolor: statusBg[a.status], display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {a.status === 'PRESENT' ? <CheckCircle size={16} color={statusColor[a.status]} />
                      : a.status === 'LATE' ? <Clock size={16} color={statusColor[a.status]} />
                      : <XCircle size={16} color={statusColor[a.status]} />}
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{a.courseName}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{a.attendanceDate}</Typography>
                  </Box>
                  <Chip label={a.status} size="small"
                    sx={{ bgcolor: statusBg[a.status], color: statusColor[a.status],
                      fontWeight: 600, fontSize: '0.75rem' }} />
                </Box>
              ))
            }
          </Card>
        </>
      )}
    </Box>
  )
}
