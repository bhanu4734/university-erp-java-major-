import { useEffect, useState, useCallback } from 'react'
import { Box, Card, Typography, Grid, CircularProgress, Select, MenuItem, FormControl, InputLabel, TextField, InputAdornment, Button, Chip, Avatar, Dialog, DialogTitle, DialogContent, DialogActions, LinearProgress, Divider } from '@mui/material'
import { Search, BookOpen, GraduationCap, Award, BookMarked, CalendarDays, CheckCircle, MapPin, User, Mail, Phone, Info, Layers, Check } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { coursesAPI, facultyAPI, studentsAPI, studentCoursesAPI, timetableAPI, departmentsAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function StudentCourses() {
  const { user } = useAuth()
  const [student, setStudent]       = useState(null)
  const [courses, setCourses]         = useState([])
  const [faculties, setFaculties]     = useState([])
  const [registered, setRegistered]   = useState([])
  const [timetables, setTimetables]   = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading]         = useState(true)

  // Filters
  const [searchName, setSearchName] = useState('')
  const [searchCode, setSearchCode] = useState('')
  const [filterDept, setFilterDept] = useState('')
  const [filterFac, setFilterFac]   = useState('')
  const [filterCredits, setFilterCredits] = useState('')

  // Faculty Detail Popup
  const [facultyDetail, setFacultyDetail] = useState(null)
  const [openFaculty, setOpenFaculty]     = useState(false)

  const loadData = useCallback(async (studentSemester) => {
    setLoading(true)
    try {
      const [courseRes, facultyRes, regRes, timetableRes, deptRes] = await Promise.all([
        coursesAPI.getBySemester(studentSemester).catch(() => ({ data: { data: [] } })),
        facultyAPI.getAll({ size: 100 }).catch(() => ({ data: { data: { content: [] } } })),
        studentCoursesAPI.getMy().catch(() => ({ data: { data: [] } })),
        timetableAPI.getBySemSection(studentSemester, 'A').catch(() => ({ data: { data: [] } })),
        departmentsAPI.getAllList().catch(() => ({ data: { data: [] } }))
      ])

      setCourses(courseRes.data.data || [])
      setFaculties(facultyRes.data.data?.content || [])
      setRegistered(regRes.data.data || [])
      setTimetables(timetableRes.data.data || [])
      setDepartments(deptRes.data.data || [])
    } catch {
      toast.error('Failed to load courses data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user?.userId) return
    studentsAPI.getByUser(user.userId).then(r => {
      const s = r.data?.data
      if (s) {
        setStudent(s)
        loadData(s.semester || 1)
      }
    }).catch(() => {})
  }, [user, loadData])

  const handleRegister = async (courseId, facultyId) => {
    if (!facultyId) {
      toast.error('No instructor assigned for this course.')
      return
    }
    if (registered.length >= 5) {
      toast.error('Maximum 5 subjects can be registered.')
      return
    }
    try {
      const { data } = await studentCoursesAPI.register({ courseId, facultyId })
      toast.success(`Successfully Registered for ${data.data.courseCode} - ${data.data.courseName}`)
      if (student) loadData(student.semester)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    }
  }

  const handleDeregister = async (courseId) => {
    if (!window.confirm('Are you sure you want to drop this subject?')) return
    try {
      await studentCoursesAPI.deregister(courseId)
      toast.success('Successfully dropped course')
      if (student) loadData(student.semester)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to drop course')
    }
  }

  const openFacultyProfile = (fac) => {
    setFacultyDetail(fac)
    setOpenFaculty(true)
  }

  const getSubjectsTaught = (facId) => {
    const list = timetables.filter(t => t.facultyId === facId).map(t => `${t.courseCode} – ${t.courseName}`)
    return [...new Set(list)]
  }

  // Filter logic
  const filtered = courses.map(c => {
    // Enrich with timetable schedule and faculty
    const slots = timetables.filter(t => t.courseId === c.id)
    const assignedFac = slots.length > 0
      ? faculties.find(f => f.id === slots[0].facultyId)
      : faculties.length > 0 ? faculties[0] : null // Fallback to first available faculty member

    const scheduleText = slots.length > 0
      ? slots.map(s => `${s.day} ${s.startTime.substring(0,5)}–${s.endTime.substring(0,5)}`).join(', ')
      : 'TBA'

    const classroom = slots.length > 0 ? slots[0].classroom : 'TBA'
    const capacity = c.capacity || 60
    const enrolled = c.enrolledCount || 0
    const remaining = Math.max(0, capacity - enrolled)
    const isReg = registered.some(r => r.courseId === c.id)

    return {
      ...c,
      faculty: assignedFac,
      schedule: scheduleText,
      classroom,
      capacity,
      enrolledCount: enrolled,
      remainingSeats: remaining,
      isRegistered: isReg
    }
  }).filter(c => {
    const matchName = c.courseName.toLowerCase().includes(searchName.toLowerCase())
    const matchCode = c.courseCode.toLowerCase().includes(searchCode.toLowerCase())
    const matchDept = !filterDept || c.departmentName === filterDept || c.departmentId === filterDept
    const matchFac  = !filterFac || (c.faculty && (c.faculty.id === filterFac || `${c.faculty.firstName} ${c.faculty.lastName}`.toLowerCase().includes(filterFac.toLowerCase())))
    const matchCred = !filterCredits || c.credits === Number(filterCredits)
    return matchName && matchCode && matchDept && matchFac && matchCred
  })

  // Summary Metrics
  const registeredCredits = registered.reduce((sum, r) => {
    const original = courses.find(c => c.id === r.courseId)
    return sum + (original?.credits || 3)
  }, 0)
  const remainingCredits = Math.max(0, 20 - registeredCredits)

  return (
    <Box className="page-fade-in">
      <PageHeader title="Course Registration" subtitle="Register for your current semester subjects and browse course structures" />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>
      ) : (
        <Grid container spacing={3}>
          {/* Top Row: Summary Statistics */}
          <Grid item xs={12} md={7}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Registration Summary</Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #F1F5F9', textAlign: 'center' }}>
                    <Typography sx={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', mb: 0.5 }}>Registered</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#2563EB' }}>{registered.length} / 5</Typography>
                    <Typography sx={{ fontSize: '0.7rem', color: '#9CA3AF', mt: 0.5 }}>Subjects</Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #F1F5F9', textAlign: 'center' }}>
                    <Typography sx={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', mb: 0.5 }}>Credits</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#10B981' }}>{registeredCredits}</Typography>
                    <Typography sx={{ fontSize: '0.7rem', color: '#9CA3AF', mt: 0.5 }}>Credits Enrolled</Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #F1F5F9', textAlign: 'center' }}>
                    <Typography sx={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', mb: 0.5 }}>Remaining</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#4F46E5' }}>{remainingCredits}</Typography>
                    <Typography sx={{ fontSize: '0.7rem', color: '#9CA3AF', mt: 0.5 }}>Remaining Credits</Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #F1F5F9', textAlign: 'center' }}>
                    <Typography sx={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', mb: 0.5 }}>Semester</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#F59E0B' }}>Sem {student?.semester || '—'}</Typography>
                    <Typography sx={{ fontSize: '0.7rem', color: '#9CA3AF', mt: 0.5 }}>Current Term</Typography>
                  </Box>
                </Grid>
              </Grid>
            </Card>
          </Grid>

          {/* Top Row Right: Search & Filter Card */}
          <Grid item xs={12} md={5}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Search & Filter</Typography>
              <Grid container spacing={1.5}>
                <Grid item xs={6}>
                  <TextField fullWidth size="small" placeholder="Course Name..." value={searchName} onChange={e => setSearchName(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><Search size={14} /></InputAdornment> }} />
                </Grid>
                <Grid item xs={6}>
                  <TextField fullWidth size="small" placeholder="Course Code..." value={searchCode} onChange={e => setSearchCode(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><Layers size={14} /></InputAdornment> }} />
                </Grid>
                <Grid item xs={4}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Department</InputLabel>
                    <Select label="Department" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
                      <MenuItem value="">All</MenuItem>
                      {departments.map(d => <MenuItem key={d.id} value={d.departmentName}>{d.departmentName}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={4}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Faculty</InputLabel>
                    <Select label="Faculty" value={filterFac} onChange={e => setFilterFac(e.target.value)}>
                      <MenuItem value="">All</MenuItem>
                      {faculties.map(f => <MenuItem key={f.id} value={f.id}>{f.firstName} {f.lastName}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={4}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Credits</InputLabel>
                    <Select label="Credits" value={filterCredits} onChange={e => setFilterCredits(e.target.value)}>
                      <MenuItem value="">All</MenuItem>
                      {[2, 3, 4].map(c => <MenuItem key={c} value={c}>{c} Credits</MenuItem>)}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </Card>
          </Grid>

          {/* Bottom Grid: Course Cards list */}
          <Grid item xs={12}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <BookOpen size={20} color="#2563EB" /> Available Courses
            </Typography>
            {filtered.length === 0 ? (
              <Typography sx={{ color: '#9CA3AF', py: 6, textAlign: 'center' }}>No active subjects found matching the filters for your semester.</Typography>
            ) : (
              <Grid container spacing={3}>
                {filtered.map(c => {
                  const percentSeats = Math.round((c.enrolledCount / c.capacity) * 100)
                  return (
                    <Grid item xs={12} sm={6} md={4} key={c.id}>
                      <Card sx={{
                        borderRadius: '20px', border: `1px solid ${c.isRegistered ? '#10B981' : '#F1F5F9'}`, p: 3,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', height: '100%',
                        transition: 'transform 0.2s, box-shadow 0.2s', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 12px 24px rgba(0,0,0,0.06)' }
                      }}>
                        {/* Badges row */}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                          <Chip label={c.courseCode} size="small" sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 700, fontFamily: 'monospace' }} />
                          <Chip label={`${c.credits} Credits`} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
                        </Box>

                        {/* Title and Dept */}
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5, fontSize: '0.95rem', color: '#111827' }}>
                          {c.courseName}
                        </Typography>
                        <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', fontWeight: 600, textTransform: 'uppercase', mb: 1.5 }}>
                          {c.departmentName}
                        </Typography>

                        {/* Classroom & schedule */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#475569' }}>
                            <CalendarDays size={14} />
                            <Typography sx={{ fontSize: '0.78rem', fontWeight: 500 }}>{c.schedule}</Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#475569' }}>
                            <MapPin size={14} />
                            <Typography sx={{ fontSize: '0.78rem', fontWeight: 500 }}>Room: {c.classroom}</Typography>
                          </Box>
                        </Box>

                        {/* Seating Progress */}
                        <Box sx={{ mb: 2.5 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                            <Typography sx={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>Available Seats</Typography>
                            <Typography sx={{ fontSize: '0.75rem', color: '#111827', fontWeight: 700 }}>
                              {c.remainingSeats} / {c.capacity}
                            </Typography>
                          </Box>
                          <LinearProgress variant="determinate" value={percentSeats} sx={{ height: 6, borderRadius: 3, bgcolor: '#F1F5F9', '& .MuiLinearProgress-bar': { bgcolor: c.remainingSeats <= 5 ? '#EF4444' : '#2563EB' } }} />
                        </Box>

                        {/* Faculty Profile Card */}
                        {c.faculty && (
                          <Box
                            onClick={() => openFacultyProfile(c.faculty)}
                            sx={{
                              p: 1.5, borderRadius: '14px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', mb: 3,
                              display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer',
                              '&:hover': { bgcolor: '#F1F5F9' }, transition: 'all 0.15s'
                            }}
                          >
                            <Avatar sx={{ bgcolor: '#4F46E5', width: 34, height: 34, fontSize: '0.8rem', fontWeight: 600 }}>
                              {c.faculty.firstName[0]}{c.faculty.lastName[0]}
                            </Avatar>
                            <Box sx={{ overflow: 'hidden' }}>
                              <Typography sx={{ fontWeight: 700, fontSize: '0.8rem', color: '#1F2937', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                {c.faculty.firstName} {c.faculty.lastName}
                              </Typography>
                              <Typography sx={{ fontSize: '0.68rem', color: '#6B7280' }}>
                                {c.faculty.designation || 'Instructor'} • View Profile
                              </Typography>
                            </Box>
                          </Box>
                        )}

                        {/* Action buttons */}
                        <Box sx={{ mt: 'auto' }}>
                          {c.isRegistered ? (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                              <Button fullWidth variant="contained" color="success" size="small" disableRipple sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, boxShadow: 'none', pointerEvents: 'none' }} startIcon={<CheckCircle size={16} />}>
                                Registered
                              </Button>
                              <Button fullWidth variant="text" color="error" size="small" onClick={() => handleDeregister(c.id)} sx={{ textTransform: 'none', fontSize: '0.78rem', fontWeight: 600 }}>
                                Drop Subject
                              </Button>
                            </Box>
                          ) : (
                            <Button
                              fullWidth
                              variant="contained"
                              size="small"
                              disabled={registered.length >= 5 || c.remainingSeats <= 0}
                              onClick={() => handleRegister(c.id, c.faculty?.id)}
                              sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                            >
                              {registered.length >= 5
                                ? 'Maximum 5 subjects can be registered'
                                : c.remainingSeats <= 0
                                ? 'No Seats Available'
                                : 'Register'}
                            </Button>
                          )}
                        </Box>
                      </Card>
                    </Grid>
                  )
                })}
              </Grid>
            )}
          </Grid>
        </Grid>
      )}

      {/* Faculty Profile Dialog */}
      <Dialog open={openFaculty} onClose={() => setOpenFaculty(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        {facultyDetail && (
          <>
            <DialogTitle sx={{ fontWeight: 800, pb: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar sx={{ bgcolor: '#4F46E5', width: 44, height: 44, fontWeight: 700 }}>
                {facultyDetail.firstName[0]}{facultyDetail.lastName[0]}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: '1.1rem' }}>{facultyDetail.firstName} {facultyDetail.lastName}</Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>{facultyDetail.designation || 'Instructor'}</Typography>
              </Box>
            </DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}>Employee ID</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.employeeId || '—'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}>Department</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.departmentName || '—'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}><Mail size={12} style={{ display: 'inline', marginRight: 4 }} /> Email</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.email || '—'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}><Phone size={12} style={{ display: 'inline', marginRight: 4 }} /> Phone</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.phone || '—'}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}>Cabin Number</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>Block A, Room {facultyDetail.id * 10 + 3}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', fontWeight: 600 }}>Qualification</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{facultyDetail.qualification || '—'}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Divider sx={{ my: 1 }} />
                  <Typography sx={{ fontSize: '0.78rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase', mb: 1 }}>Subjects Teaching</Typography>
                  {getSubjectsTaught(facultyDetail.id).length === 0 ? (
                    <Typography sx={{ fontSize: '0.82rem', color: '#6B7280' }}>No active schedule found in this semester.</Typography>
                  ) : (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {getSubjectsTaught(facultyDetail.id).map(sub => (
                        <Chip key={sub} label={sub} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
                      ))}
                    </Box>
                  )}
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 3 }}>
              <Button onClick={() => setOpenFaculty(false)} variant="contained" sx={{ borderRadius: '10px' }}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  )
}
