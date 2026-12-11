import { useSearchParams } from 'react-router-dom'
import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Avatar, Typography } from '@mui/material'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { studentsAPI, departmentsAPI } from '../../services/api'
import { cleanPayload, errorMessage } from '../../utils/helpers'

const EMPTY = {
  firstName:'', lastName:'', email:'', password:'', phone:'',
  rollNumber:'', departmentId:'', semester:1, section:'',
  admissionYear: new Date().getFullYear(), guardianName:'', guardianPhone:''
}

export default function StudentsPage() {
  const [rows, setRows]         = useState([])
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(0)
  const [size, setSize]         = useState(10)
  const [searchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') || ''
  const [search, setSearch] = useState(urlQuery)
  useEffect(() => { setSearch(urlQuery); setPage(0) }, [urlQuery]) // eslint-disable-line react-hooks/exhaustive-deps
  const [loading, setLoading]   = useState(false)
  const [depts, setDepts]       = useState([])
  const [open, setOpen]         = useState(false)
  const [editing, setEditing]   = useState(null)
  const [form, setForm]         = useState(EMPTY)
  const [saving, setSaving]     = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await studentsAPI.getAll({ page, size, search: search || undefined })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } catch { toast.error('Failed to load students') }
    finally { setLoading(false) }
  }, [page, size, search])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    departmentsAPI.getAllList()
      .then(r => setDepts(r.data.data || []))
      .catch(() => toast.error('Could not load departments'))
  }, [])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ firstName: row.firstName, lastName: row.lastName, email: row.email,
      password: '', phone: row.phone || '', rollNumber: row.rollNumber,
      departmentId: row.departmentId || '', semester: row.semester,
      section: row.section || '', admissionYear: row.admissionYear || '',
      guardianName: row.guardianName || '', guardianPhone: row.guardianPhone || '' })
    setOpen(true)
  }

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.rollNumber.trim() || !form.departmentId) {
      toast.error('Please fill in all required fields'); return
    }
    if (form.password && form.password.length < 8) {
      toast.error('Password must be at least 8 characters'); return
    }
    const payload = cleanPayload({
      ...form,
      email: form.email.trim().toLowerCase(),
      semester: Number(form.semester),
      admissionYear: form.admissionYear === '' ? null : Number(form.admissionYear),
    })
    setSaving(true)
    try {
      if (editing) await studentsAPI.update(editing.id, payload)
      else          await studentsAPI.create(payload)
      toast.success(editing ? 'Student updated' : 'Student created')
      setOpen(false); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not save the student')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student and their login account?')) return
    try { await studentsAPI.delete(id); toast.success('Student deleted'); load() }
    catch (e) { toast.error(errorMessage(e, 'Delete failed')) }
  }

  const semColor = (s) => s <= 2 ? 'default' : s <= 4 ? 'info' : s <= 6 ? 'warning' : 'success'

  const columns = [
    { id: 'rollNumber', label: 'Roll No', minWidth: 110,
      render: r => <Typography sx={{ fontWeight: 600, fontSize: '0.85rem', fontFamily: 'monospace' }}>{r.rollNumber}</Typography> },
    { id: 'name', label: 'Student', minWidth: 180,
      render: r => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: '#EEF2FF', color: '#4F46E5', fontSize: '0.8rem', fontWeight: 700 }}>
            {r.firstName?.[0]}{r.lastName?.[0]}
          </Avatar>
          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.firstName} {r.lastName}</Typography>
            <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{r.email}</Typography>
          </Box>
        </Box>
      )},
    { id: 'departmentName', label: 'Department', minWidth: 160,
      render: r => <Typography sx={{ fontSize: '0.875rem' }}>{r.departmentName || '—'}</Typography> },
    { id: 'semester', label: 'Sem', minWidth: 70, align: 'center',
      render: r => <Chip label={`Sem ${r.semester}`} size="small" color={semColor(r.semester)}
        sx={{ fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'section', label: 'Sec', minWidth: 60,
      render: r => <Typography sx={{ fontSize: '0.875rem', color: '#6B7280' }}>{r.section || '—'}</Typography> },
    { id: 'phone', label: 'Phone', minWidth: 120,
      render: r => <Typography sx={{ fontSize: '0.8rem', color: '#6B7280' }}>{r.phone || '—'}</Typography> },
    { id: 'actions', label: 'Actions', minWidth: 100, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)}
            sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}>
            <Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)}
            sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}>
            <Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <Box className="page-fade-in">
      <PageHeader title="Students" subtitle={`${total} students enrolled`}
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Student</Button>} />

      <DataTable columns={columns} rows={rows} loading={loading} total={total}
        page={page} rowsPerPage={size} onPageChange={setPage} onRowsPerPageChange={v => { setSize(v); setPage(0) }}
        onSearch={v => { setSearch(v); setPage(0) }} initialSearch={urlQuery} searchPlaceholder="Search by name, roll number, email…" />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          {editing ? 'Edit Student' : 'Add New Student'}
        </DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={6}><TextField fullWidth label="First Name" value={form.firstName} onChange={set('firstName')} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Last Name"  value={form.lastName}  onChange={set('lastName')}  required /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Email"     value={form.email}     onChange={set('email')}     required type="email" /></Grid>
            <Grid item xs={12}><TextField fullWidth label={editing ? 'New Password (leave blank to keep)' : 'Password'} value={form.password} onChange={set('password')} type="password"
              autoComplete="new-password" helperText={editing ? 'At least 8 characters' : 'At least 8 characters. Leave blank to use the default password.'} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Phone" value={form.phone} onChange={set('phone')} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Roll Number" value={form.rollNumber} onChange={set('rollNumber')} required /></Grid>
            <Grid item xs={6}>
              <FormControl fullWidth required>
                <InputLabel>Department</InputLabel>
                <Select value={form.departmentId} onChange={set('departmentId')} label="Department">
                  {depts.map(d => <MenuItem key={d.id} value={d.id}>{d.departmentName}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={3}>
              <FormControl fullWidth required>
                <InputLabel>Semester</InputLabel>
                <Select value={form.semester} onChange={set('semester')} label="Semester">
                  {[1,2,3,4,5,6,7,8].map(s => <MenuItem key={s} value={s}>Sem {s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={3}><TextField fullWidth label="Section" value={form.section} onChange={set('section')} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Admission Year" value={form.admissionYear} onChange={set('admissionYear')} type="number" /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Guardian Name" value={form.guardianName} onChange={set('guardianName')} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Guardian Phone" value={form.guardianPhone} onChange={set('guardianPhone')} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
