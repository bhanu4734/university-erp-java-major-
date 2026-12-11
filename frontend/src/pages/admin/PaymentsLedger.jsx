import { useCallback, useEffect, useState } from 'react'
import { Box, Chip, Typography, FormControl, InputLabel, Select, MenuItem, IconButton, Tooltip, Button } from '@mui/material'
import { Printer, Download, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import DataTable from '../../components/common/DataTable'
import { paymentsAPI } from '../../services/api'
import { errorMessage, formatCurrency } from '../../utils/helpers'
import { openReceipt } from '../../utils/receipt'
import { downloadCsv } from '../../utils/csv'

export const METHOD_LABEL = { UPI: 'UPI', CARD: 'Card', NET_BANKING: 'Net banking', CASH: 'Cash',
  CHEQUE: 'Cheque', BANK_TRANSFER: 'Bank transfer' }

const fetchAll = async (params) => {
  const rows = []
  for (let page = 0; page < 40; page++) {
    const { data } = await paymentsAPI.getAll({ ...params, page, size: 500 })
    rows.push(...(data.data.content || []))
    if (data.data.last) break
  }
  return rows
}

/** Every payment (online and at the office), newest first. Refreshes itself every 20 seconds. */
export default function PaymentsLedger({ onChange }) {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(10)
  const [loading, setLoading] = useState(false)
  const [search, setSearch]   = useState('')
  const [channel, setChannel] = useState('')
  const [method, setMethod]   = useState('')
  const [status, setStatus]   = useState('')
  const [exporting, setExporting] = useState(false)

  const params = { search: search || undefined, channel: channel || undefined,
    method: method || undefined, status: status || undefined }

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true)
    try {
      const { data } = await paymentsAPI.getAll({ ...params, page, size })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } catch (e) {
      if (!quiet) toast.error(errorMessage(e, 'Could not load payments'))
    } finally { if (!quiet) setLoading(false) }
  }, [page, size, search, channel, method, status]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])
  // Live: new student payments show up without a refresh
  useEffect(() => {
    const t = setInterval(() => { load(true); onChange?.() }, 20000)
    return () => clearInterval(t)
  }, [load, onChange])

  const exportCsv = async () => {
    setExporting(true)
    try {
      const all = await fetchAll(params)
      downloadCsv(`payments-${new Date().toISOString().slice(0, 10)}.csv`, all, [
        { label: 'Date & time', value: r => new Date(r.paidAt).toLocaleString('en-IN') },
        { label: 'Transaction no.', value: r => r.transactionRef },
        { label: 'Student', value: r => r.studentName },
        { label: 'Roll number', value: r => r.rollNumber },
        { label: 'Department', value: r => r.department },
        { label: 'Fee', value: r => `${r.feeType} (Sem ${r.semester})` },
        { label: 'Amount (INR)', value: r => r.amount },
        { label: 'Method', value: r => METHOD_LABEL[r.method] || r.method },
        { label: 'Channel', value: r => r.channel },
        { label: 'Status', value: r => r.status },
        { label: 'Payer details', value: r => r.payerDetail },
        { label: 'Failure reason', value: r => r.failureReason },
      ])
      toast.success(`Exported ${all.length} payments`)
    } catch (e) { toast.error(errorMessage(e, 'Export failed')) }
    finally { setExporting(false) }
  }

  const filter = (label, value, setter, options) => (
    <FormControl size="small" sx={{ minWidth: 130 }}>
      <InputLabel>{label}</InputLabel>
      <Select value={value} label={label} onChange={e => { setter(e.target.value); setPage(0) }} sx={{ borderRadius: '10px' }}>
        <MenuItem value="">All</MenuItem>
        {options.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
      </Select>
    </FormControl>
  )

  const columns = [
    { id: 'paidAt', label: 'Date & time', minWidth: 150,
      render: r => <Box>
        <Typography sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
          {new Date(r.paidAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</Typography>
        <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF' }}>
          {new Date(r.paidAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</Typography>
      </Box> },
    { id: 'student', label: 'Student', minWidth: 170,
      render: r => <Box><Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.studentName}</Typography>
        <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF' }}>{r.rollNumber} · {r.department}</Typography></Box> },
    { id: 'fee', label: 'Fee', minWidth: 150,
      render: r => <Typography sx={{ fontSize: '0.82rem', color: '#475569' }}>{r.feeType} · Sem {r.semester}</Typography> },
    { id: 'amount', label: 'Amount', minWidth: 100, align: 'right',
      render: r => <Typography sx={{ fontWeight: 700, color: r.status === 'SUCCESS' ? '#0F172A' : '#94A3B8',
        textDecoration: r.status === 'SUCCESS' ? 'none' : 'line-through' }}>{formatCurrency(r.amount)}</Typography> },
    { id: 'method', label: 'Method', minWidth: 170,
      render: r => <Box>
        <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
          <Chip size="small" label={r.channel === 'ONLINE' ? 'Online' : 'Office'}
            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700,
              bgcolor: r.channel === 'ONLINE' ? '#EEF2FF' : '#F1F5F9', color: r.channel === 'ONLINE' ? '#4F46E5' : '#475569' }} />
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 600 }}>{METHOD_LABEL[r.method] || r.method}</Typography>
        </Box>
        <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', mt: 0.3 }}>{r.payerDetail}</Typography>
      </Box> },
    { id: 'status', label: 'Status', minWidth: 110,
      render: r => <Tooltip title={r.failureReason || ''} disableHoverListener={!r.failureReason}>
        <Chip size="small" label={r.status === 'SUCCESS' ? 'Success' : 'Failed'}
          color={r.status === 'SUCCESS' ? 'success' : 'error'} variant={r.status === 'SUCCESS' ? 'filled' : 'outlined'}
          sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
      </Tooltip> },
    { id: 'ref', label: 'Transaction no.', minWidth: 170,
      render: r => <Typography sx={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>{r.transactionRef}</Typography> },
    { id: 'actions', label: '', minWidth: 50, align: 'center',
      render: r => <Tooltip title="Receipt"><IconButton size="small"
        onClick={() => { if (!openReceipt(r)) toast.error('Allow pop-ups to open the receipt') }}>
        <Printer size={15} /></IconButton></Tooltip> },
  ]

  return (
    <DataTable columns={columns} rows={rows} loading={loading} total={total}
      page={page} rowsPerPage={size} onPageChange={setPage}
      onRowsPerPageChange={v => { setSize(v); setPage(0) }}
      onSearch={v => { setSearch(v); setPage(0) }} searchPlaceholder="Search student, roll no. or transaction…"
      emptyMessage="No payments match these filters"
      actions={<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        {filter('Channel', channel, setChannel, [['ONLINE', 'Online'], ['OFFICE', 'Office']])}
        {filter('Method', method, setMethod, Object.entries(METHOD_LABEL))}
        {filter('Status', status, setStatus, [['SUCCESS', 'Success'], ['FAILED', 'Failed']])}
        <Tooltip title="Refresh"><IconButton onClick={() => load()}><RefreshCw size={16} /></IconButton></Tooltip>
        <Button variant="outlined" size="small" startIcon={<Download size={15} />} onClick={exportCsv} disabled={exporting}
          sx={{ borderRadius: '10px' }}>{exporting ? 'Exporting…' : 'Export CSV'}</Button>
      </Box>} />
  )
}
