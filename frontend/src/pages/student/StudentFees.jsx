import { useEffect, useMemo, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid, Alert, Button, Tooltip } from '@mui/material'
import { IndianRupee, CheckCircle, AlertTriangle, Printer, Info } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { feesAPI } from '../../services/api'
import { errorMessage, formatCurrency, formatDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

const S_COLOR = { PAID: '#059669', PENDING: '#D97706', OVERDUE: '#DC2626', PARTIAL: '#4F46E5', WAIVED: '#6B7280' }
const S_BG    = { PAID: '#D1FAE5', PENDING: '#FEF3C7', OVERDUE: '#FEE2E2', PARTIAL: '#EDE9FE', WAIVED: '#F1F5F9' }
const S_LABEL = { PAID: 'Paid', PENDING: 'Due', OVERDUE: 'Overdue', PARTIAL: 'Partly paid', WAIVED: 'Waived' }

/** Amount the student has paid towards a fee. */
const paidOf = (f) => {
  if (f.paymentStatus === 'PAID') return f.paidAmount ?? f.amount ?? 0
  if (f.paymentStatus === 'PARTIAL') return f.paidAmount ?? 0
  return 0
}
/** Amount still outstanding on a fee. */
const balanceOf = (f) => (f.paymentStatus === 'WAIVED' ? 0 : Math.max((f.amount ?? 0) - paidOf(f), 0))

const COLS = '0.7fr 1.3fr 1fr 1fr 1fr 1.1fr 1fr 1.6fr'

export default function StudentFees() {
  const [fees, setFees]       = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    feesAPI.getMy()
      .then(r => setFees(r.data.data || []))
      .catch(err => toast.error(errorMessage(err, 'Could not load your fee statement')))
      .finally(() => setLoading(false))
  }, [])

  // Latest semester first, then by due date
  const sorted = useMemo(() => [...fees].sort((a, b) =>
    (b.semester - a.semester) || String(a.dueDate).localeCompare(String(b.dueDate))), [fees])

  const totals = useMemo(() => {
    const billed = fees.filter(f => f.paymentStatus !== 'WAIVED').reduce((s, f) => s + (f.amount || 0), 0)
    const paid = fees.reduce((s, f) => s + paidOf(f), 0)
    const outstanding = fees.reduce((s, f) => s + balanceOf(f), 0)
    const overdue = fees.filter(f => f.paymentStatus === 'OVERDUE').reduce((s, f) => s + balanceOf(f), 0)
    return { billed, paid, outstanding, overdue }
  }, [fees])

  return (
    <Box className="page-fade-in">
      <PageHeader title="Fee Statement" subtitle="Your fee dues, payments and receipts"
        actions={fees.length > 0 && (
          <Button variant="outlined" startIcon={<Printer size={16} />} onClick={() => window.print()}>
            Print statement
          </Button>
        )} />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}><StatCard title="Total Billed" value={formatCurrency(totals.billed)} icon={IndianRupee} color="#2563EB" bgColor="#DBEAFE" loading={loading} /></Grid>
        <Grid item xs={12} sm={4}><StatCard title="Paid" value={formatCurrency(totals.paid)} icon={CheckCircle} color="#10B981" bgColor="#D1FAE5" loading={loading} /></Grid>
        <Grid item xs={12} sm={4}><StatCard title="Outstanding" value={formatCurrency(totals.outstanding)}
          subtitle={totals.overdue > 0 ? `${formatCurrency(totals.overdue)} overdue` : undefined}
          icon={AlertTriangle} color={totals.outstanding > 0 ? '#EF4444' : '#10B981'}
          bgColor={totals.outstanding > 0 ? '#FEE2E2' : '#D1FAE5'} loading={loading} /></Grid>
      </Grid>

      {!loading && totals.outstanding > 0 && (
        <Alert severity={totals.overdue > 0 ? 'error' : 'warning'} icon={<Info size={18} />} sx={{ mb: 3, borderRadius: '12px' }}>
          {totals.overdue > 0
            ? 'Some of your fees are past their due date. Late fees may apply. '
            : 'You have fees due. '}
          Pay at the university Accounts Office or through the official bank challan. Your
          payment appears here with a receipt number once the Accounts Office records it.
        </Alert>
      )}

      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 6 }}><CircularProgress /></Box>
        : sorted.length === 0
        ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 6 }}>No fee records yet</Typography>
        : (
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflowX: 'auto', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Box sx={{ minWidth: 900 }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: COLS, gap: 1,
                px: 2.5, py: 1.5, bgcolor: '#F8FAFC', borderBottom: '1px solid #E5E7EB' }}>
                {['Sem', 'Fee Type', 'Amount', 'Paid', 'Balance', 'Due Date', 'Status', 'Receipt / Paid On'].map(h => (
                  <Typography key={h} sx={{ fontSize: '0.72rem', fontWeight: 600, color: '#6B7280',
                    textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</Typography>
                ))}
              </Box>
              {sorted.map((f, i) => {
                const balance = balanceOf(f)
                return (
                  <Box key={f.id} sx={{ display: 'grid', gridTemplateColumns: COLS, gap: 1,
                    px: 2.5, py: 1.8, alignItems: 'center',
                    borderBottom: i < sorted.length - 1 ? '1px solid #F1F5F9' : 'none',
                    '&:hover': { bgcolor: '#FAFAFA' } }}>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{f.semester}</Typography>
                    <Tooltip title={f.remarks || ''} disableHoverListener={!f.remarks}>
                      <Typography sx={{ fontSize: '0.875rem', color: '#374151' }}>{f.feeType || 'Tuition Fee'}</Typography>
                    </Tooltip>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.875rem' }}>{formatCurrency(f.amount)}</Typography>
                    <Typography sx={{ fontSize: '0.875rem', color: '#059669' }}>{formatCurrency(paidOf(f))}</Typography>
                    <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: balance > 0 ? '#DC2626' : '#6B7280' }}>
                      {formatCurrency(balance)}
                    </Typography>
                    <Typography sx={{ fontSize: '0.875rem', color: '#6B7280' }}>{formatDate(f.dueDate)}</Typography>
                    <Chip label={S_LABEL[f.paymentStatus] || f.paymentStatus} size="small"
                      sx={{ bgcolor: S_BG[f.paymentStatus], color: S_COLOR[f.paymentStatus],
                        fontWeight: 600, fontSize: '0.72rem', width: 'fit-content' }} />
                    <Box>
                      {f.paymentDate ? (
                        <>
                          <Typography sx={{ fontSize: '0.8rem', fontFamily: 'monospace', color: '#111827' }}>
                            {f.transactionId || '—'}
                          </Typography>
                          <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{formatDate(f.paymentDate)}</Typography>
                        </>
                      ) : <Typography sx={{ fontSize: '0.8rem', color: '#9CA3AF' }}>—</Typography>}
                    </Box>
                  </Box>
                )
              })}
            </Box>
          </Card>
        )}
    </Box>
  )
}
