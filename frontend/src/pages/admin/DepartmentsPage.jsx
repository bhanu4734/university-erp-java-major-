import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Chip, IconButton, Tooltip, Typography } from '@mui/material'
import { Plus, Pencil, Trash2, Building2, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { departmentsAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'

const EMPTY = { departmentName: '', description: '' }

export default function DepartmentsPage() {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(10)
  const [search, setSearch]   = useState('')
  const [loading, setLoading] = useState(false)
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm]       = useState(EMPTY)
  const [saving, setSaving]   = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await departmentsAPI.getAll({ page, size, search: search || undefined })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load data'))
    } finally { setLoading(false) }
  }, [page, size, search])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ departmentName: row.departmentName, description: row.description || '' })
    setOpen(true)
  }

  const handleSave = async () => {
    if (!form.departmentName.trim()) { toast.error('Department name is required'); return }
    const payload = { departmentName: form.departmentName.trim(), description: form.description.trim() || null }
    setSaving(true)
    try {
      if (editing) await departmentsAPI.update(editing.id, payload)
      else          await departmentsAPI.create(payload)
      toast.success(editing ? 'Department updated' : 'Department created')
      setOpen(false); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not save the department')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this department?')) return
    try { await departmentsAPI.delete(id); toast.success('Department deactivated'); load() }
    catch (e) { toast.error(errorMessage(e, 'Could not deactivate the department')) }
  }

  const handleReactivate = async (row) => {
    try {
      await departmentsAPI.update(row.id, { departmentName: row.departmentName, description: row.description, active: true })
      toast.success('Department reactivated'); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not reactivate the department')) }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const columns = [
    { id: 'departmentName', label: 'Department Name', minWidth: 200,
      render: r => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: '#EEF2FF',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
            <Building2 size={16} />
          </Box>
          <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.departmentName}</Typography>
        </Box>
      )},
    { id: 'description', label: 'Description', minWidth: 240,
      render: r => <Typography sx={{ fontSize: '0.85rem', color: '#6B7280',
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 240 }}>
        {r.description || '—'}
      </Typography> },
    { id: 'studentCount', label: 'Students', minWidth: 90, align: 'center',
      render: r => <Chip label={r.studentCount ?? 0} size="small"
        sx={{ bgcolor: '#DBEAFE', color: '#2563EB', fontWeight: 700, fontSize: '0.8rem' }} /> },
    { id: 'facultyCount', label: 'Faculty', minWidth: 80, align: 'center',
      render: r => <Chip label={r.facultyCount ?? 0} size="small"
        sx={{ bgcolor: '#EDE9FE', color: '#4F46E5', fontWeight: 700, fontSize: '0.8rem' }} /> },
    { id: 'active', label: 'Status', minWidth: 90,
      render: r => <Chip label={r.active ? 'Active' : 'Inactive'} size="small"
        color={r.active ? 'success' : 'default'}
        sx={{ fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'actions', label: 'Actions', minWidth: 90, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)}
            sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}><Pencil size={15} /></IconButton></Tooltip>
          {r.active
            ? <Tooltip title="Deactivate"><IconButton size="small" onClick={() => handleDelete(r.id)}
                sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}><Trash2 size={15} /></IconButton></Tooltip>
            : <Tooltip title="Reactivate"><IconButton size="small" onClick={() => handleReactivate(r)}
                sx={{ color: '#10B981', '&:hover': { bgcolor: '#D1FAE5' } }}><RotateCcw size={15} /></IconButton></Tooltip>}
        </Box>
      )},
  ]

  return (
    <Box className="page-fade-in">
      <PageHeader title="Departments" subtitle={`${total} departments`}
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Department</Button>} />

      <DataTable columns={columns} rows={rows} loading={loading} total={total}
        page={page} rowsPerPage={size} onPageChange={setPage}
        onRowsPerPageChange={v => { setSize(v); setPage(0) }}
        onSearch={v => { setSearch(v); setPage(0) }} searchPlaceholder="Search departments…" />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Department' : 'Add Department'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField fullWidth label="Department Name" value={form.departmentName}
                onChange={set('departmentName')} required />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Description" value={form.description}
                onChange={set('description')} multiline rows={3} />
            </Grid>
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
