import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid, Select, MenuItem, FormControl, InputLabel, Button } from '@mui/material'
import { Bar } from 'react-chartjs-2'
import { Chart, CategoryScale, LinearScale, BarElement, Tooltip as ChartTooltip } from 'chart.js'
import { gpaSummary, cgpaToPercent, classification } from '../../utils/grades'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { marksAPI, studentsAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'
import { BarChart3, Award, TrendingUp, GraduationCap, Printer } from 'lucide-react'
import toast from 'react-hot-toast'

Chart.register(CategoryScale, LinearScale, BarElement, ChartTooltip)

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

  const filtered = (semester ? marks.filter(m => m.semester === semester) : marks).slice()
    .sort((a, b) => (a.semester - b.semester) || String(a.courseCode).localeCompare(String(b.courseCode)))
  const avg = filtered.length
    ? `${(filtered.reduce((s, m) => s + (m.totalMarks || 0), 0) / filtered.length / TOTAL_MAX * 100).toFixed(1)}%` : '—'
  const highest = filtered.length ? `${Math.max(...filtered.map(m => m.totalMarks || 0))} / ${TOTAL_MAX}` : '—'
  const passed  = filtered.filter(m => m.grade !== 'F').length
  const gpa = gpaSummary(marks)
  const semGpa = semester ? gpa.bySemester.find(x => x.semester === semester) : null

  return (
    <Box className="page-fade-in">
      <PageHeader title="My Marks" subtitle="Examination results, SGPA and CGPA"
        actions={marks.length > 0 && <Button variant="outlined" startIcon={<Printer size={16} />} onClick={() => window.print()}>Print grade card</Button>} />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}><StatCard title={semGpa ? `SGPA · Sem ${semester}` : 'CGPA'}
          value={semGpa ? semGpa.sgpa.toFixed(2) : gpa.cgpa != null ? gpa.cgpa.toFixed(2) : '—'}
          subtitle={gpa.cgpa != null ? `${classification(gpa.cgpa)} · ≈${cgpaToPercent(gpa.cgpa)}%` : undefined}
          icon={GraduationCap} color="#4F46E5" bgColor="#EDE9FE" loading={loading} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard title="Average Score" value={avg} icon={BarChart3} color="#2563EB" bgColor="#DBEAFE" loading={loading} delay={0.05} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard title="Highest Score"  value={highest} icon={TrendingUp} color="#10B981" bgColor="#D1FAE5" loading={loading} delay={0.1} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard title="Courses Passed" value={`${passed}/${filtered.length}`}
          subtitle={gpa.credits ? `${gpa.credits} credits earned` : undefined} icon={Award} color="#F59E0B" bgColor="#FEF3C7" loading={loading} delay={0.15} /></Grid>
      </Grid>

      {!loading && gpa.bySemester.length > 0 && (
        <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, mb: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 700 }}>Semester-wise SGPA</Typography>
            <Typography sx={{ fontSize: '0.8rem', color: '#6B7280' }}>10-point scale, weighted by credits</Typography>
            <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
              {gpa.bySemester.map(x => (
                <Chip key={x.semester} size="small" label={`S${x.semester}: ${x.sgpa.toFixed(2)}`}
                  sx={{ fontWeight: 600, bgcolor: '#F1F5F9' }} />
              ))}
            </Box>
          </Box>
          <Box sx={{ height: 180 }}>
            <Bar data={{
              labels: gpa.bySemester.map(x => `Semester ${x.semester}`),
              datasets: [{ data: gpa.bySemester.map(x => x.sgpa), borderRadius: 8, maxBarThickness: 56,
                backgroundColor: gpa.bySemester.map(x => x.sgpa >= 8.5 ? '#10B981' : x.sgpa >= 7 ? '#4F46E5' : x.sgpa >= 6 ? '#F59E0B' : '#EF4444') }],
            }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
              scales: { y: { min: 0, max: 10, grid: { color: '#F1F5F9' }, ticks: { color: '#9CA3AF' } },
                        x: { grid: { display: false }, ticks: { color: '#6B7280' } } } }} />
          </Box>
        </Card>
      )}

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
