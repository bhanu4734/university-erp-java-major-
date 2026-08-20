import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid, TextField, InputAdornment, Button } from '@mui/material'
import { Search, BookOpen, AlertTriangle } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { libraryAPI, studentsAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function StudentLibrary() {
  const { user }  = useAuth()
  const [studentId, setStudentId] = useState(null)
  const [issued, setIssued]   = useState([])
  const [books, setBooks]     = useState([])
  const [search, setSearch]   = useState('')
  const [loading, setLoading] = useState(true)
  const [tab, setTab]         = useState('borrowed')

  const loadStudentData = () => {
    if (!user?.userId) return
    setLoading(true)
    studentsAPI.getByUser(user.userId)
      .then(r => {
        const s = r.data?.data
        if (s?.id) {
          setStudentId(s.id)
          return libraryAPI.getStudentIssues(s.id)
        }
        return { data: { data: [] } }
      })
      .then(r => setIssued(r.data.data || []))
      .catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadStudentData()
  }, [user])

  useEffect(() => {
    if (tab !== 'search') return
    libraryAPI.getBooks({ size: 50, search: search || undefined })
      .then(r => setBooks(r.data.data.content || []))
      .catch(() => {})
  }, [tab, search])

  const handleBorrow = async (bookId) => {
    if (!studentId) {
      toast.error('Student profile not loaded yet')
      return
    }
    try {
      await libraryAPI.issueBook(studentId, bookId)
      toast.success('Successfully borrowed book!')
      // Refresh issued list and search list
      loadStudentData()
      libraryAPI.getBooks({ size: 50, search: search || undefined }).then(r => setBooks(r.data.data.content || []))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to borrow book')
    }
  }

  const active   = issued.filter(b => !b.returned)
  const history  = issued.filter(b => b.returned)
  const overdue  = active.filter(b => b.dueDate && new Date(b.dueDate) < new Date())

  return (
    <Box className="page-fade-in">
      <PageHeader title="Library" subtitle="Your borrowed books and library catalogue" />

      {overdue.length > 0 && (
        <Box sx={{ mb: 2.5, p: 2, borderRadius: '12px', bgcolor: '#FEF2F2',
          border: '1px solid #FEE2E2', display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <AlertTriangle color="#EF4444" size={18} />
          <Typography sx={{ color: '#991B1B', fontWeight: 600, fontSize: '0.85rem' }}>
            You have {overdue.length} overdue book(s). Please return them to avoid daily fine charges of ₹5.0.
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
              const isOverdue = b.dueDate && new Date(b.dueDate) < new Date()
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
                        <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>Author ID: {b.bookId}</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8, mb: 2 }}>
                      <Typography sx={{ fontSize: '0.78rem', color: '#6B7280' }}>
                        <strong>Issued On:</strong> {b.issueDate}
                      </Typography>
                      <Typography sx={{ fontSize: '0.78rem', color: isOverdue ? '#EF4444' : '#6B7280', fontWeight: isOverdue ? 600 : 400 }}>
                        <strong>Due Date:</strong> {b.dueDate}
                      </Typography>
                    </Box>
                    {isOverdue && (
                      <Chip label={`Fine: ₹5.0/day`} size="small" color="error" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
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
                      {b.issueDate} → {b.returnDate}
                    </Typography>
                  </Box>
                  {b.fineAmount > 0 && (
                    <Chip label={`Fine Paid: ₹${b.fineAmount}`} size="small" color="error" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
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
                    {b.availableCopies > 0 && (
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => handleBorrow(b.id)}
                        sx={{ textTransform: 'none', borderRadius: '8px', fontSize: '0.75rem', py: 0.5, fontWeight: 700 }}
                      >
                        Borrow
                      </Button>
                    )}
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
