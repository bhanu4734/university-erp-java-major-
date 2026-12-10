import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography, Autocomplete } from '@mui/material'
import { Plus, Pencil, Trash2, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { feesAPI, studentsAPI } from '../../services/api'
import { cleanPayload, errorMessage, formatCurrency, formatDate, todayLocal } from '../../utils/helpers'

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
  const [payFor, setPayFor]   = useState(null)   // fee being recorded as paid
  const [receipt, setReceipt] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await feesAPI.getAll({ page, size, status: statusFilter || undefined })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load fees'))
    } finally { setLoading(false) }
  }, [page, size, statusFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    studentsAPI.getAll({ size: 500, sortBy: 'rollNumber' })
      .then(r => setStudents(r.data.data.content || []))
      .catch(() => toast.error('Could not load students'))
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
    if (!form.studentId || !form.amount || !form.dueDate) {
      toast.error('Student, amount and due date are required'); return
    }
    const hasPayment = form.paymentStatus === 'PAID' || form.paymentStatus === 'PARTIAL'
    const payload = cleanPayload({
      ...form,
      amount: Number(form.amount),
      semester: Number(form.semester),
      paidAmount: hasPayment && form.paidAmount !== '' ? Number(form.paidAmount) : null,
      paymentDate: hasPayment ? form.paymentDate : null,
      transactionId: hasPayment ? form.transactionId : null,
    })
    setSaving(true)
    try {
      if (editing) await feesAPI.update(editing.id, payload)
      else          await feesAPI.create(payload)
      toast.success(editing ? 'Fee updated' : 'Fee record created')
      setOpen(false); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not save the fee')) }
    finally { setSaving(false) }
  }

  const openRecordPayment = (row) => { setPayFor(row); setReceipt('') }

  const handleRecordPayment = async () => {
    setSaving(true)
    try {
      const { data } = await feesAPI.markPaid(payFor.id, receipt.trim() || undefined)
      toast.success(`Payment recorded. Receipt ${data.data.transactionId}`)
      setPayFor(null); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not record the payment')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this fee record? This cannot be undone.')) return
    try { await feesAPI.delete(id); toast.success('Fee record deleted'); load() }
    catch (e) { toast.error(errorMessage(e, 'Could not delete the fee')) }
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
      render: r => <Box><Typography sx={{ fontWeight: 700, color: '#111827' }}>{formatCurrency(r.amount)}</Typography>
        {r.paymentStatus === 'PARTIAL' && <Typography sx={{ fontSize: '0.72rem', color: '#4F46E5' }}>
          Paid {formatCurrency(r.paidAmount)}</Typography>}</Box> },
    { id: 'dueDate', label: 'Due Date', minWidth: 110,
      render: r => <Typography sx={{ fontSize: '0.85rem', color: '#6B7280' }}>{formatDate(r.dueDate)}</Typography> },
    { id: 'paymentStatus', label: 'Status', minWidth: 100,
      render: r => <Chip label={r.paymentStatus} size="small" color={STATUS_COLORS[r.paymentStatus] || 'default'}
        sx={{ fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'transactionId', label: 'Receipt', minWidth: 150,
      render: r => r.paymentDate
        ? <Box><Typography sx={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>{r.transactionId || '—'}</Typography>
            <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF' }}>{formatDate(r.paymentDate)}</Typography></Box>
        : <Typography sx={{ color: '#9CA3AF' }}>—</Typography> },
    { id: 'actions', label: 'Actions', minWidth: 120, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          {r.paymentStatus !== 'PAID' && r.paymentStatus !== 'WAIVED' && (
            <Tooltip title="Record full payment"><IconButton size="small" onClick={() => openRecordPayment(r)}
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
              <Autocomplete
                options={students}
                disabled={!!editing}
                value={students.find(s => s.id === form.studentId) || null}
                onChange={(_, s) => setForm(f => ({ ...f, studentId: s ? s.id : '' }))}
                getOptionLabel={s => `${s.firstName} ${s.lastName} (${s.rollNumber})`}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                renderInput={params => <TextField {...params} label="Student" required />}
              />
            </Grid>
            <Grid item xs={4}>
              <FormControl fullWidth required>
                <InputLabel>Semester</InputLabel>
                <Select value={form.semester} onChange={set('semester')} label="Semester">
                  {[1,2,3,4,5,6,7,8].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={4}><TextField fullWidth label="Amount (₹)" value={form.amount} onChange={set('amount')} type="number" required inputProps={{ min: 1 }} /></Grid>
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
            {(form.paymentStatus === 'PAID' || form.paymentStatus === 'PARTIAL') && <>
              <Grid item xs={6}><TextField fullWidth label="Paid Amount (₹)" value={form.paidAmount} onChange={set('paidAmount')} type="number"
                required={form.paymentStatus === 'PARTIAL'} inputProps={{ min: 0 }}
                helperText={form.paymentStatus === 'PAID' ? 'Blank = full amount' : 'Less than the fee amount'} /></Grid>
              <Grid item xs={6}><TextField fullWidth label="Payment Date" value={form.paymentDate} onChange={set('paymentDate')} type="date"
                InputLabelProps={{ shrink: true }} inputProps={{ max: todayLocal() }} helperText="Blank = today" /></Grid>
              <Grid item xs={12}><TextField fullWidth label="Receipt / Transaction No." value={form.transactionId} onChange={set('transactionId')} /></Grid>
            </>}
            <Grid item xs={12}><TextField fullWidth label="Remarks" value={form.remarks} onChange={set('remarks')} multiline rows={2} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : editing ? 'Update' : 'Create'}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!payFor} onClose={() => !saving && setPayFor(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Record Payment</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          {payFor && <>
            <Typography sx={{ fontSize: '0.9rem', mb: 0.5 }}>
              <b>{payFor.studentName}</b> ({payFor.rollNumber})
            </Typography>
            <Typography sx={{ fontSize: '0.85rem', color: '#6B7280', mb: 2 }}>
              Semester {payFor.semester} · {payFor.feeType || 'Fee'} · {formatCurrency(payFor.amount)}
            </Typography>
            <TextField fullWidth autoFocus label="Receipt / Transaction No." value={receipt}
              onChange={e => setReceipt(e.target.value)} inputProps={{ maxLength: 100 }}
              helperText="Leave blank to generate a receipt number automatically" />
            <Typography sx={{ fontSize: '0.78rem', color: '#9CA3AF', mt: 1.5 }}>
              The full amount is recorded as paid today. To record a part payment, edit the fee and choose PARTIAL.
            </Typography>
          </>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setPayFor(null)} disabled={saving} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleRecordPayment} disabled={saving}>
            {saving ? 'Saving…' : 'Confirm Payment'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
