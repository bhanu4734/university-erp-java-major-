import { useEffect, useState } from 'react'
import { Box, Grid, Card, Typography, Button, Select, MenuItem,
  FormControl, InputLabel, Chip, ToggleButton, ToggleButtonGroup,
  CircularProgress, Alert } from '@mui/material'
import { CheckCircle, XCircle, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import { attendanceAPI, coursesAPI, studentsAPI } from '../../services/api'
import { errorMessage, todayLocal } from '../../utils/helpers'

const STATUS_CONFIG = {
  PRESENT: { label: 'Present', color: '#10B981', bg: '#D1FAE5' },
  ABSENT:  { label: 'Absent',  color: '#EF4444', bg: '#FEE2E2' },
  LATE:    { label: 'Late',    color: '#F59E0B', bg: '#FEF3C7' },
  EXCUSED: { label: 'Excused', color: '#6366F1', bg: '#E0E7FF' },
}
const SHORT = { PRESENT: 'P', ABSENT: 'A', LATE: 'L', EXCUSED: 'E' }

export default function AttendancePage() {
  const [courses, setCourses]     = useState([])
  const [courseId, setCourseId]   = useState('')
  // Local date: toISOString() is UTC and gives yesterday's date in the early morning in India
  const [date, setDate]           = useState(todayLocal())
  const [students, setStudents]   = useState([])
  const [attendance, setAttendance] = useState({})
  const [loading, setLoading]     = useState(false)
  const [saving, setSaving]       = useState(false)
  const [alreadyMarked, setAlreadyMarked] = useState(false)

  useEffect(() => {
    coursesAPI.getMy()
      .then(r => setCourses(r.data.data || []))
      .catch(e => toast.error(errorMessage(e, 'Could not load your courses')))
  }, [])

  // Load the class list and any attendance already saved for this date
  useEffect(() => {
    if (!courseId || !date) return
    let cancelled = false
    setLoading(true)
    Promise.all([
      studentsAPI.getByCourse(courseId),
      attendanceAPI.getByCourseAndDate(courseId, date),
    ])
      .then(([sRes, aRes]) => {
        if (cancelled) return
        const studs = sRes.data?.data || []
        const saved = aRes.data?.data || []
        const savedMap = Object.fromEntries(saved.map(a => [a.studentId, a.status]))
        const init = {}
        studs.forEach(s => { init[s.id] = savedMap[s.id] || 'PRESENT' })
        setStudents(studs)
        setAttendance(init)
        setAlreadyMarked(saved.length > 0)
      })
      .catch(e => { if (!cancelled) toast.error(errorMessage(e, 'Failed to load students')) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [courseId, date])

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }))
  }

  const markAll = (status) => {
    const updated = {}
    students.forEach(s => { updated[s.id] = status })
    setAttendance(updated)
  }

  const handleSave = async () => {
    if (!courseId) return toast.error('Please select a course')
    if (date > todayLocal()) return toast.error('Attendance cannot be marked for a future date')
    setSaving(true)
    try {
      const records = students.map(s => ({
        studentId: s.id,
        status: attendance[s.id] || 'PRESENT',
      }))
      await attendanceAPI.mark({ courseId: Number(courseId), attendanceDate: date, records })
      toast.success(`${alreadyMarked ? 'Attendance updated' : 'Attendance saved'} for ${students.length} students`)
      setAlreadyMarked(true)
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to save attendance'))
    } finally {
      setSaving(false)
    }
  }

  const presentCount = Object.values(attendance).filter(s => s === 'PRESENT').length
  const absentCount  = Object.values(attendance).filter(s => s === 'ABSENT').length

  return (
    <Box className="page-fade-in">
      <PageHeader title="Mark Attendance"
        subtitle="Record student attendance for your classes"
        actions={
          <Button variant="contained" startIcon={<Save size={16} />}
            onClick={handleSave} disabled={saving || loading || !courseId || students.length === 0}>
            {saving ? 'Saving…' : alreadyMarked ? 'Update Attendance' : 'Save Attendance'}
          </Button>
        } />

      {/* Filters */}
      <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, mb: 3,
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={5}>
            <FormControl fullWidth>
              <InputLabel>Select Course</InputLabel>
              <Select value={courseId} onChange={e => setCourseId(e.target.value)} label="Select Course">
                {courses.map(c => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.courseCode} – {c.courseName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={3}>
            <Box component="input" type="date" value={date} max={todayLocal()}
              onChange={e => e.target.value && setDate(e.target.value)}
              style={{ width: '100%', padding: '14px 12px', borderRadius: 10,
                border: '1px solid #E5E7EB', fontFamily: 'Inter', fontSize: 14,
                outline: 'none', color: '#111827', background: '#FAFAFA' }} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button size="small" variant="outlined" onClick={() => markAll('PRESENT')}
                sx={{ borderRadius: '8px', borderColor: '#10B981', color: '#10B981',
                  '&:hover': { bgcolor: '#D1FAE5', borderColor: '#10B981' }, fontSize: '0.8rem' }}>
                All Present
              </Button>
              <Button size="small" variant="outlined" onClick={() => markAll('ABSENT')}
                sx={{ borderRadius: '8px', borderColor: '#EF4444', color: '#EF4444',
                  '&:hover': { bgcolor: '#FEE2E2', borderColor: '#EF4444' }, fontSize: '0.8rem' }}>
                All Absent
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Card>

      {/* Summary chips */}
      {students.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5, flexWrap: 'wrap' }}>
          <Chip icon={<CheckCircle size={14} />} label={`Present: ${presentCount}`}
            sx={{ bgcolor: '#D1FAE5', color: '#059669', fontWeight: 600 }} />
          <Chip icon={<XCircle size={14} />} label={`Absent: ${absentCount}`}
            sx={{ bgcolor: '#FEE2E2', color: '#DC2626', fontWeight: 600 }} />
          <Chip label={`Total: ${students.length}`}
            sx={{ bgcolor: '#F1F5F9', color: '#374151', fontWeight: 600 }} />
          {alreadyMarked && <Chip label="Already marked for this date: editing" size="small"
            sx={{ bgcolor: '#E0E7FF', color: '#4338CA', fontWeight: 600, alignSelf: 'center' }} />}
        </Box>
      )}

      {/* Student list */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : !courseId ? (
        <Alert severity="info" sx={{ borderRadius: '12px' }}>
          Select a course to start marking attendance.
        </Alert>
      ) : students.length === 0 ? (
        <Alert severity="warning" sx={{ borderRadius: '12px' }}>
          No students have registered for this course yet.
        </Alert>
      ) : (
        <Grid container spacing={1.5}>
          {students.map((student, idx) => {
            const status = attendance[student.id] || 'PRESENT'
            const cfg = STATUS_CONFIG[status]
            return (
              <Grid item xs={12} sm={6} md={4} key={student.id}>
                <Card sx={{ borderRadius: '16px', border: `1.5px solid ${cfg.bg}`,
                  bgcolor: status === 'PRESENT' ? '#FAFFFE' : status === 'ABSENT' ? '#FFFAFA' : status === 'LATE' ? '#FFFDF5' : '#FAFAFF',
                  boxShadow: 'none', transition: 'all 0.15s ease' }}>
                  <Box sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 36, height: 36, borderRadius: '10px',
                      bgcolor: cfg.bg, color: cfg.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
                      {idx + 1}
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600, fontSize: '0.875rem',
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {student.firstName} {student.lastName}
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
                        {student.rollNumber}
                      </Typography>
                    </Box>
                    <ToggleButtonGroup value={status} exclusive size="small"
                      onChange={(_, val) => val && handleStatusChange(student.id, val)}>
                      {Object.entries(STATUS_CONFIG).map(([key, conf]) => (
                        <ToggleButton key={key} value={key} title={conf.label}
                          sx={{ px: 1.2, py: 0.5, fontSize: '0.7rem', fontWeight: 600,
                            borderRadius: '8px !important', border: 'none !important',
                            '&.Mui-selected': { bgcolor: conf.bg, color: conf.color },
                            '&:not(.Mui-selected)': { color: '#9CA3AF' } }}>
                          {SHORT[key]}
                        </ToggleButton>
                      ))}
                    </ToggleButtonGroup>
                  </Box>
                </Card>
              </Grid>
            )
          })}
        </Grid>
      )}
    </Box>
  )
}
