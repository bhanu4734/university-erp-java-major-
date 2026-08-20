import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography, Card, CardContent } from '@mui/material'
import { Plus, Pencil, Trash2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { timetableAPI, coursesAPI, facultyAPI } from '../../services/api'

const DAYS = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
const DAY_COLORS = { MONDAY:'#EEF2FF', TUESDAY:'#DBEAFE', WEDNESDAY:'#CCFBF1',
  THURSDAY:'#D1FAE5', FRIDAY:'#FEF3C7', SATURDAY:'#FEE2E2' }
const EMPTY = { courseId:'', facultyId:'', classroom:'', day:'MONDAY',
  startTime:'09:00', endTime:'10:00', semester:1, section:'' }

export default function TimetablePage() {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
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
      const res = await Promise.all(DAYS.map(d => timetableAPI.getByDay(d).catch(() => ({ data: { data: [] } }))))
      const all = res.flatMap(r => r.data.data || [])
      setRows(all); setTotal(all.length)
    } finally { setLoading(false) }
  }, [page, size])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    coursesAPI.getAll({ size: 200 }).then(r => setCourses(r.data.data.content || []))
    facultyAPI.getAll({ size: 200 }).then(r => setFaculty(r.data.data.content || []))
  }, [])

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
    setSaving(true)
    try {
      if (editing) await timetableAPI.update(editing.id, form)
      else          await timetableAPI.create(form)
      toast.success(editing ? 'Updated' : 'Class added')
      setOpen(false); load()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this class?')) return
    try { await timetableAPI.delete(id); toast.success('Deleted'); load() }
    catch { toast.error('Failed') }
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
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Class</Button>} />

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
                <Select value={form.courseId} onChange={set('courseId')} label="Course">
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
