import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid, TextField, InputAdornment, Button, Alert } from '@mui/material'
import { Search, BookOpen, AlertTriangle } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { libraryAPI, studentsAPI } from '../../services/api'
import { errorMessage, formatCurrency, formatDate, isPastDate } from '../../utils/helpers'
import toast from 'react-hot-toast'

export default function StudentLibrary() {
  const [issued, setIssued]   = useState([])
  const [books, setBooks]     = useState([])
  const [search, setSearch]   = useState('')
  const [query, setQuery]     = useState('')
  const [loading, setLoading] = useState(true)
  const [booksLoading, setBooksLoading] = useState(false)
  const [tab, setTab]         = useState('borrowed')

  useEffect(() => {
    studentsAPI.getMe()
      .then(r => libraryAPI.getStudentIssues(r.data.data.id))
      .then(r => setIssued(r.data.data || []))
      .catch(e => toast.error(errorMessage(e, 'Could not load your library record')))
      .finally(() => setLoading(false))
  }, [])

  // Debounce catalogue search
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    if (tab !== 'search') return
    setBooksLoading(true)
    libraryAPI.getBooks({ size: 50, search: query || undefined })
      .then(r => setBooks(r.data.data.content || []))
      .catch(e => toast.error(errorMessage(e, 'Could not search the catalogue')))
      .finally(() => setBooksLoading(false))
  }, [tab, query])

  const active   = issued.filter(b => !b.returned)
  const history  = issued.filter(b => b.returned)
  const overdue  = active.filter(b => isPastDate(b.dueDate))
  const accruedFine = overdue.reduce((s, b) => s + (b.fineAmount || 0), 0)

  return (
    <Box className="page-fade-in">
      <PageHeader title="Library" subtitle="Your borrowed books and library catalogue" />

      {overdue.length > 0 && (
        <Box sx={{ mb: 2.5, p: 2, borderRadius: '12px', bgcolor: '#FEF2F2',
          border: '1px solid #FEE2E2', display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <AlertTriangle color="#EF4444" size={18} />
          <Typography sx={{ color: '#991B1B', fontWeight: 600, fontSize: '0.85rem' }}>
            You have {overdue.length} overdue book(s) with {formatCurrency(accruedFine)} in fines so far.
            Return them soon: the fine grows by ₹5 per day, and no new books can be issued until they are returned.
          </Typography>
        </Box>
      )}

      {/* Tabs */}
      <Box sx={{ display: 'flex', gap: 1.5, mb: 3 }}>
        {[
          { id: 'borrowed', label: `Borrowed (${active.length})` },
          { id: 'search',   label: 'Search Catalogue' },
          { id: 'history',  label: 'Return History' },
        ].map(t => (
          <Button key={t.id} variant={tab === t.id ? 'contained' : 'outlined'} size="small"
            onClick={() => setTab(t.id)} sx={{ textTransform: 'none', borderRadius: '10px', px: 2, py: 0.8, fontWeight: 700 }}>
            {t.label}
          </Button>
        ))}
      </Box>

      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 6 }}><CircularProgress /></Box>
        : tab === 'borrowed' && active.length === 0
        ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 8 }}>No borrowed books</Typography>
        : tab === 'borrowed'
        ? (
          <Grid container spacing={2.5}>
            {active.map(b => {
              const isOverdue = isPastDate(b.dueDate)
              return (
                <Grid item xs={12} sm={6} md={4} key={b.id}>
                  <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 2.5,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)', borderLeft: `4px solid ${isOverdue ? '#EF4444' : '#4F46E5'}` }}>
                    <Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
                      <Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: isOverdue ? '#FEE2E2' : '#EEF2FF',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', color: isOverdue ? '#EF4444' : '#4F46E5' }}>
                        <BookOpen size={16} />
                      </Box>
                      <Box>
                        <Typography sx={{ fontWeight: 700, fontSize: '0.875rem' }}>{b.bookTitle}</Typography>
                        <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>ISBN: {b.isbn || '—'}</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8, mb: 2 }}>
                      <Typography sx={{ fontSize: '0.78rem', color: '#6B7280' }}>
                        <strong>Issued On:</strong> {formatDate(b.issueDate)}
                      </Typography>
                      <Typography sx={{ fontSize: '0.78rem', color: isOverdue ? '#EF4444' : '#6B7280', fontWeight: isOverdue ? 600 : 400 }}>
                        <strong>Due Date:</strong> {formatDate(b.dueDate)}
                      </Typography>
                    </Box>
                    {isOverdue && (
                      <Chip label={`Fine so far: ${formatCurrency(b.fineAmount)} (₹5/day)`} size="small" color="error" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                    )}
                  </Card>
                </Grid>
              )
            })}
          </Grid>
        ) : null
      }

      {tab === 'history' && (
        history.length === 0
          ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 8 }}>No return history</Typography>
          : <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', overflow: 'hidden', boxShadow: 'none' }}>
              {history.map((b, i) => (
                <Box key={b.id} sx={{ display: 'flex', alignItems: 'center', px: 2.5, py: 1.8, gap: 2,
                  borderBottom: i < history.length - 1 ? '1px solid #F1F5F9' : 'none',
                  '&:hover': { bgcolor: '#FAFAFA' } }}>
                  <BookOpen size={16} color="#9CA3AF" />
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{b.bookTitle}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
                      {formatDate(b.issueDate)} → {formatDate(b.returnDate)}
                    </Typography>
                  </Box>
                  {b.fineAmount > 0 && (
                    <Chip label={`Fine: ${formatCurrency(b.fineAmount)}`} size="small" color="error" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                  )}
                  <Chip label="Returned" size="small" color="success" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                </Box>
              ))}
            </Card>
      )}

      {tab === 'search' && (
        <>
          <Box sx={{ mb: 2 }}>
            <TextField fullWidth placeholder="Search books by title, author, ISBN…"
              value={search} onChange={e => setSearch(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search size={16} color="#9CA3AF" /></InputAdornment> }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px' } }} />
          </Box>
          <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>
            To borrow a book, take it to the library counter with your ID card. Loans are for 14 days.
          </Alert>
          {booksLoading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={28} /></Box>}
          {!booksLoading && books.length === 0 && (
            <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 6 }}>No books found</Typography>
          )}
          <Grid container spacing={2}>
            {books.map(b => (
              <Grid item xs={12} sm={6} md={4} key={b.id}>
                <Card sx={{ borderRadius: '16px', border: '1px solid #F1F5F9', p: 2.5, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
                    <Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: '#EEF2FF',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5', flexShrink: 0 }}>
                      <BookOpen size={16} />
                    </Box>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.875rem', lineHeight: 1.3 }}>{b.title}</Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>By {b.author}</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap', flexGrow: 1 }}>
                    {b.category && <Chip label={b.category} size="small" sx={{ bgcolor: '#F1F5F9', fontSize: '0.72rem' }} />}
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1.5, borderTop: '1px solid #F8FAFC' }}>
                    <Chip label={b.availableCopies > 0 ? `${b.availableCopies} Copies Available` : 'Out of Stock'}
                      size="small" color={b.availableCopies > 0 ? 'success' : 'default'}
                      sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                    <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', fontFamily: 'monospace' }}>{b.isbn}</Typography>
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Box>
  )
}
