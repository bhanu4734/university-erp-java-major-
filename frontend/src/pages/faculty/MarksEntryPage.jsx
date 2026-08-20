import { useEffect, useState } from 'react'
import { Box, Card, Typography, Button, Select, MenuItem,
  FormControl, InputLabel, TextField, Grid, Chip, CircularProgress, Alert } from '@mui/material'
import { Save, BarChart3 } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import { marksAPI, coursesAPI, studentsAPI } from '../../services/api'

export default function MarksEntryPage() {
  const [courses, setCourses]   = useState([])
  const [courseId, setCourseId] = useState('')
  const [semester, setSemester] = useState('')
  const [students, setStudents] = useState([])
  const [marks, setMarks]       = useState({})
  const [loading, setLoading]   = useState(false)
  const [saving, setSaving]     = useState(false)

  useEffect(() => {
    coursesAPI.getAll({ size: 100 }).then(r => setCourses(r.data.data.content || []))
  }, [])

  useEffect(() => {
    if (!courseId) return
    const course = courses.find(c => c.id == courseId)
    if (!course) return
    setSemester(course.semester)
    setLoading(true)
    studentsAPI.getAll({ semester: course.semester, size: 200 })
      .then(async r => {
        const studs = r.data.data.content || []
        setStudents(studs)
        // Load existing marks
        const existingRes = await marksAPI.getByCourse(courseId, { size: 200 }).catch(() => null)
        const existingMarks = existingRes?.data?.data?.content || []
        const init = {}
        studs.forEach(s => {
          const existing = existingMarks.find(m => m.studentId === s.id)
          init[s.id] = {
            internalMarks: existing?.internalMarks ?? '',
            externalMarks: existing?.externalMarks ?? '',
            marksId: existing?.id || null
          }
        })
        setMarks(init)
      })
      .finally(() => setLoading(false))
  }, [courseId, courses])

  const setMark = (studentId, field, value) => {
    setMarks(prev => ({ ...prev, [studentId]: { ...prev[studentId], [field]: value } }))
  }

  const calcTotal = (internal, external) => {
    const i = parseFloat(internal) || 0
    const e = parseFloat(external) || 0
    return i + e
  }

  const calcGrade = (total) => {
    if (total >= 90) return 'O'
    if (total >= 80) return 'A+'
    if (total >= 70) return 'A'
    if (total >= 60) return 'B+'
    if (total >= 50) return 'B'
    if (total >= 40) return 'C'
    return 'F'
  }

  const gradeColor = (g) => {
    if (!g) return '#9CA3AF'
    if (g === 'O' || g === 'A+') return '#10B981'
    if (g === 'A' || g === 'B+') return '#2563EB'
    if (g === 'B' || g === 'C') return '#F59E0B'
    return '#EF4444'
  }

  const handleSave = async () => {
    if (!courseId) return toast.error('Please select a course')
    setSaving(true)
    let saved = 0, failed = 0
    for (const student of students) {
      const m = marks[student.id]
      if (!m || (m.internalMarks === '' && m.externalMarks === '')) continue
      try {
        await marksAPI.create({
          studentId: student.id,
          courseId: Number(courseId),
          internalMarks: parseFloat(m.internalMarks) || 0,
          externalMarks: parseFloat(m.externalMarks) || 0,
          semester: Number(semester)
        })
        saved++
      } catch { failed++ }
    }
    toast.success(`Saved ${saved} records${failed ? `, ${failed} failed` : ''}`)
    setSaving(false)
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
        <Alert severity="warning" sx={{ borderRadius: '12px' }}>No students found.</Alert>
      ) : (
        <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflow: 'hidden', boxShadow: 'none' }}>
          {/* Header */}
          <Box sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
            gap: 2, px: 2.5, py: 1.5, bgcolor: '#F8FAFC',
            borderBottom: '1px solid #E5E7EB' }}>
            {['Student', 'Internal (50)', 'External (100)', 'Total', 'Grade'].map(h => (
              <Typography key={h} sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#6B7280',
                textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</Typography>
            ))}
          </Box>

          {students.map((student, idx) => {
            const m = marks[student.id] || {}
            const total = calcTotal(m.internalMarks, m.externalMarks)
            const grade = (m.internalMarks || m.externalMarks) ? calcGrade(total) : null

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
                <TextField size="small" type="number" value={m.internalMarks || ''}
                  onChange={e => setMark(student.id, 'internalMarks', e.target.value)}
                  inputProps={{ min: 0, max: 50, step: 0.5 }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' }, '& input': { py: '8px', px: '10px', fontSize: '0.875rem' } }}
                />
                <TextField size="small" type="number" value={m.externalMarks || ''}
                  onChange={e => setMark(student.id, 'externalMarks', e.target.value)}
                  inputProps={{ min: 0, max: 100, step: 0.5 }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' }, '& input': { py: '8px', px: '10px', fontSize: '0.875rem' } }}
                />
                <Typography sx={{ fontWeight: 700, fontSize: '0.9rem',
                  color: grade ? gradeColor(grade) : '#9CA3AF' }}>
                  {(m.internalMarks || m.externalMarks) ? total.toFixed(1) : '—'}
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
