import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid, Button } from '@mui/material'
import { DollarSign, CheckCircle, AlertTriangle } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { feesAPI, studentsAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const S_COLOR = { PAID:'#10B981',PENDING:'#F59E0B',OVERDUE:'#EF4444',PARTIAL:'#4F46E5',WAIVED:'#6B7280' }
const S_BG    = { PAID:'#D1FAE5',PENDING:'#FEF3C7',OVERDUE:'#FEE2E2',PARTIAL:'#EDE9FE',WAIVED:'#F1F5F9' }

export default function StudentFees() {
  const { user } = useAuth()
  const [fees, setFees]       = useState([])
  const [loading, setLoading] = useState(true)

  const fetchFees = () => {
    if (!user?.userId) return
    setLoading(true)
    studentsAPI.getByUser(user.userId)
      .then(r => {
        const student = r.data?.data
        if (student?.id) {
          return feesAPI.getByStudent(student.id)
        }
        return { data: { data: [] } }
      })
      .then(r => setFees(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchFees()
  }, [user])

  const handlePay = async (feeId) => {
    try {
      const txnId = 'TXN-' + Math.floor(100000 + Math.random() * 900000)
      await feesAPI.markPaid(feeId, txnId)
      toast.success('Payment successful!')
      fetchFees()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed')
    }
  }

  const total   = fees.reduce((s, f) => s + (f.amount || 0), 0)
  const paid    = fees.filter(f => f.paymentStatus === 'PAID').reduce((s, f) => s + (f.paidAmount || f.amount || 0), 0)
  const pending = fees.filter(f => f.paymentStatus === 'PENDING' || f.paymentStatus === 'OVERDUE')
                      .reduce((s, f) => s + (f.amount || 0), 0)

  return (
    <Box className="page-fade-in">
      <PageHeader title="Fee Details" subtitle="Your fee payment history and dues" />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}><StatCard title="Total Fees" value={`₹${total.toLocaleString('en-IN')}`} icon={DollarSign} color="#2563EB" bgColor="#DBEAFE" loading={loading} /></Grid>
        <Grid item xs={12} sm={4}><StatCard title="Paid" value={`₹${paid.toLocaleString('en-IN')}`} icon={CheckCircle} color="#10B981" bgColor="#D1FAE5" loading={loading} /></Grid>
        <Grid item xs={12} sm={4}><StatCard title="Pending / Overdue" value={`₹${pending.toLocaleString('en-IN')}`} icon={AlertTriangle} color={pending > 0 ? '#EF4444' : '#10B981'} bgColor={pending > 0 ? '#FEE2E2' : '#D1FAE5'} loading={loading} /></Grid>
      </Grid>

      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 6 }}><CircularProgress /></Box>
        : fees.length === 0
        ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 6 }}>No fee records found</Typography>
        : (
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr 1.2fr 1fr 1fr',
              px: 2.5, py: 1.5, bgcolor: '#F8FAFC', borderBottom: '1px solid #E5E7EB' }}>
              {['Semester','Type','Amount','Due Date','Status', 'Action'].map(h => (
                <Typography key={h} sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#6B7280',
                  textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</Typography>
              ))}
            </Box>
            {fees.map((f, i) => (
              <Box key={f.id} sx={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr 1.2fr 1fr 1fr',
                px: 2.5, py: 1.8, alignItems: 'center',
                borderBottom: i < fees.length - 1 ? '1px solid #F1F5F9' : 'none',
                '&:hover': { bgcolor: '#FAFAFA' } }}>
                <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>Semester {f.semester}</Typography>
                <Typography sx={{ fontSize: '0.875rem', color: '#6B7280' }}>{f.feeType || 'Tuition'}</Typography>
                <Typography sx={{ fontWeight: 700 }}>₹{f.amount?.toLocaleString('en-IN')}</Typography>
                <Typography sx={{ fontSize: '0.875rem', color: '#6B7280' }}>{f.dueDate}</Typography>
                <Chip label={f.paymentStatus} size="small"
                  sx={{ bgcolor: S_BG[f.paymentStatus], color: S_COLOR[f.paymentStatus],
                    fontWeight: 600, fontSize: '0.75rem', width: 'fit-content' }} />
                <Box>
                  {(f.paymentStatus === 'PENDING' || f.paymentStatus === 'OVERDUE') && (
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => handlePay(f.id)}
                      sx={{ borderRadius: '8px', fontSize: '0.75rem', py: 0.5, fontWeight: 700, textTransform: 'none' }}
                    >
                      Pay Now
                    </Button>
                  )}
                </Box>
              </Box>
            ))}
          </Card>
        )}
    </Box>
  )
}
