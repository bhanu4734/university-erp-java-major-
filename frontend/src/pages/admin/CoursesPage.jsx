import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography } from '@mui/material'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { coursesAPI, departmentsAPI } from '../../services/api'

const EMPTY = { courseCode:'', courseName:'', credits:3, semester:1, departmentId:'', description:'' }

export default function CoursesPage() {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(10)
  const [search, setSearch]   = useState('')
  const [loading, setLoading] = useState(false)
  const [depts, setDepts]     = useState([])
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm]       = useState(EMPTY)
  const [saving, setSaving]   = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await coursesAPI.getAll({ page, size, search: search || undefined })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } finally { setLoading(false) }
  }, [page, size, search])

  useEffect(() => { load() }, [load])
  useEffect(() => { departmentsAPI.getAllList().then(r => setDepts(r.data.data || [])) }, [])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ courseCode: row.courseCode, courseName: row.courseName, credits: row.credits,
      semester: row.semester, departmentId: row.departmentId || '', description: row.description || '' })
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editing) await coursesAPI.update(editing.id, form)
      else          await coursesAPI.create(form)
      toast.success(editing ? 'Course updated' : 'Course created')
      setOpen(false); load()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this course?')) return
    try { await coursesAPI.delete(id); toast.success('Deactivated'); load() }
    catch { toast.error('Failed') }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const creditColor = (c) => c >= 4 ? '#4F46E5' : c >= 3 ? '#2563EB' : '#14B8A6'

  const columns = [
    { id: 'courseCode', label: 'Code', minWidth: 100,
      render: r => <Chip label={r.courseCode} size="small"
        sx={{ bgcolor: '#F1F5F9', color: '#374151', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.8rem' }} /> },
    { id: 'courseName', label: 'Course Name', minWidth: 220,
      render: r => <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.courseName}</Typography> },
    { id: 'departmentName', label: 'Department', minWidth: 160,
      render: r => <Typography sx={{ fontSize: '0.875rem', color: '#6B7280' }}>{r.departmentName || '—'}</Typography> },
    { id: 'semester', label: 'Sem', minWidth: 70, align: 'center',
      render: r => <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.semester ?? '—'}</Typography> },
    { id: 'credits', label: 'Credits', minWidth: 80, align: 'center',
      render: r => <Box sx={{ width: 28, height: 28, borderRadius: '8px',
        bgcolor: creditColor(r.credits) + '20', color: creditColor(r.credits),
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 700, fontSize: '0.85rem', mx: 'auto' }}>{r.credits}</Box> },
    { id: 'active', label: 'Status', minWidth: 90,
      render: r => <Chip label={r.active ? 'Active' : 'Inactive'} size="small"
        color={r.active ? 'success' : 'default'} sx={{ fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'actions', label: 'Actions', minWidth: 90, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)}
            sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}><Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)}
            sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}><Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  return (
    <Box className="page-fade-in">
      <PageHeader title="Courses" subtitle={`${total} courses`}
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Course</Button>} />

      <DataTable columns={columns} rows={rows} loading={loading} total={total}
        page={page} rowsPerPage={size} onPageChange={setPage}
        onRowsPerPageChange={v => { setSize(v); setPage(0) }}
        onSearch={v => { setSearch(v); setPage(0) }} searchPlaceholder="Search by code or name…" />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Course' : 'Add Course'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={5}><TextField fullWidth label="Course Code" value={form.courseCode} onChange={set('courseCode')} required disabled={!!editing} /></Grid>
            <Grid item xs={7}><TextField fullWidth label="Course Name" value={form.courseName} onChange={set('courseName')} required /></Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Department</InputLabel>
                <Select value={form.departmentId} onChange={set('departmentId')} label="Department">
                  {depts.map(d => <MenuItem key={d.id} value={d.id}>{d.departmentName}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={4}>
              <FormControl fullWidth>
                <InputLabel>Semester</InputLabel>
                <Select value={form.semester} onChange={set('semester')} label="Semester">
                  {[1,2,3,4,5,6,7,8].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={4}><TextField fullWidth label="Credits" value={form.credits} onChange={set('credits')} type="number" /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Description" value={form.description} onChange={set('description')} multiline rows={2} /></Grid>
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
