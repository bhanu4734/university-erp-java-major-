import { useEffect, useState } from 'react'
import { Box, Dialog, Typography, Button, TextField, MenuItem, IconButton, CircularProgress,
  RadioGroup, Radio, FormControlLabel, InputAdornment } from '@mui/material'
import { X, Smartphone, CreditCard, Landmark, ShieldCheck, CheckCircle2, XCircle, Download, Lock } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { paymentsAPI } from '../../services/api'
import { errorMessage, formatCurrency } from '../../utils/helpers'
import { openReceipt } from '../../utils/receipt'
import toast from 'react-hot-toast'

const METHODS = [
  { key: 'UPI',         label: 'UPI',         icon: Smartphone, hint: 'Google Pay, PhonePe, Paytm, BHIM' },
  { key: 'CARD',        label: 'Card',        icon: CreditCard, hint: 'Visa, Mastercard, RuPay' },
  { key: 'NET_BANKING', label: 'Net banking', icon: Landmark,   hint: 'All major Indian banks' },
]

const formatCard = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
const formatExpiry = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: '#fff' } }

/**
 * Checkout for one fee through the demo payment gateway. Shows a processing step and a
 * success / failure result with a printable receipt.
 */
export default function PaymentDialog({ fee, open, onClose, onPaid }) {
  const balance = fee ? Math.max((fee.amount || 0) - (fee.paidAmount || 0), 0) : 0
  const canSplit = balance > 1000

  const [step, setStep]       = useState('form')   // form | processing | result
  const [mode, setMode]       = useState('full')
  const [custom, setCustom]   = useState('')
  const [method, setMethod]   = useState('UPI')
  const [upiId, setUpiId]     = useState('')
  const [card, setCard]       = useState({ number: '', name: '', expiry: '', cvv: '' })
  const [bank, setBank]       = useState('')
  const [banks, setBanks]     = useState([])
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState('')

  useEffect(() => {
    if (!open) return
    setStep('form'); setMode('full'); setCustom(''); setMethod('UPI'); setUpiId('')
    setCard({ number: '', name: '', expiry: '', cvv: '' }); setBank(''); setResult(null); setError('')
    if (!banks.length) paymentsAPI.banks().then(r => setBanks(r.data.data || [])).catch(() => {})
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const amount = mode === 'full' ? balance : Number(custom || 0)

  const validate = () => {
    if (!(amount > 0)) return 'Enter the amount to pay'
    if (amount > balance) return `You can pay at most ${formatCurrency(balance)}`
    if (amount < Math.min(500, balance)) return `The minimum payment is ${formatCurrency(Math.min(500, balance))}`
    if (method === 'UPI' && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z][a-zA-Z0-9]+$/.test(upiId.trim())) return 'Enter a valid UPI ID, e.g. name@okhdfcbank'
    if (method === 'CARD') {
      if (card.number.replace(/\s/g, '').length < 13) return 'Enter the full card number'
      if (!card.name.trim()) return 'Enter the name on the card'
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) return 'Enter the expiry as MM/YY'
      if (!/^\d{3,4}$/.test(card.cvv)) return 'Enter the CVV'
    }
    if (method === 'NET_BANKING' && !bank) return 'Choose your bank'
    return ''
  }

  const pay = async () => {
    const problem = validate()
    if (problem) { setError(problem); return }
    setError('')
    setStep('processing')
    const payload = { amount, method,
      ...(method === 'UPI' && { upiId: upiId.trim() }),
      ...(method === 'CARD' && { cardNumber: card.number, cardName: card.name.trim(), cardExpiry: card.expiry, cardCvv: card.cvv }),
      ...(method === 'NET_BANKING' && { bank }),
    }
    try {
      // Let the "talking to your bank" step be seen even when the server answers instantly
      const [res] = await Promise.all([paymentsAPI.payOnline(fee.id, payload), wait(1700)])
      const p = res.data.data
      setResult(p)
      setStep('result')
      if (p.status === 'SUCCESS') onPaid?.(p)
    } catch (e) {
      setStep('form')
      setError(errorMessage(e, 'The payment could not be started'))
    }
  }

  const close = () => { if (step !== 'processing') onClose() }

  if (!fee) return null
  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth
      PaperProps={{ sx: { borderRadius: '20px', overflow: 'hidden' } }}>
      {/* Header */}
      <Box sx={{ px: 3, py: 2.5, color: '#fff', position: 'relative',
        background: 'linear-gradient(135deg, #312E81 0%, #4F46E5 60%, #2563EB 100%)' }}>
        <Typography sx={{ fontSize: '0.75rem', opacity: 0.8, fontWeight: 500 }}>
          {fee.feeType || 'Fee'} · Semester {fee.semester}
        </Typography>
        <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
          {formatCurrency(step === 'form' ? amount || balance : result?.amount ?? amount)}
        </Typography>
        <Typography sx={{ fontSize: '0.78rem', opacity: 0.8 }}>
          Balance due {formatCurrency(balance)}
        </Typography>
        {step !== 'processing' && (
          <IconButton onClick={close} sx={{ position: 'absolute', top: 12, right: 12, color: 'rgba(255,255,255,0.85)' }}>
            <X size={18} />
          </IconButton>
        )}
      </Box>

      <AnimatePresence mode="wait">
        {step === 'form' && (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Box sx={{ p: 3 }}>
              {canSplit && (
                <Box sx={{ mb: 2.5 }}>
                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155', mb: 0.5 }}>Amount</Typography>
                  <RadioGroup row value={mode} onChange={e => setMode(e.target.value)}>
                    <FormControlLabel value="full" control={<Radio size="small" />}
                      label={<Typography sx={{ fontSize: '0.875rem' }}>Full balance ({formatCurrency(balance)})</Typography>} />
                    <FormControlLabel value="custom" control={<Radio size="small" />}
                      label={<Typography sx={{ fontSize: '0.875rem' }}>Pay part</Typography>} />
                  </RadioGroup>
                  {mode === 'custom' && (
                    <TextField size="small" type="number" value={custom} autoFocus placeholder="Amount"
                      onChange={e => setCustom(e.target.value)} sx={{ ...fieldSx, mt: 1, width: 220 }}
                      InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
                      helperText={`Between ${formatCurrency(Math.min(500, balance))} and ${formatCurrency(balance)}`} />
                  )}
                </Box>
              )}

              <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155', mb: 1 }}>Pay with</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 2.5 }}>
                {METHODS.map(({ key, label, icon: Icon, hint }) => {
                  const active = method === key
                  return (
                    <Box key={key} component="button" type="button" onClick={() => { setMethod(key); setError('') }}
                      sx={{ font: 'inherit', textAlign: 'left', cursor: 'pointer', p: 1.5, borderRadius: '12px',
                        border: `1.5px solid ${active ? '#4F46E5' : '#E2E8F0'}`, bgcolor: active ? '#EEF2FF' : '#fff',
                        transition: 'all .15s', '&:hover': { borderColor: '#A5B4FC' } }}>
                      <Icon size={18} color={active ? '#4F46E5' : '#64748B'} />
                      <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', mt: 0.75 }}>{label}</Typography>
                      <Typography sx={{ fontSize: '0.7rem', color: '#94A3B8', lineHeight: 1.3 }}>{hint}</Typography>
                    </Box>
                  )
                })}
              </Box>

              {method === 'UPI' && (
                <TextField fullWidth label="UPI ID" placeholder="yourname@okhdfcbank" value={upiId}
                  onChange={e => setUpiId(e.target.value)} sx={fieldSx} autoComplete="off" />
              )}
              {method === 'CARD' && (
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                  <TextField label="Card number" placeholder="1234 5678 9012 3456" value={card.number} sx={{ ...fieldSx, gridColumn: '1 / -1' }}
                    onChange={e => setCard(c => ({ ...c, number: formatCard(e.target.value) }))}
                    inputProps={{ inputMode: 'numeric', autoComplete: 'off' }} />
                  <TextField label="Name on card" value={card.name} sx={{ ...fieldSx, gridColumn: '1 / -1' }}
                    onChange={e => setCard(c => ({ ...c, name: e.target.value }))} inputProps={{ autoComplete: 'off' }} />
                  <TextField label="Expiry (MM/YY)" placeholder="08/29" value={card.expiry} sx={fieldSx}
                    onChange={e => setCard(c => ({ ...c, expiry: formatExpiry(e.target.value) }))}
                    inputProps={{ inputMode: 'numeric', autoComplete: 'off' }} />
                  <TextField label="CVV" type="password" value={card.cvv} sx={fieldSx}
                    onChange={e => setCard(c => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    inputProps={{ inputMode: 'numeric', autoComplete: 'off' }} />
                </Box>
              )}
              {method === 'NET_BANKING' && (
                <TextField select fullWidth label="Your bank" value={bank} onChange={e => setBank(e.target.value)} sx={fieldSx}>
                  {banks.map(b => <MenuItem key={b} value={b}>{b}</MenuItem>)}
                </TextField>
              )}

              {error && <Typography sx={{ color: '#DC2626', fontSize: '0.82rem', mt: 1.5 }}>{error}</Typography>}

              <Button fullWidth variant="contained" onClick={pay} startIcon={<Lock size={16} />}
                sx={{ mt: 2.5, py: 1.3, borderRadius: '12px', fontWeight: 700, fontSize: '0.95rem' }}>
                Pay {formatCurrency(amount || 0)}
              </Button>

              <Box sx={{ mt: 2, p: 1.5, borderRadius: '10px', bgcolor: '#F8FAFC', display: 'flex', gap: 1.25 }}>
                <ShieldCheck size={16} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                <Typography sx={{ fontSize: '0.74rem', color: '#64748B', lineHeight: 1.5 }}>
                  <b>Demo payment gateway</b> - no real money is charged and card numbers are never stored.
                  To see a declined payment, use UPI ID <code>failure@upi</code> or card <code>4000 0000 0000 0002</code>.
                </Typography>
              </Box>
            </Box>
          </motion.div>
        )}

        {step === 'processing' && (
          <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Box sx={{ py: 8, textAlign: 'center' }}>
              <CircularProgress size={44} thickness={4} />
              <Typography sx={{ fontWeight: 700, mt: 2.5 }}>Processing your payment…</Typography>
              <Typography sx={{ fontSize: '0.85rem', color: '#64748B', mt: 0.5 }}>
                Talking to your bank. Please don&rsquo;t close this window.
              </Typography>
            </Box>
          </motion.div>
        )}

        {step === 'result' && result && (
          <motion.div key="result" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
                {result.status === 'SUCCESS'
                  ? <CheckCircle2 size={64} color="#10B981" />
                  : <XCircle size={64} color="#EF4444" />}
              </motion.div>
              <Typography sx={{ fontSize: '1.25rem', fontWeight: 800, mt: 1 }}>
                {result.status === 'SUCCESS' ? 'Payment successful' : 'Payment failed'}
              </Typography>
              <Typography sx={{ color: '#64748B', fontSize: '0.88rem', mt: 0.5 }}>
                {result.status === 'SUCCESS'
                  ? `${formatCurrency(result.amount)} has been received by the Accounts Office.`
                  : result.failureReason || 'Your bank declined the payment. No money was taken.'}
              </Typography>

              <Box sx={{ mt: 2.5, p: 2, borderRadius: '12px', bgcolor: '#F8FAFC', textAlign: 'left',
                display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                {[
                  ['Transaction no.', result.transactionRef, true],
                  ['Date', new Date(result.paidAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })],
                  ['Paid via', result.payerDetail],
                  [result.status === 'SUCCESS' ? 'Balance remaining' : 'Fee status',
                    result.status === 'SUCCESS' ? formatCurrency(result.feeBalance) : result.feeStatus],
                ].map(([k, v, mono]) => (
                  <Box key={k}>
                    <Typography sx={{ fontSize: '0.7rem', color: '#94A3B8' }}>{k}</Typography>
                    <Typography sx={{ fontSize: '0.84rem', fontWeight: 600, fontFamily: mono ? 'ui-monospace, monospace' : 'inherit',
                      wordBreak: 'break-all' }}>{v}</Typography>
                  </Box>
                ))}
              </Box>

              <Box sx={{ display: 'flex', gap: 1.5, mt: 3 }}>
                {result.status === 'SUCCESS' ? (
                  <>
                    <Button fullWidth variant="outlined" startIcon={<Download size={16} />}
                      onClick={() => { if (!openReceipt(result)) toast.error('Allow pop-ups to open the receipt') }}
                      sx={{ borderRadius: '10px' }}>
                      Receipt
                    </Button>
                    <Button fullWidth variant="contained" onClick={onClose} sx={{ borderRadius: '10px' }}>Done</Button>
                  </>
                ) : (
                  <>
                    <Button fullWidth variant="outlined" onClick={onClose} sx={{ borderRadius: '10px' }}>Close</Button>
                    <Button fullWidth variant="contained" onClick={() => setStep('form')} sx={{ borderRadius: '10px' }}>Try again</Button>
                  </>
                )}
              </Box>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
    </Dialog>
  )
}
