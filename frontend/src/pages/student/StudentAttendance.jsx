import { useEffect, useMemo, useState } from 'react'
import { Box, Card, Typography, Grid, CircularProgress, LinearProgress, Chip, Tooltip, ToggleButtonGroup, ToggleButton } from '@mui/material'
import { CheckCircle, XCircle, Clock, MinusCircle, User, CalendarDays, AlertTriangle, ShieldCheck } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { attendanceAPI, studentsAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'
import toast from 'react-hot-toast'

const REQUIRED = 75
const S_COLOR = { PRESENT: '#10B981', ABSENT: '#EF4444', LATE: '#F59E0B', EXCUSED: '#94A3B8' }
const S_BG    = { PRESENT: '#D1FAE5', ABSENT: '#FEE2E2', LATE: '#FEF3C7', EXCUSED: '#F1F5F9' }
const S_LABEL = { PRESENT: 'Present', ABSENT: 'Absent', LATE: 'Late', EXCUSED: 'Excused' }
const S_ICON  = { PRESENT: CheckCircle, ABSENT: XCircle, LATE: Clock, EXCUSED: MinusCircle }

const pctColor = (p) => (p >= REQUIRED ? '#10B981' : p >= 65 ? '#F59E0B' : '#EF4444')

/** Late counts as attended; excused classes are left out (same rule as the server). */
const summarise = (records) => {
  const count = (s) => records.filter(r => r.status === s).length
  const present = count('PRESENT'), late = count('LATE'), absent = count('ABSENT'), excused = count('EXCUSED')
  const attended = present + late
  const counted = records.length - excused
  const pct = counted ? Math.round((attended / counted) * 1000) / 10 : 0
  // Classes that can still be missed while staying at 75%, or must be attended in a row to get back to 75%
  const canMiss = counted ? Math.max(0, Math.floor(attended / (REQUIRED / 100) - counted)) : 0
  const mustAttend = pct >= REQUIRED ? 0 : Math.ceil(((REQUIRED / 100) * counted - attended) / (1 - REQUIRED / 100))
  return { present, late, absent, excused, attended, counted, total: records.length, pct, canMiss, mustAttend }
}

export default function StudentAttendance() {
  const [attendance, setAttendance] = useState([])
  const [selected, setSelected]     = useState(null)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    studentsAPI.getMe()
      .then(r => attendanceAPI.getByStudent(r.data.data.id))
      .then(ar => setAttendance(ar.data.data || []))
      .catch(e => toast.error(errorMessage(e, 'Could not load your attendance')))
      .finally(() => setLoading(false))
  }, [])

  // One entry per subject, ordered by course code
  const subjects = useMemo(() => {
    const map = {}
    attendance.forEach(a => {
      (map[a.courseId] ||= { id: a.courseId, name: a.courseName, code: a.courseCode, faculty: a.facultyName, records: [] })
        .records.push(a)
    })
    return Object.values(map)
      .map(s => ({ ...s, records: s.records.sort((x, y) => String(x.attendanceDate).localeCompare(String(y.attendanceDate))),
        ...summarise(s.records) }))
      .sort((a, b) => String(a.code || a.name).localeCompare(String(b.code || b.name)))
  }, [attendance])

  useEffect(() => {
    if (subjects.length && !subjects.some(s => s.id === selected)) setSelected(subjects[0].id)
  }, [subjects, selected])
  useEffect(() => { setStatusFilter('ALL') }, [selected])

  const subject = subjects.find(s => s.id === selected)

  // Selected subject's records, newest first, grouped by month
  const months = useMemo(() => {
    if (!subject) return []
    const rows = subject.records.filter(r => statusFilter === 'ALL' || r.status === statusFilter).slice().reverse()
    const groups = []
    rows.forEach(r => {
      const d = new Date(r.attendanceDate)
      const key = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
      let g = groups[groups.length - 1]
      if (!g || g.key !== key) groups.push(g = { key, rows: [] })
      g.rows.push(r)
    })
    return groups
  }, [subject, statusFilter])

  return (
    <Box className="page-fade-in">
      <PageHeader title="My Attendance" subtitle={`Subject-wise attendance · minimum ${REQUIRED}% required in every subject`} />

      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>
        : subjects.length === 0
        ? <Card sx={{ borderRadius: '20px', p: 6, textAlign: 'center', border: '1px solid #F1F5F9' }}>
            <Typography sx={{ color: '#9CA3AF' }}>No attendance has been marked for you yet</Typography>
          </Card>
        : (
        <>
          {/* Subject picker: one card per subject */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {subjects.map(s => {
              const active = s.id === selected
              const color = pctColor(s.pct)
              return (
                <Grid item xs={12} sm={6} md={4} key={s.id}>
                  <Card onClick={() => setSelected(s.id)} sx={{ borderRadius: '16px', p: 2.25, cursor: 'pointer', height: '100%',
                    border: `1.5px solid ${active ? '#4F46E5' : '#F1F5F9'}`, bgcolor: active ? '#FAFAFF' : '#fff',
                    boxShadow: active ? '0 6px 20px rgba(79,70,229,0.12)' : '0 2px 8px rgba(0,0,0,0.04)',
                    transition: 'all .15s', '&:hover': { borderColor: active ? '#4F46E5' : '#C7D2FE' } }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: '#6366F1', letterSpacing: '0.04em' }}>{s.code}</Typography>
                        <Typography sx={{ fontWeight: 600, fontSize: '0.92rem', lineHeight: 1.3 }}>{s.name}</Typography>
                      </Box>
                      <Typography sx={{ fontSize: '1.35rem', fontWeight: 800, color, lineHeight: 1 }}>{s.pct}%</Typography>
                    </Box>
                    <LinearProgress variant="determinate" value={Math.min(s.pct, 100)}
                      sx={{ mt: 1.5, borderRadius: 100, height: 6, bgcolor: '#F1F5F9', '& .MuiLinearProgress-bar': { bgcolor: color } }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                      <Typography sx={{ fontSize: '0.76rem', color: '#6B7280' }}>{s.attended}/{s.counted} classes attended</Typography>
                      <Typography sx={{ fontSize: '0.74rem', fontWeight: 600, color: s.pct >= REQUIRED ? '#059669' : '#DC2626' }}>
                        {s.pct >= REQUIRED ? 'On track' : 'Below 75%'}
                      </Typography>
                    </Box>
                  </Card>
                </Grid>
              )
            })}
          </Grid>

          {subject && (
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              {/* Subject header */}
              <Box sx={{ p: 3, borderBottom: '1px solid #F1F5F9', display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                <Box sx={{ flex: 1, minWidth: 240 }}>
                  <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: '#6366F1' }}>{subject.code}</Typography>
                  <Typography sx={{ fontSize: '1.25rem', fontWeight: 700 }}>{subject.name}</Typography>
                  {subject.faculty && (
                    <Typography sx={{ fontSize: '0.82rem', color: '#6B7280', display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.5 }}>
                      <User size={14} /> {subject.faculty}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography sx={{ fontSize: '2.2rem', fontWeight: 800, color: pctColor(subject.pct), lineHeight: 1 }}>{subject.pct}%</Typography>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>attendance in this subject</Typography>
                </Box>
              </Box>

              {/* Counts */}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' }, borderBottom: '1px solid #F1F5F9' }}>
                {[['Classes held', subject.total, '#0F172A'], ['Present', subject.present, S_COLOR.PRESENT],
                  ['Late', subject.late, S_COLOR.LATE], ['Absent', subject.absent, S_COLOR.ABSENT], ['Excused', subject.excused, S_COLOR.EXCUSED]]
                  .map(([label, v, c]) => (
                    <Box key={label} sx={{ p: 2, textAlign: 'center', borderRight: '1px solid #F8FAFC' }}>
                      <Typography sx={{ fontSize: '1.4rem', fontWeight: 800, color: c }}>{v}</Typography>
                      <Typography sx={{ fontSize: '0.74rem', color: '#6B7280' }}>{label}</Typography>
                    </Box>
                  ))}
              </Box>

              {/* Guidance */}
              <Box sx={{ mx: 3, mt: 2.5, p: 1.75, borderRadius: '12px', display: 'flex', gap: 1.5, alignItems: 'center',
                bgcolor: subject.pct >= REQUIRED ? '#ECFDF5' : '#FEF2F2' }}>
                {subject.pct >= REQUIRED
                  ? <ShieldCheck size={18} color="#059669" />
                  : <AlertTriangle size={18} color="#DC2626" />}
                <Typography sx={{ fontSize: '0.86rem', color: subject.pct >= REQUIRED ? '#065F46' : '#991B1B' }}>
                  {subject.pct >= REQUIRED
                    ? (subject.canMiss > 0
                        ? <>You can miss up to <b>{subject.canMiss}</b> more class{subject.canMiss > 1 ? 'es' : ''} of this subject and still stay at {REQUIRED}%.</>
                        : <>You are exactly at the limit. Missing the next class of this subject takes you below {REQUIRED}%.</>)
                    : <>Attend the next <b>{subject.mustAttend}</b> class{subject.mustAttend > 1 ? 'es' : ''} of this subject without a break to get back to {REQUIRED}%.</>}
                </Typography>
              </Box>

              {/* Class-by-class strip */}
              <Box sx={{ px: 3, pt: 2.5 }}>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155', mb: 1 }}>Every class this semester</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {subject.records.map(r => (
                    <Tooltip key={r.id} arrow title={`${new Date(r.attendanceDate).toLocaleDateString('en-IN',
                      { weekday: 'short', day: 'numeric', month: 'short' })} · ${S_LABEL[r.status]}`}>
                      <Box sx={{ width: 16, height: 16, borderRadius: '4px', bgcolor: S_COLOR[r.status], opacity: r.status === 'EXCUSED' ? 0.5 : 0.9 }} />
                    </Tooltip>
                  ))}
                </Box>
                <Box sx={{ display: 'flex', gap: 2, mt: 1.25, flexWrap: 'wrap' }}>
                  {Object.keys(S_LABEL).map(k => (
                    <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: S_COLOR[k] }} />
                      <Typography sx={{ fontSize: '0.72rem', color: '#6B7280' }}>{S_LABEL[k]}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Records of this subject only */}
              <Box sx={{ px: 3, pt: 3, pb: 1.5, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <Typography sx={{ fontWeight: 700, flex: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CalendarDays size={17} color="#4F46E5" /> {subject.name} · class records
                </Typography>
                <ToggleButtonGroup size="small" exclusive value={statusFilter} onChange={(_, v) => v && setStatusFilter(v)}
                  sx={{ '& .MuiToggleButton-root': { textTransform: 'none', px: 1.5, fontSize: '0.78rem' } }}>
                  <ToggleButton value="ALL">All</ToggleButton>
                  <ToggleButton value="PRESENT">Present</ToggleButton>
                  <ToggleButton value="LATE">Late</ToggleButton>
                  <ToggleButton value="ABSENT">Absent</ToggleButton>
                  <ToggleButton value="EXCUSED">Excused</ToggleButton>
                </ToggleButtonGroup>
              </Box>

              {months.length === 0
                ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 5 }}>No classes with this status</Typography>
                : months.map(g => (
                  <Box key={g.key}>
                    <Box sx={{ px: 3, py: 1, bgcolor: '#F8FAFC', borderTop: '1px solid #F1F5F9', borderBottom: '1px solid #F1F5F9',
                      display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {g.key}
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: '#94A3B8' }}>{g.rows.length} class{g.rows.length > 1 ? 'es' : ''}</Typography>
                    </Box>
                    {g.rows.map(a => {
                      const Icon = S_ICON[a.status]
                      const d = new Date(a.attendanceDate)
                      return (
                        <Box key={a.id} sx={{ display: 'flex', alignItems: 'center', px: 3, py: 1.25,
                          borderBottom: '1px solid #F8FAFC', '&:hover': { bgcolor: '#FAFAFA' } }}>
                          <Box sx={{ width: 34, height: 34, borderRadius: '10px', mr: 2, bgcolor: S_BG[a.status],
                            display: 'grid', placeItems: 'center' }}>
                            <Icon size={16} color={S_COLOR[a.status]} />
                          </Box>
                          <Box sx={{ flex: 1 }}>
                            <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                              {d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                            </Typography>
                            {a.remarks && <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{a.remarks}</Typography>}
                          </Box>
                          <Chip label={S_LABEL[a.status]} size="small"
                            sx={{ bgcolor: S_BG[a.status], color: S_COLOR[a.status], fontWeight: 600, fontSize: '0.75rem' }} />
                        </Box>
                      )
                    })}
                  </Box>
                ))}
            </Card>
          )}
        </>
      )}
    </Box>
  )
}
