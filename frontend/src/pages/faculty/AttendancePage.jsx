import { useEffect, useState } from 'react'
import { Box, Grid, Card, Typography, Button, Select, MenuItem,
  FormControl, InputLabel, Chip, ToggleButton, ToggleButtonGroup,
  CircularProgress, Alert } from '@mui/material'
import { CheckCircle, XCircle, Clock, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import { attendanceAPI, coursesAPI, studentsAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const STATUS_CONFIG = {
  PRESENT: { label: 'Present', color: '#10B981', bg: '#D1FAE5' },
  ABSENT:  { label: 'Absent',  color: '#EF4444', bg: '#FEE2E2' },
  LATE:    { label: 'Late',    color: '#F59E0B', bg: '#FEF3C7' },
}

export default function AttendancePage() {
  const { user } = useAuth()
  const [courses, setCourses]     = useState([])
  const [courseId, setCourseId]   = useState('')
  const [date, setDate]           = useState(new Date().toISOString().split('T')[0])
  const [students, setStudents]   = useState([])
  const [attendance, setAttendance] = useState({})
  const [loading, setLoading]     = useState(false)
  const [saving, setSaving]       = useState(false)
  const [existing, setExisting]   = useState([])

  useEffect(() => {
    coursesAPI.getMy()
      .then(r => setCourses(r.data.data || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!courseId) return
    setLoading(true)
    studentsAPI.getByCourse(courseId)
      .then(r => {
        const studs = r.data?.data || []
        setStudents(studs)
        const init = {}
        studs.forEach(s => { init[s.id] = 'PRESENT' })
        setAttendance(init)
      })
      .catch(() => toast.error('Failed to load students'))
      .finally(() => setLoading(false))
  }, [courseId])

  useEffect(() => {
    if (!courseId || !date) return
    attendanceAPI.getByCourse(null, courseId)
      .then(r => setExisting(r.data.data || []))
      .catch(() => {})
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
    setSaving(true)
    try {
      const records = students.map(s => ({
        studentId: s.id,
        status: attendance[s.id] || 'ABSENT',
        remarks: ''
      }))
      await attendanceAPI.mark({ courseId: Number(courseId), attendanceDate: date, records })
      toast.success(`Attendance saved for ${students.length} students`)
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save attendance')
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
            onClick={handleSave} disabled={saving || !courseId || students.length === 0}>
            {saving ? 'Saving…' : 'Save Attendance'}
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
            <Box component="input" type="date" value={date}
              onChange={e => setDate(e.target.value)}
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
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5 }}>
          <Chip icon={<CheckCircle size={14} />} label={`Present: ${presentCount}`}
            sx={{ bgcolor: '#D1FAE5', color: '#059669', fontWeight: 600 }} />
          <Chip icon={<XCircle size={14} />} label={`Absent: ${absentCount}`}
            sx={{ bgcolor: '#FEE2E2', color: '#DC2626', fontWeight: 600 }} />
          <Chip label={`Total: ${students.length}`}
            sx={{ bgcolor: '#F1F5F9', color: '#374151', fontWeight: 600 }} />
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
          No students found for this course's semester.
        </Alert>
      ) : (
        <Grid container spacing={1.5}>
          {students.map((student, idx) => {
            const status = attendance[student.id] || 'PRESENT'
            const cfg = STATUS_CONFIG[status]
            return (
              <Grid item xs={12} sm={6} md={4} key={student.id}>
                <Card sx={{ borderRadius: '16px', border: `1.5px solid ${cfg.bg}`,
                  bgcolor: status === 'PRESENT' ? '#FAFFFE' : status === 'ABSENT' ? '#FFFAFA' : '#FFFDF5',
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
                        <ToggleButton key={key} value={key}
                          sx={{ px: 1.2, py: 0.5, fontSize: '0.7rem', fontWeight: 600,
                            borderRadius: '8px !important', border: 'none !important',
                            '&.Mui-selected': { bgcolor: conf.bg, color: conf.color },
                            '&:not(.Mui-selected)': { color: '#9CA3AF' } }}>
                          {key === 'PRESENT' ? 'P' : key === 'ABSENT' ? 'A' : 'L'}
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
