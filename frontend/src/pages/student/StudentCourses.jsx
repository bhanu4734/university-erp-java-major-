import { useEffect, useState, useCallback, useMemo } from 'react'
import { Box, Card, Typography, Grid, CircularProgress, Select, MenuItem, FormControl, InputLabel,
  TextField, InputAdornment, Button, Chip, Avatar, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, Alert } from '@mui/material'
import { Search, BookOpen, CalendarDays, CheckCircle, MapPin, Mail, Phone } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { coursesAPI, facultyAPI, studentsAPI, studentCoursesAPI, timetableAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'
import toast from 'react-hot-toast'

const MAX_COURSES = 5
const DAY_SHORT = { MONDAY: 'Mon', TUESDAY: 'Tue', WEDNESDAY: 'Wed', THURSDAY: 'Thu', FRIDAY: 'Fri', SATURDAY: 'Sat', SUNDAY: 'Sun' }
const hhmm = (t) => (t ? String(t).substring(0, 5) : '')

export default function StudentCourses() {
  const [student, setStudent]       = useState(null)
  const [courses, setCourses]       = useState([])
  const [registered, setRegistered] = useState([])
  const [slots, setSlots]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [busy, setBusy]             = useState(null) // course id being registered / dropped

  const [search, setSearch]         = useState('')
  const [filterFac, setFilterFac]   = useState('')
  const [filterCredits, setFilterCredits] = useState('')

  const [facultyDetail, setFacultyDetail] = useState(null)

  const loadData = useCallback(async () => {
    try {
      const { data: me } = await studentsAPI.getMe()
      const s = me.data
      setStudent(s)
      const [courseRes, regRes, ttRes] = await Promise.all([
        coursesAPI.getBySemester(s.semester),
        studentCoursesAPI.getMy(),
        timetableAPI.getAll(),
      ])
      setCourses((courseRes.data.data || []).filter(c => c.active !== false))
      setRegistered(regRes.data.data || [])
      // Classes for this student's semester and section (classes without a section are open to all)
      setSlots((ttRes.data.data || []).filter(t => t.semester === s.semester
        && (!s.section || !t.section || t.section === s.section)))
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to load courses'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  // Each course with its offerings: one per instructor teaching it, with that instructor's slots
  const enriched = useMemo(() => courses.map(c => {
    const byFaculty = new Map()
    slots.filter(t => t.courseId === c.id).forEach(t => {
      if (!byFaculty.has(t.facultyId)) byFaculty.set(t.facultyId, { facultyId: t.facultyId, facultyName: t.facultyName, slots: [] })
      byFaculty.get(t.facultyId).slots.push(t)
    })
    const reg = registered.find(r => r.courseId === c.id)
    return { ...c, offerings: [...byFaculty.values()], registration: reg }
  }), [courses, slots, registered])

  const instructors = useMemo(() => {
    const map = new Map()
    slots.forEach(t => map.set(t.facultyId, t.facultyName))
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }, [slots])

  const creditOptions = useMemo(() => [...new Set(courses.map(c => c.credits).filter(Boolean))].sort((a, b) => a - b), [courses])

  const filtered = enriched.filter(c => {
    const q = search.trim().toLowerCase()
    const matchText = !q || c.courseName.toLowerCase().includes(q) || c.courseCode.toLowerCase().includes(q)
    const matchFac  = !filterFac || c.offerings.some(o => o.facultyId === filterFac)
    const matchCred = !filterCredits || c.credits === Number(filterCredits)
    return matchText && matchFac && matchCred
  })

  const registeredCredits = registered.reduce((sum, r) => sum + (r.credits || 0), 0)
  const atLimit = registered.length >= MAX_COURSES

  const handleRegister = async (course, facultyId) => {
    setBusy(course.id)
    try {
      await studentCoursesAPI.register({ courseId: course.id, facultyId })
      toast.success(`Registered for ${course.courseCode} – ${course.courseName}`)
      await loadData()
    } catch (err) {
      toast.error(errorMessage(err, 'Registration failed'))
    } finally {
      setBusy(null)
    }
  }

  const handleDeregister = async (course) => {
    if (!window.confirm(`Drop ${course.courseCode} – ${course.courseName}?`)) return
    setBusy(course.id)
    try {
      await studentCoursesAPI.deregister(course.id)
      toast.success('Course dropped')
      await loadData()
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to drop course'))
    } finally {
      setBusy(null)
    }
  }

  const openFacultyProfile = async (facultyId) => {
    try {
      const { data } = await facultyAPI.getById(facultyId)
      setFacultyDetail(data.data)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the faculty profile'))
    }
  }

  const subjectsTaughtBy = (facId) =>
    [...new Set(slots.filter(t => t.facultyId === facId).map(t => `${t.courseCode} – ${t.courseName}`))]

  const statBox = (label, value, sub, color) => (
    <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #F1F5F9', textAlign: 'center' }}>
      <Typography sx={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', mb: 0.5 }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color }}>{value}</Typography>
      <Typography sx={{ fontSize: '0.7rem', color: '#9CA3AF', mt: 0.5 }}>{sub}</Typography>
    </Box>
  )

  return (
    <Box className="page-fade-in">
      <PageHeader title="Course Registration" subtitle="Register for the subjects offered in your current semester" />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>
      ) : !student ? (
        <Alert severity="error" sx={{ borderRadius: '12px' }}>Your student profile could not be loaded.</Alert>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Registration Summary</Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={4}>{statBox('Registered', `${registered.length} / ${MAX_COURSES}`, 'Subjects', '#2563EB')}</Grid>
                <Grid item xs={6} sm={4}>{statBox('Credits', registeredCredits, 'Credits enrolled', '#10B981')}</Grid>
                <Grid item xs={12} sm={4}>{statBox('Semester', `Sem ${student.semester}`,
                  student.section ? `Section ${student.section}` : 'Current term', '#F59E0B')}</Grid>
              </Grid>
            </Card>
          </Grid>

          <Grid item xs={12} md={5}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Search &amp; Filter</Typography>
              <Grid container spacing={1.5}>
                <Grid item xs={12}>
                  <TextField fullWidth size="small" placeholder="Course name or code…" value={search} onChange={e => setSearch(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><Search size={14} /></InputAdornment> }} />
                </Grid>
                <Grid item xs={7}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Instructor</InputLabel>
                    <Select label="Instructor" value={filterFac} onChange={e => setFilterFac(e.target.value)}>
                      <MenuItem value="">All</MenuItem>
                      {instructors.map(f => <MenuItem key={f.id} value={f.id}>{f.name}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={5}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Credits</InputLabel>
                    <Select label="Credits" value={filterCredits} onChange={e => setFilterCredits(e.target.value)}>
                      <MenuItem value="">All</MenuItem>
                      {creditOptions.map(c => <MenuItem key={c} value={c}>{c} Credits</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <BookOpen size={20} color="#2563EB" /> Semester {student.semester} Courses
            </Typography>
            {atLimit && (
              <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>
                You have registered for the maximum of {MAX_COURSES} subjects. Drop a subject to register for another.
              </Alert>
            )}
            {filtered.length === 0 ? (
              <Typography sx={{ color: '#9CA3AF', py: 6, textAlign: 'center' }}>
                {courses.length === 0 ? 'No courses are offered for your semester yet.' : 'No courses match the filters.'}
              </Typography>
            ) : (
              <Grid container spacing={3}>
                {filtered.map(c => (
                  <Grid item xs={12} sm={6} md={4} key={c.id}>
                    <Card sx={{
                      borderRadius: '20px', border: `1px solid ${c.registration ? '#10B981' : '#F1F5F9'}`, p: 3,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', height: '100%',
                    }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                        <Chip label={c.courseCode} size="small" sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 700, fontFamily: 'monospace' }} />
                        {c.credits != null && <Chip label={`${c.credits} Credits`} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />}
                      </Box>

                      <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5, fontSize: '0.95rem', color: '#111827' }}>{c.courseName}</Typography>
                      <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', fontWeight: 600, textTransform: 'uppercase', mb: 1.5 }}>
                        {c.departmentName}
                      </Typography>

                      {c.offerings.length === 0 ? (
                        <Typography sx={{ fontSize: '0.8rem', color: '#9CA3AF', mb: 2 }}>
                          Not scheduled yet. Registration opens once an instructor is assigned.
                        </Typography>
                      ) : (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }}>
                          {c.offerings
                            .filter(o => !c.registration || o.facultyId === c.registration.facultyId)
                            .map(o => (
                            <Box key={o.facultyId} sx={{ p: 1.5, borderRadius: '14px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                              <Box onClick={() => openFacultyProfile(o.facultyId)}
                                sx={{ display: 'flex', alignItems: 'center', gap: 1.2, cursor: 'pointer', mb: 1 }}>
                                <Avatar sx={{ bgcolor: '#4F46E5', width: 30, height: 30, fontSize: '0.75rem', fontWeight: 600 }}>
                                  {o.facultyName?.split(' ').map(p => p[0]).join('').slice(0, 2)}
                                </Avatar>
                                <Box>
                                  <Typography sx={{ fontWeight: 700, fontSize: '0.8rem', color: '#1F2937' }}>{o.facultyName}</Typography>
                                  <Typography sx={{ fontSize: '0.68rem', color: '#6B7280' }}>View profile</Typography>
                                </Box>
                              </Box>
                              {o.slots.map(t => (
                                <Box key={t.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#475569', mb: 0.3 }}>
                                  <CalendarDays size={13} />
                                  <Typography sx={{ fontSize: '0.75rem' }}>
                                    {DAY_SHORT[t.day] || t.day} {hhmm(t.startTime)}–{hhmm(t.endTime)}
                                  </Typography>
                                  {t.classroom && <>
                                    <MapPin size={13} style={{ marginLeft: 6 }} />
                                    <Typography sx={{ fontSize: '0.75rem' }}>{t.classroom}</Typography>
                                  </>}
                                </Box>
                              ))}
                              {!c.registration && (
                                <Button fullWidth variant="contained" size="small" sx={{ mt: 1, borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                                  disabled={atLimit || busy === c.id}
                                  onClick={() => handleRegister(c, o.facultyId)}>
                                  {busy === c.id ? 'Registering…' : c.offerings.length > 1 ? `Register with ${o.facultyName.split(' ')[0]}` : 'Register'}
                                </Button>
                              )}
                            </Box>
                          ))}
                        </Box>
                      )}

                      {c.registration && (
                        <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
                          <Chip icon={<CheckCircle size={16} />} label={`Registered · ${c.registration.facultyName || ''}`}
                            color="success" sx={{ fontWeight: 700 }} />
                          <Button fullWidth variant="text" color="error" size="small" disabled={busy === c.id}
                            onClick={() => handleDeregister(c)} sx={{ textTransform: 'none', fontSize: '0.78rem', fontWeight: 600 }}>
                            Drop Subject
                          </Button>
                        </Box>
                      )}
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Grid>
        </Grid>
      )}

      <Dialog open={!!facultyDetail} onClose={() => setFacultyDetail(null)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        {facultyDetail && (
          <>
            <DialogTitle sx={{ fontWeight: 800, pb: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar sx={{ bgcolor: '#4F46E5', width: 44, height: 44, fontWeight: 700 }}>
                {facultyDetail.firstName?.[0]}{facultyDetail.lastName?.[0]}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: '1.1rem' }}>{facultyDetail.firstName} {facultyDetail.lastName}</Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>{facultyDetail.designation || 'Faculty'}</Typography>
              </Box>
            </DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}>Department</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.departmentName || '—'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}>Qualification</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.qualification || '—'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}><Mail size={12} style={{ display: 'inline', marginRight: 4 }} /> Email</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem', wordBreak: 'break-all' }}>{facultyDetail.email || '—'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}><Phone size={12} style={{ display: 'inline', marginRight: 4 }} /> Phone</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.phone || '—'}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider sx={{ my: 1 }} />
                  <Typography sx={{ fontSize: '0.78rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase', mb: 1 }}>Teaching this semester</Typography>
                  {subjectsTaughtBy(facultyDetail.id).length === 0 ? (
                    <Typography sx={{ fontSize: '0.82rem', color: '#6B7280' }}>No classes for your semester.</Typography>
                  ) : (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {subjectsTaughtBy(facultyDetail.id).map(sub => (
                        <Chip key={sub} label={sub} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
                      ))}
                    </Box>
                  )}
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 3 }}>
              <Button onClick={() => setFacultyDetail(null)} variant="contained" sx={{ borderRadius: '10px' }}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  )
}
