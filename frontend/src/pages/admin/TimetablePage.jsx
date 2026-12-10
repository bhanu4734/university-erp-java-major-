import { useEffect, useState, useCallback, useMemo } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography } from '@mui/material'
import { Plus, Pencil, Trash2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { timetableAPI, coursesAPI, facultyAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'

const DAYS = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
const DAY_COLORS = { MONDAY:'#EEF2FF', TUESDAY:'#DBEAFE', WEDNESDAY:'#CCFBF1',
  THURSDAY:'#D1FAE5', FRIDAY:'#FEF3C7', SATURDAY:'#FEE2E2' }
const EMPTY = { courseId:'', facultyId:'', classroom:'', day:'MONDAY',
  startTime:'09:00', endTime:'10:00', semester:1, section:'' }

export default function TimetablePage() {
  const [allRows, setAllRows] = useState([])
  const [semFilter, setSemFilter] = useState('')
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(20)
  const [loading, setLoading] = useState(false)
  const [courses, setCourses] = useState([])
  const [faculty, setFaculty] = useState([])
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm]       = useState(EMPTY)
  const [saving, setSaving]   = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await timetableAPI.getAll()
      setAllRows(data.data || [])
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load the timetable'))
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    coursesAPI.getAll({ size: 500, sortBy: 'courseCode' })
      .then(r => setCourses((r.data.data.content || []).filter(c => c.active !== false)))
      .catch(() => toast.error('Could not load courses'))
    facultyAPI.getAll({ size: 500 })
      .then(r => setFaculty(r.data.data.content || []))
      .catch(() => toast.error('Could not load faculty'))
  }, [])

  // The API returns the whole (sorted) timetable; filter and page it here
  const filtered = useMemo(() => allRows.filter(r => !semFilter || r.semester === semFilter), [allRows, semFilter])
  const rows = filtered.slice(page * size, page * size + size)
  const total = filtered.length

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ courseId: row.courseId, facultyId: row.facultyId, classroom: row.classroom || '',
      day: row.day, startTime: row.startTime?.substring(0,5) || '09:00',
      endTime: row.endTime?.substring(0,5) || '10:00',
      semester: row.semester, section: row.section || '' })
    setOpen(true)
  }

  const handleSave = async () => {
    if (!form.courseId || !form.facultyId) { toast.error('Course and faculty are required'); return }
    if (form.endTime <= form.startTime) { toast.error('End time must be after start time'); return }
    const payload = { ...form, semester: Number(form.semester),
      classroom: form.classroom.trim() || null, section: form.section.trim().toUpperCase() || null }
    setSaving(true)
    try {
      if (editing) await timetableAPI.update(editing.id, payload)
      else          await timetableAPI.create(payload)
      toast.success(editing ? 'Class updated' : 'Class added')
      setOpen(false); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not save the class')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this class from the timetable?')) return
    try { await timetableAPI.delete(id); toast.success('Class deleted'); load() }
    catch (e) { toast.error(errorMessage(e, 'Could not delete the class')) }
  }

  // Picking a course fills in its semester
  const setCourse = (e) => {
    const c = courses.find(x => x.id === e.target.value)
    setForm(f => ({ ...f, courseId: e.target.value, semester: c?.semester || f.semester }))
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const columns = [
    { id: 'day', label: 'Day', minWidth: 110,
      render: r => <Chip label={r.day} size="small"
        sx={{ bgcolor: DAY_COLORS[r.day] || '#F1F5F9', color: '#374151', fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'time', label: 'Time', minWidth: 140,
      render: r => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <Clock size={13} color="#9CA3AF" />
          <Typography sx={{ fontSize: '0.875rem', fontWeight: 500 }}>
            {r.startTime?.substring(0,5)} – {r.endTime?.substring(0,5)}
          </Typography>
        </Box>
      )},
    { id: 'courseName', label: 'Course', minWidth: 200,
      render: r => <Box>
        <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.courseName}</Typography>
        <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{r.courseCode}</Typography>
      </Box> },
    { id: 'facultyName', label: 'Faculty', minWidth: 160,
      render: r => <Typography sx={{ fontSize: '0.875rem' }}>{r.facultyName}</Typography> },
    { id: 'classroom', label: 'Room', minWidth: 80,
      render: r => <Chip label={r.classroom || '—'} size="small"
        sx={{ bgcolor: '#F8FAFC', fontSize: '0.75rem' }} /> },
    { id: 'semSec', label: 'Sem / Sec', minWidth: 90,
      render: r => <Typography sx={{ fontSize: '0.85rem', color: '#6B7280' }}>
        Sem {r.semester}{r.section ? ` / ${r.section}` : ''}
      </Typography> },
    { id: 'actions', label: 'Actions', minWidth: 90, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)} sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}><Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)} sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}><Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  return (
    <Box className="page-fade-in">
      <PageHeader title="Timetable" subtitle="Manage class schedules"
        actions={<>
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Semester</InputLabel>
            <Select value={semFilter} label="Semester" onChange={e => { setSemFilter(e.target.value); setPage(0) }}
              sx={{ borderRadius: '10px' }}>
              <MenuItem value="">All semesters</MenuItem>
              {[1,2,3,4,5,6,7,8].map(s => <MenuItem key={s} value={s}>Semester {s}</MenuItem>)}
            </Select>
          </FormControl>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Class</Button>
        </>} />

      <DataTable columns={columns} rows={rows} loading={loading} total={total}
        page={page} rowsPerPage={size} onPageChange={setPage}
        onRowsPerPageChange={v => { setSize(v); setPage(0) }} />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Class' : 'Add Class'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Course</InputLabel>
                <Select value={form.courseId} onChange={setCourse} label="Course">
                  {courses.map(c => <MenuItem key={c.id} value={c.id}>{c.courseCode} – {c.courseName}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Faculty</InputLabel>
                <Select value={form.facultyId} onChange={set('facultyId')} label="Faculty">
                  {faculty.map(f => <MenuItem key={f.id} value={f.id}>{f.firstName} {f.lastName}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <FormControl fullWidth required>
                <InputLabel>Day</InputLabel>
                <Select value={form.day} onChange={set('day')} label="Day">
                  {DAYS.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Classroom" value={form.classroom} onChange={set('classroom')} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Start Time" value={form.startTime} onChange={set('startTime')} type="time" InputLabelProps={{ shrink: true }} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="End Time"   value={form.endTime}   onChange={set('endTime')}   type="time" InputLabelProps={{ shrink: true }} required /></Grid>
            <Grid item xs={4}>
              <FormControl fullWidth required>
                <InputLabel>Semester</InputLabel>
                <Select value={form.semester} onChange={set('semester')} label="Semester">
                  {[1,2,3,4,5,6,7,8].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={4}><TextField fullWidth label="Section" value={form.section} onChange={set('section')} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : editing ? 'Update' : 'Create'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
