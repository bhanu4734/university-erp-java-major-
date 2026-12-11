import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography, Autocomplete, Tabs, Tab } from '@mui/material'
import { Plus, Pencil, Trash2, CheckCircle, Download, IndianRupee, Wifi, Building2, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import StatCard from '../../components/common/StatCard'
import PaymentsLedger, { METHOD_LABEL } from './PaymentsLedger'
import { feesAPI, studentsAPI, paymentsAPI } from '../../services/api'
import { downloadCsv } from '../../utils/csv'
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
  const [payMethod, setPayMethod] = useState('CASH')
  const [tab, setTab]         = useState(0)
  const [search, setSearch]   = useState('')
  const [summary, setSummary] = useState(null)
  const [exporting, setExporting] = useState(false)

  const loadSummary = useCallback(() => {
    paymentsAPI.summary().then(r => setSummary(r.data.data)).catch(() => {})
  }, [])
  useEffect(() => { loadSummary() }, [loadSummary])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await feesAPI.getAll({ page, size, status: statusFilter || undefined, search: search || undefined })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load fees'))
    } finally { setLoading(false) }
  }, [page, size, statusFilter, search])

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

  const openRecordPayment = (row) => { setPayFor(row); setReceipt(''); setPayMethod('CASH') }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const all = []
      for (let p = 0; p < 40; p++) {
        const { data } = await feesAPI.getAll({ page: p, size: 500, status: statusFilter || undefined, search: search || undefined })
        all.push(...(data.data.content || []))
        if (data.data.last) break
      }
      downloadCsv(`fees${statusFilter ? '-' + statusFilter.toLowerCase() : ''}-${new Date().toISOString().slice(0, 10)}.csv`, all, [
        { label: 'Student', value: r => r.studentName },
        { label: 'Roll number', value: r => r.rollNumber },
        { label: 'Department', value: r => r.department },
        { label: 'Semester', value: r => r.semester },
        { label: 'Fee type', value: r => r.feeType },
        { label: 'Amount (INR)', value: r => r.amount },
        { label: 'Paid (INR)', value: r => r.paidAmount ?? 0 },
        { label: 'Balance (INR)', value: r => r.balance },
        { label: 'Due date', value: r => r.dueDate },
        { label: 'Status', value: r => r.paymentStatus },
        { label: 'Paid on', value: r => r.paymentDate },
        { label: 'Paid via', value: r => r.lastPaymentChannel ? `${r.lastPaymentChannel} ${METHOD_LABEL[r.lastPaymentMethod] || ''}` : '' },
        { label: 'Receipt no.', value: r => r.transactionId },
      ])
      toast.success(`Exported ${all.length} fee records`)
    } catch (e) { toast.error(errorMessage(e, 'Export failed')) }
    finally { setExporting(false) }
  }

  const handleRecordPayment = async () => {
    setSaving(true)
    try {
      const { data } = await feesAPI.markPaid(payFor.id, receipt.trim() || undefined, payMethod)
      toast.success(`Payment recorded. Receipt ${data.data.transactionId}`)
      setPayFor(null); load(); loadSummary()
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
    { id: 'transactionId', label: 'Receipt', minWidth: 190,
      render: r => r.paymentDate
        ? <Box><Typography sx={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>{r.transactionId || '—'}</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.3 }}>
              <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF' }}>{formatDate(r.paymentDate)}</Typography>
              {r.lastPaymentChannel && <Chip size="small"
                label={`${r.lastPaymentChannel === 'ONLINE' ? 'Online' : 'Office'} · ${METHOD_LABEL[r.lastPaymentMethod] || ''}`}
                sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700,
                  bgcolor: r.lastPaymentChannel === 'ONLINE' ? '#EEF2FF' : '#F1F5F9',
                  color: r.lastPaymentChannel === 'ONLINE' ? '#4F46E5' : '#475569' }} />}
            </Box></Box>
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
      <PageHeader title="Fee Management" subtitle="Fees, online payments and collections in one place"
        actions={tab === 0 &&
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button variant="outlined" startIcon={<Download size={16} />} onClick={exportCsv} disabled={exporting}>
              {exporting ? 'Exporting…' : 'Export CSV'}
            </Button>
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

      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid item xs={12} sm={6} md={3}><StatCard title="Collected Today" value={formatCurrency(summary?.collectedToday)}
          icon={IndianRupee} color="#10B981" bgColor="#D1FAE5" loading={!summary} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard title="This Month" value={formatCurrency(summary?.collectedThisMonth)}
          subtitle={`${summary?.successfulThisMonth ?? 0} payments`} icon={IndianRupee} color="#2563EB" bgColor="#DBEAFE" loading={!summary} delay={0.05} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard title="Online This Month" value={formatCurrency(summary?.onlineThisMonth)}
          subtitle={`${formatCurrency(summary?.officeThisMonth)} at the office`} icon={Wifi} color="#4F46E5" bgColor="#EDE9FE" loading={!summary} delay={0.1} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard title="Failed Attempts" value={String(summary?.failedThisMonth ?? 0)}
          subtitle="this month" icon={AlertTriangle} color="#F59E0B" bgColor="#FEF3C7" loading={!summary} delay={0.15} /></Grid>
      </Grid>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, minHeight: 40,
        '& .MuiTab-root': { minHeight: 40, textTransform: 'none', fontWeight: 600, fontSize: '0.9rem' } }}>
        <Tab icon={<Building2 size={15} />} iconPosition="start" label="Fee records" />
        <Tab icon={<Wifi size={15} />} iconPosition="start" label="Payments ledger" />
      </Tabs>

      {tab === 0
        ? <DataTable columns={columns} rows={rows} loading={loading} total={total}
            page={page} rowsPerPage={size} onPageChange={setPage}
            onRowsPerPageChange={v => { setSize(v); setPage(0) }}
            onSearch={v => { setSearch(v); setPage(0) }} searchPlaceholder="Search student, roll no. or receipt…" />
        : <PaymentsLedger onChange={loadSummary} />}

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
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Paid by</InputLabel>
              <Select value={payMethod} label="Paid by" onChange={e => setPayMethod(e.target.value)}>
                {['CASH', 'CHEQUE', 'BANK_TRANSFER', 'UPI', 'CARD'].map(m => <MenuItem key={m} value={m}>{METHOD_LABEL[m]}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField fullWidth autoFocus label="Receipt / Transaction No." value={receipt}
              onChange={e => setReceipt(e.target.value)} inputProps={{ maxLength: 100 }}
              helperText="Leave blank to generate a receipt number automatically" />
            <Typography sx={{ fontSize: '0.78rem', color: '#9CA3AF', mt: 1.5 }}>
              The remaining balance of {formatCurrency((payFor.amount || 0) - (payFor.paidAmount || 0))} is recorded as paid today
              and added to the payments ledger. To record a part payment, edit the fee and choose PARTIAL.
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
