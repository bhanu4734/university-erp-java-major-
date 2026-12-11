import { useSearchParams } from 'react-router-dom'
import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Avatar, Typography } from '@mui/material'
import { Plus, Pencil, Trash2, BookMarked } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { facultyAPI, departmentsAPI, coursesAPI, timetableAPI } from '../../services/api'
import { cleanPayload, errorMessage } from '../../utils/helpers'

const DAYS = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
const EMPTY = { firstName:'', lastName:'', email:'', password:'', phone:'',
  employeeId:'', departmentId:'', designation:'', qualification:'', experience:'' }

const EMPTY_ASSIGN = { courseId:'', facultyId:'', classroom:'', day:'MONDAY',
  startTime:'09:00', endTime:'10:00', semester:1, section:'A' }

export default function FacultyPage() {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(10)
  const [searchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') || ''
  const [search, setSearch] = useState(urlQuery)
  useEffect(() => { setSearch(urlQuery); setPage(0) }, [urlQuery]) // eslint-disable-line react-hooks/exhaustive-deps
  const [loading, setLoading] = useState(false)
  const [depts, setDepts]     = useState([])
  const [courses, setCourses] = useState([])
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm]       = useState(EMPTY)
  const [saving, setSaving]   = useState(false)

  // Subject assignment variables
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignForm, setAssignForm] = useState(EMPTY_ASSIGN)
  const [assigning, setAssigning]   = useState(false)
  const [selectedFacName, setSelectedFacName] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await facultyAPI.getAll({ page, size, search: search || undefined })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load faculty'))
    } finally { setLoading(false) }
  }, [page, size, search])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    departmentsAPI.getAllList()
      .then(r => setDepts(r.data.data || []))
      .catch(() => toast.error('Could not load departments'))
    // Only active courses can be scheduled
    coursesAPI.getAll({ size: 500, sortBy: 'courseCode' })
      .then(r => setCourses((r.data.data?.content || []).filter(c => c.active !== false)))
      .catch(() => toast.error('Could not load courses'))
  }, [])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ firstName: row.firstName, lastName: row.lastName, email: row.email,
      password: '', phone: row.phone || '', employeeId: row.employeeId,
      departmentId: row.departmentId || '', designation: row.designation || '',
      qualification: row.qualification || '', experience: row.experience ?? '' })
    setOpen(true)
  }

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.employeeId.trim() || !form.departmentId) {
      toast.error('Please fill in all required fields'); return
    }
    if (form.password && form.password.length < 8) {
      toast.error('Password must be at least 8 characters'); return
    }
    const payload = cleanPayload({
      ...form,
      email: form.email.trim().toLowerCase(),
      experience: form.experience === '' ? null : Number(form.experience),
    })
    setSaving(true)
    try {
      if (editing) await facultyAPI.update(editing.id, payload)
      else          await facultyAPI.create(payload)
      toast.success(editing ? 'Faculty updated' : 'Faculty created')
      setOpen(false); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not save the faculty member')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this faculty member and their login account?')) return
    try { await facultyAPI.delete(id); toast.success('Faculty deleted'); load() }
    catch (e) { toast.error(errorMessage(e, 'Delete failed')) }
  }

  const openAssignDialog = (row) => {
    setSelectedFacName(`${row.firstName} ${row.lastName}`)
    setAssignForm({
      ...EMPTY_ASSIGN,
      facultyId: row.id,
      semester: 1
    })
    setAssignOpen(true)
  }

  const handleAssignSave = async () => {
    if (!assignForm.courseId || !assignForm.classroom.trim() || !assignForm.section.trim()) {
      toast.error('Please fill in all required fields')
      return
    }
    if (assignForm.endTime <= assignForm.startTime) {
      toast.error('End time must be after start time')
      return
    }
    setAssigning(true)
    try {
      await timetableAPI.create({ ...assignForm, classroom: assignForm.classroom.trim(),
        section: assignForm.section.trim().toUpperCase(), semester: Number(assignForm.semester) })
      toast.success('Subject assigned and scheduled successfully!')
      setAssignOpen(false)
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to assign subject'))
    } finally {
      setAssigning(false)
    }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))
  const setAssign = (k) => (e) => {
    const val = e.target.value
    setAssignForm(f => {
      const next = { ...f, [k]: val }
      // Auto-populate semester from selected course if matching
      if (k === 'courseId') {
        const c = courses.find(item => item.id === val)
        if (c) next.semester = c.semester || 1
      }
      return next
    })
  }

  const columns = [
    { id: 'employeeId', label: 'Employee ID', minWidth: 110,
      render: r => <Typography sx={{ fontWeight: 600, fontSize: '0.85rem', fontFamily: 'monospace' }}>{r.employeeId}</Typography> },
    { id: 'name', label: 'Faculty', minWidth: 200,
      render: r => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: '#EDE9FE', color: '#4F46E5', fontSize: '0.8rem', fontWeight: 700 }}>
            {r.firstName?.[0]}{r.lastName?.[0]}
          </Avatar>
          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.firstName} {r.lastName}</Typography>
            <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{r.email}</Typography>
          </Box>
        </Box>
      )},
    { id: 'departmentName', label: 'Department', minWidth: 150,
      render: r => <Typography sx={{ fontSize: '0.875rem' }}>{r.departmentName || '—'}</Typography> },
    { id: 'designation', label: 'Designation', minWidth: 150,
      render: r => <Chip label={r.designation || 'Faculty'} size="small"
        sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 500, fontSize: '0.75rem' }} /> },
    { id: 'qualification', label: 'Qualification', minWidth: 140,
      render: r => <Typography sx={{ fontSize: '0.8rem', color: '#6B7280' }}>{r.qualification || '—'}</Typography> },
    { id: 'experience', label: 'Exp (yrs)', minWidth: 90, align: 'center',
      render: r => <Typography sx={{ fontSize: '0.875rem', fontWeight: 600 }}>{r.experience ?? '—'}</Typography> },
    { id: 'actions', label: 'Actions', minWidth: 130, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Assign Subject"><IconButton size="small" onClick={() => openAssignDialog(r)} sx={{ color: '#10B981', '&:hover': { bgcolor: '#E6F4EA' } }}>
            <BookMarked size={15} /></IconButton></Tooltip>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)} sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}>
            <Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)} sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}>
            <Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  return (
    <Box className="page-fade-in">
      <PageHeader title="Faculty" subtitle={`${total} faculty members`}
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Faculty</Button>} />

      <DataTable columns={columns} rows={rows} loading={loading} total={total}
        page={page} rowsPerPage={size} onPageChange={setPage}
        onRowsPerPageChange={v => { setSize(v); setPage(0) }}
        onSearch={v => { setSearch(v); setPage(0) }} initialSearch={urlQuery} searchPlaceholder="Search by name, employee ID, email…" />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Faculty Member' : 'New Faculty Member'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField fullWidth label="First Name" value={form.firstName} onChange={set('firstName')} required />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Last Name" value={form.lastName} onChange={set('lastName')} required />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Email" type="email" value={form.email} onChange={set('email')} required />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label={editing ? 'New Password (leave blank to keep)' : 'Password'} type="password"
                autoComplete="new-password" value={form.password} onChange={set('password')}
                helperText={editing ? 'At least 8 characters' : 'At least 8 characters. Leave blank to use the default password.'} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Phone" value={form.phone} onChange={set('phone')} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Employee ID" value={form.employeeId} onChange={set('employeeId')} required />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Department</InputLabel>
                <Select value={form.departmentId} onChange={set('departmentId')} label="Department">
                  {depts.map(d => <MenuItem key={d.id} value={d.id}>{d.departmentName}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Designation" value={form.designation} onChange={set('designation')} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Experience (Years)" type="number" value={form.experience} onChange={set('experience')} inputProps={{ min: 0, max: 70 }} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Qualification" value={form.qualification} onChange={set('qualification')} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign Subject Dialog */}
      <Dialog open={assignOpen} onClose={() => setAssignOpen(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Assign Subject to {selectedFacName}
        </DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Select Subject</InputLabel>
                <Select value={assignForm.courseId} onChange={setAssign('courseId')} label="Select Subject">
                  {courses.map(c => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.courseCode} – {c.courseName} (Sem {c.semester})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <FormControl fullWidth required>
                <InputLabel>Day</InputLabel>
                <Select value={assignForm.day} onChange={setAssign('day')} label="Day">
                  {DAYS.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Classroom" value={assignForm.classroom} onChange={setAssign('classroom')} placeholder="e.g. CS-101" required />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Start Time" type="time" value={assignForm.startTime} onChange={setAssign('startTime')} InputLabelProps={{ shrink: true }} required />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="End Time" type="time" value={assignForm.endTime} onChange={setAssign('endTime')} InputLabelProps={{ shrink: true }} required />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Semester" type="number" value={assignForm.semester} onChange={setAssign('semester')} InputProps={{ readOnly: true }} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Section" value={assignForm.section} onChange={setAssign('section')} required />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setAssignOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleAssignSave} disabled={assigning}>
            {assigning ? 'Assigning…' : 'Assign & Schedule'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
