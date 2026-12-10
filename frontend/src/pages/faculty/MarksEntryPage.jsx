import { useEffect, useState } from 'react'
import { Box, Card, Typography, Button, Select, MenuItem,
  FormControl, InputLabel, TextField, Grid, Chip, CircularProgress, Alert } from '@mui/material'
import { Save } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import { marksAPI, coursesAPI, studentsAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'

const INTERNAL_MAX = 50
const EXTERNAL_MAX = 100
const TOTAL_MAX = INTERNAL_MAX + EXTERNAL_MAX
const isBlank = (v) => v === '' || v === null || v === undefined

export default function MarksEntryPage() {
  const [courses, setCourses]   = useState([])
  const [courseId, setCourseId] = useState('')
  const [semester, setSemester] = useState('')
  const [students, setStudents] = useState([])
  const [marks, setMarks]       = useState({})
  const [loading, setLoading]   = useState(false)
  const [saving, setSaving]     = useState(false)

  // Only the courses this faculty member teaches
  useEffect(() => {
    coursesAPI.getMy()
      .then(r => setCourses(r.data.data || []))
      .catch(e => toast.error(errorMessage(e, 'Could not load your courses')))
  }, [])

  // Students registered for the course, with any marks already saved
  const loadCourse = (id) => {
    const course = courses.find(c => c.id === id)
    if (!course) return
    setSemester(course.semester)
    setLoading(true)
    Promise.all([studentsAPI.getByCourse(id), marksAPI.getByCourse(id, { size: 500 })])
      .then(([sRes, mRes]) => {
        const studs = sRes.data.data || []
        const existingMarks = mRes.data?.data?.content || []
        const init = {}
        studs.forEach(s => {
          const existing = existingMarks.find(m => m.studentId === s.id)
          init[s.id] = {
            internalMarks: existing?.internalMarks ?? '',
            externalMarks: existing?.externalMarks ?? '',
            saved: !!existing,
          }
        })
        setStudents(studs)
        setMarks(init)
      })
      .catch(e => toast.error(errorMessage(e, 'Could not load students')))
      .finally(() => setLoading(false))
  }

  useEffect(() => { if (courseId) loadCourse(courseId) }, [courseId]) // eslint-disable-line react-hooks/exhaustive-deps

  const setMark = (studentId, field, value) => {
    setMarks(prev => ({ ...prev, [studentId]: { ...prev[studentId], [field]: value } }))
  }

  const calcTotal = (internal, external) => {
    const i = parseFloat(internal) || 0
    const e = parseFloat(external) || 0
    return i + e
  }

  // Same scale as the server: percentage of the 150-mark total
  const calcGrade = (total) => {
    const pct = total / TOTAL_MAX * 100
    if (pct >= 90) return 'O'
    if (pct >= 80) return 'A+'
    if (pct >= 70) return 'A'
    if (pct >= 60) return 'B+'
    if (pct >= 50) return 'B'
    if (pct >= 40) return 'C'
    return 'F'
  }

  const outOfRange = (v, max) => !isBlank(v) && (Number(v) < 0 || Number(v) > max)

  const gradeColor = (g) => {
    if (!g) return '#9CA3AF'
    if (g === 'O' || g === 'A+') return '#10B981'
    if (g === 'A' || g === 'B+') return '#2563EB'
    if (g === 'B' || g === 'C') return '#F59E0B'
    return '#EF4444'
  }

  const handleSave = async () => {
    if (!courseId) return toast.error('Please select a course')
    const invalid = students.find(s => {
      const m = marks[s.id] || {}
      return outOfRange(m.internalMarks, INTERNAL_MAX) || outOfRange(m.externalMarks, EXTERNAL_MAX)
    })
    if (invalid) return toast.error(`Marks out of range for ${invalid.rollNumber}`)
    const toSave = students.filter(s => {
      const m = marks[s.id]
      return m && !(isBlank(m.internalMarks) && isBlank(m.externalMarks))
    })
    if (toSave.length === 0) return toast.error('Enter marks for at least one student')

    setSaving(true)
    let saved = 0
    const errors = []
    for (const student of toSave) {
      const m = marks[student.id]
      try {
        await marksAPI.create({
          studentId: student.id,
          courseId: Number(courseId),
          // Blank stays blank (null) instead of being saved as 0
          internalMarks: isBlank(m.internalMarks) ? null : Number(m.internalMarks),
          externalMarks: isBlank(m.externalMarks) ? null : Number(m.externalMarks),
          semester: Number(semester),
        })
        saved++
      } catch (e) {
        errors.push(`${student.rollNumber}: ${errorMessage(e, 'failed')}`)
      }
    }
    if (saved) toast.success(`Saved marks for ${saved} student${saved === 1 ? '' : 's'}`)
    if (errors.length) toast.error(errors.slice(0, 3).join('\n') + (errors.length > 3 ? `\n…and ${errors.length - 3} more` : ''))
    setSaving(false)
    loadCourse(courseId)
  }

  return (
    <Box className="page-fade-in">
      <PageHeader title="Marks Entry"
        subtitle="Enter internal and external examination marks"
        actions={
          <Button variant="contained" startIcon={<Save size={16} />}
            onClick={handleSave} disabled={saving || !courseId}>
            {saving ? 'Saving…' : 'Save All Marks'}
          </Button>
        } />

      <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, mb: 3, boxShadow: 'none' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Select Course</InputLabel>
              <Select value={courseId} onChange={e => setCourseId(e.target.value)} label="Select Course">
                {courses.map(c => (
                  <MenuItem key={c.id} value={c.id}>{c.courseCode} – {c.courseName}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          {courseId && students.length > 0 && (
            <Grid item xs={12} sm={6}>
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                <Chip label={`${students.length} Students`} sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 600 }} />
                <Chip label={`Sem ${semester}`} sx={{ bgcolor: '#CCFBF1', color: '#0D9488', fontWeight: 600 }} />
              </Box>
            </Grid>
          )}
        </Grid>
      </Card>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      ) : !courseId ? (
        <Alert severity="info" sx={{ borderRadius: '12px' }}>Select a course to enter marks.</Alert>
      ) : students.length === 0 ? (
        <Alert severity="warning" sx={{ borderRadius: '12px' }}>No students have registered for this course yet.</Alert>
      ) : (
        <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflow: 'hidden', boxShadow: 'none' }}>
          {/* Header */}
          <Box sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
            gap: 2, px: 2.5, py: 1.5, bgcolor: '#F8FAFC',
            borderBottom: '1px solid #E5E7EB' }}>
            {['Student', `Internal (${INTERNAL_MAX})`, `External (${EXTERNAL_MAX})`, `Total (${TOTAL_MAX})`, 'Grade'].map(h => (
              <Typography key={h} sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#6B7280',
                textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</Typography>
            ))}
          </Box>

          {students.map((student, idx) => {
            const m = marks[student.id] || {}
            const total = calcTotal(m.internalMarks, m.externalMarks)
            const hasMarks = !isBlank(m.internalMarks) || !isBlank(m.externalMarks)
            const grade = hasMarks ? calcGrade(total) : null

            return (
              <Box key={student.id} sx={{
                display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
                gap: 2, px: 2.5, py: 1.5, alignItems: 'center',
                borderBottom: idx < students.length - 1 ? '1px solid #F1F5F9' : 'none',
                '&:hover': { bgcolor: '#FAFAFA' }
              }}>
                <Box>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                    {student.firstName} {student.lastName}
                  </Typography>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{student.rollNumber}</Typography>
                </Box>
                <TextField size="small" type="number" value={m.internalMarks ?? ''}
                  onChange={e => setMark(student.id, 'internalMarks', e.target.value)}
                  error={outOfRange(m.internalMarks, INTERNAL_MAX)}
                  inputProps={{ min: 0, max: INTERNAL_MAX, step: 0.5 }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' }, '& input': { py: '8px', px: '10px', fontSize: '0.875rem' } }}
                />
                <TextField size="small" type="number" value={m.externalMarks ?? ''}
                  onChange={e => setMark(student.id, 'externalMarks', e.target.value)}
                  error={outOfRange(m.externalMarks, EXTERNAL_MAX)}
                  inputProps={{ min: 0, max: EXTERNAL_MAX, step: 0.5 }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' }, '& input': { py: '8px', px: '10px', fontSize: '0.875rem' } }}
                />
                <Typography sx={{ fontWeight: 700, fontSize: '0.9rem',
                  color: grade ? gradeColor(grade) : '#9CA3AF' }}>
                  {hasMarks ? total.toFixed(1) : '—'}
                </Typography>
                <Box>
                  {grade && (
                    <Chip label={grade} size="small"
                      sx={{ bgcolor: gradeColor(grade) + '20', color: gradeColor(grade),
                        fontWeight: 800, fontSize: '0.8rem', minWidth: 36 }} />
                  )}
                </Box>
              </Box>
            )
          })}
        </Card>
      )}
    </Box>
  )
}
