import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid, Select, MenuItem, FormControl, InputLabel } from '@mui/material'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { marksAPI, studentsAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'
import { BarChart3, Award, TrendingUp } from 'lucide-react'
import toast from 'react-hot-toast'

const TOTAL_MAX = 150

const GRADE_COLOR = { O: '#10B981', 'A+': '#059669', A: '#2563EB', 'B+': '#4F46E5', B: '#F59E0B', C: '#F97316', F: '#EF4444' }
const GRADE_BG    = { O: '#D1FAE5', 'A+': '#DCFCE7', A: '#DBEAFE', 'B+': '#EDE9FE', B: '#FEF3C7', C: '#FFEDD5', F: '#FEE2E2' }

export default function StudentMarks() {
  const [marks, setMarks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [semester, setSemester] = useState('')
  // Numeric sort: the default string sort put semester 10 before 2
  const semesters = [...new Set(marks.map(m => m.semester).filter(Boolean))].sort((a, b) => a - b)

  useEffect(() => {
    studentsAPI.getMe()
      .then(r => marksAPI.getByStudent(r.data.data.id))
      .then(r => setMarks(r.data.data || []))
      .catch(e => toast.error(errorMessage(e, 'Could not load your marks')))
      .finally(() => setLoading(false))
  }, [])

  const filtered = semester ? marks.filter(m => m.semester === semester) : marks
  const avg = filtered.length
    ? `${(filtered.reduce((s, m) => s + (m.totalMarks || 0), 0) / filtered.length / TOTAL_MAX * 100).toFixed(1)}%` : '—'
  const highest = filtered.length ? `${Math.max(...filtered.map(m => m.totalMarks || 0))} / ${TOTAL_MAX}` : '—'
  const passed  = filtered.filter(m => m.grade !== 'F').length

  return (
    <Box className="page-fade-in">
      <PageHeader title="My Marks" subtitle="Examination results and grades" />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}><StatCard title="Average Score" value={avg} icon={BarChart3} color="#2563EB" bgColor="#DBEAFE" loading={loading} /></Grid>
        <Grid item xs={12} sm={4}><StatCard title="Highest Score"  value={highest} icon={TrendingUp} color="#10B981" bgColor="#D1FAE5" loading={loading} /></Grid>
        <Grid item xs={12} sm={4}><StatCard title="Courses Passed" value={`${passed}/${filtered.length}`} icon={Award} color="#4F46E5" bgColor="#EDE9FE" loading={loading} /></Grid>
      </Grid>

      <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <Box sx={{ p: 2.5, borderBottom: '1px solid #F1F5F9', display: 'flex', gap: 2, alignItems: 'center' }}>
          <Typography sx={{ fontWeight: 700, flex: 1 }}>Grade Card</Typography>
          {semesters.length > 0 && (
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Semester</InputLabel>
              <Select value={semester} onChange={e => setSemester(e.target.value)} label="Semester" sx={{ borderRadius: '10px' }}>
                <MenuItem value="">All</MenuItem>
                {semesters.map(s => <MenuItem key={s} value={s}>Semester {s}</MenuItem>)}
              </Select>
            </FormControl>
          )}
        </Box>

        {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
          : filtered.length === 0
          ? <Box sx={{ textAlign: 'center', py: 6 }}><Typography sx={{ color: '#9CA3AF' }}>No marks available</Typography></Box>
          : (
            <>
              {/* Table header */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
                gap: 2, px: 2.5, py: 1.5, bgcolor: '#F8FAFC', borderBottom: '1px solid #E5E7EB' }}>
                {['Course', 'Internal (50)', 'External (100)', `Total (${TOTAL_MAX})`, 'Grade'].map(h => (
                  <Typography key={h} sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#6B7280',
                    textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</Typography>
                ))}
              </Box>
              {filtered.map((m, i) => (
                <Box key={m.id} sx={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
                  gap: 2, px: 2.5, py: 1.8, alignItems: 'center',
                  borderBottom: i < filtered.length - 1 ? '1px solid #F1F5F9' : 'none',
                  '&:hover': { bgcolor: '#FAFAFA' } }}>
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{m.courseName}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{m.courseCode}</Typography>
                  </Box>
                  <Typography sx={{ fontSize: '0.875rem', color: '#374151' }}>{m.internalMarks ?? '—'}</Typography>
                  <Typography sx={{ fontSize: '0.875rem', color: '#374151' }}>{m.externalMarks ?? '—'}</Typography>
                  <Typography sx={{ fontSize: '0.9rem', fontWeight: 700 }}>{m.totalMarks?.toFixed(1) ?? '—'}</Typography>
                  <Box>
                    {m.grade && (
                      <Chip label={m.grade} size="small"
                        sx={{ bgcolor: GRADE_BG[m.grade] || '#F1F5F9', color: GRADE_COLOR[m.grade] || '#374151',
                          fontWeight: 800, fontSize: '0.8rem', minWidth: 40 }} />
                    )}
                  </Box>
                </Box>
              ))}
            </>
          )}
      </Card>
    </Box>
  )
}
