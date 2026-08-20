import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography, Card, CardContent } from '@mui/material'
import { Plus, Pencil, Trash2, CheckCircle, DollarSign } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import StatCard   from '../../components/common/StatCard'
import { feesAPI, studentsAPI } from '../../services/api'

const STATUS_COLORS = { PAID: 'success', PENDING: 'warning', OVERDUE: 'error', PARTIAL: 'info', WAIVED: 'default' }
const EMPTY = { studentId:'', semester:1, amount:'', dueDate:'', feeType:'Tuition Fee',
  paymentStatus:'PENDING', paidAmount:'', paymentDate:'', transactionId:'', remarks:'' }

export default function FeeManagementPage() {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(10)
  const [loading, setLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm]       = useState(EMPTY)
  const [saving, setSaving]   = useState(false)
  const [students, setStudents] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await feesAPI.getAll({ page, size, status: statusFilter || undefined })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } finally { setLoading(false) }
  }, [page, size, statusFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    studentsAPI.getAll({ size: 200 }).then(r => setStudents(r.data.data.content || []))
  }, [])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ studentId: row.studentId, semester: row.semester, amount: row.amount,
      dueDate: row.dueDate, feeType: row.feeType || '', paymentStatus: row.paymentStatus,
      paidAmount: row.paidAmount || '', paymentDate: row.paymentDate || '',
      transactionId: row.transactionId || '', remarks: row.remarks || '' })
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editing) await feesAPI.update(editing.id, form)
      else          await feesAPI.create(form)
      toast.success(editing ? 'Fee updated' : 'Fee record created')
      setOpen(false); load()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleMarkPaid = async (id) => {
    const txn = window.prompt('Enter transaction ID (optional):')
    if (txn === null) return
    try { await feesAPI.markPaid(id, txn); toast.success('Marked as paid'); load() }
    catch { toast.error('Failed') }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this fee record?')) return
    try { await feesAPI.delete(id); toast.success('Deleted'); load() }
    catch { toast.error('Failed') }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const columns = [
    { id: 'studentName', label: 'Student', minWidth: 180,
      render: r => <Box><Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.studentName}</Typography>
        <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{r.rollNumber}</Typography></Box> },
    { id: 'semester', label: 'Sem', minWidth: 60, align: 'center',
      render: r => <Typography sx={{ fontWeight: 600 }}>{r.semester}</Typography> },
    { id: 'feeType', label: 'Type', minWidth: 120,
      render: r => <Typography sx={{ fontSize: '0.85rem', color: '#6B7280' }}>{r.feeType || '—'}</Typography> },
    { id: 'amount', label: 'Amount', minWidth: 110,
      render: r => <Typography sx={{ fontWeight: 700, color: '#111827' }}>₹{r.amount?.toLocaleString('en-IN')}</Typography> },
    { id: 'dueDate', label: 'Due Date', minWidth: 110,
      render: r => <Typography sx={{ fontSize: '0.85rem', color: '#6B7280' }}>{r.dueDate}</Typography> },
    { id: 'paymentStatus', label: 'Status', minWidth: 100,
      render: r => <Chip label={r.paymentStatus} size="small" color={STATUS_COLORS[r.paymentStatus] || 'default'}
        sx={{ fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'actions', label: 'Actions', minWidth: 120, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          {r.paymentStatus !== 'PAID' && (
            <Tooltip title="Mark Paid"><IconButton size="small" onClick={() => handleMarkPaid(r.id)}
              sx={{ color: '#10B981', '&:hover': { bgcolor: '#D1FAE5' } }}><CheckCircle size={15} /></IconButton></Tooltip>
          )}
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)}
            sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}><Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)}
            sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}><Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  return (
    <Box className="page-fade-in">
      <PageHeader title="Fee Management" subtitle="Track and manage student fees"
        actions={
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel>Filter Status</InputLabel>
              <Select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(0) }} label="Filter Status"
                sx={{ borderRadius: '10px' }}>
                <MenuItem value="">All</MenuItem>
                {['PENDING','PAID','OVERDUE','PARTIAL','WAIVED'].map(s =>
                  <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Fee</Button>
          </Box>
        } />

      <DataTable columns={columns} rows={rows} loading={loading} total={total}
        page={page} rowsPerPage={size} onPageChange={setPage}
        onRowsPerPageChange={v => { setSize(v); setPage(0) }} />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Fee' : 'Add Fee Record'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Student</InputLabel>
                <Select value={form.studentId} onChange={set('studentId')} label="Student" disabled={!!editing}>
                  {students.map(s => <MenuItem key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.rollNumber})</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={4}>
              <FormControl fullWidth required>
                <InputLabel>Semester</InputLabel>
                <Select value={form.semester} onChange={set('semester')} label="Semester">
                  {[1,2,3,4,5,6,7,8].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={4}><TextField fullWidth label="Amount (₹)" value={form.amount} onChange={set('amount')} type="number" required /></Grid>
            <Grid item xs={4}><TextField fullWidth label="Due Date" value={form.dueDate} onChange={set('dueDate')} type="date" InputLabelProps={{ shrink: true }} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Fee Type" value={form.feeType} onChange={set('feeType')} /></Grid>
            <Grid item xs={6}>
              <FormControl fullWidth>
                <InputLabel>Payment Status</InputLabel>
                <Select value={form.paymentStatus} onChange={set('paymentStatus')} label="Payment Status">
                  {['PENDING','PAID','OVERDUE','PARTIAL','WAIVED'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            {form.paymentStatus === 'PAID' && <>
              <Grid item xs={6}><TextField fullWidth label="Paid Amount" value={form.paidAmount} onChange={set('paidAmount')} type="number" /></Grid>
              <Grid item xs={6}><TextField fullWidth label="Payment Date" value={form.paymentDate} onChange={set('paymentDate')} type="date" InputLabelProps={{ shrink: true }} /></Grid>
              <Grid item xs={12}><TextField fullWidth label="Transaction ID" value={form.transactionId} onChange={set('transactionId')} /></Grid>
            </>}
            <Grid item xs={12}><TextField fullWidth label="Remarks" value={form.remarks} onChange={set('remarks')} multiline rows={2} /></Grid>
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
