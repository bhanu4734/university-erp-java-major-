import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid,
  Chip, IconButton, Tooltip, Typography, Tabs, Tab, Autocomplete } from '@mui/material'
import { Plus, Pencil, Trash2, BookOpen, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { libraryAPI, studentsAPI } from '../../services/api'
import { cleanPayload, errorMessage, formatCurrency, formatDate, isPastDate } from '../../utils/helpers'

const EMPTY_BOOK = { isbn:'', title:'', author:'', category:'', publisher:'', publishYear:'', totalCopies:1 }

export default function LibraryPage() {
  const [tab, setTab]         = useState(0)
  const [books, setBooks]     = useState([])
  const [bTotal, setBTotal]   = useState(0)
  const [issues, setIssues]   = useState([])
  const [iTotal, setITotal]   = useState(0)
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(10)
  const [search, setSearch]   = useState('')
  const [loading, setLoading] = useState(false)
  const [open, setOpen]       = useState(false)
  const [issueOpen, setIssueOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm]       = useState(EMPTY_BOOK)
  const [saving, setSaving]   = useState(false)
  const [students, setStudents] = useState([])
  const [issueForm, setIssueForm] = useState({ studentId:'', bookId:'' })
  const [availableBooks, setAvailableBooks] = useState([])
  const [issuing, setIssuing] = useState(false)

  const loadBooks = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await libraryAPI.getBooks({ page, size, search: search || undefined })
      setBooks(data.data.content || []); setBTotal(data.data.totalElements || 0)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load books'))
    } finally { setLoading(false) }
  }, [page, size, search])

  const loadIssues = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await libraryAPI.getActiveIssues({ page, size })
      setIssues(data.data.content || []); setITotal(data.data.totalElements || 0)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load issued books'))
    } finally { setLoading(false) }
  }, [page, size])

  useEffect(() => { tab === 0 ? loadBooks() : loadIssues() }, [tab, loadBooks, loadIssues])
  useEffect(() => {
    studentsAPI.getAll({ size: 500, sortBy: 'rollNumber' })
      .then(r => setStudents(r.data.data.content || []))
      .catch(() => toast.error('Could not load students'))
  }, [])

  // The issue dialog lists every available book, not just the current table page
  const openIssue = async () => {
    setIssueForm({ studentId: '', bookId: '' })
    setIssueOpen(true)
    try {
      const { data } = await libraryAPI.getBooks({ page: 0, size: 500 })
      setAvailableBooks((data.data.content || []).filter(b => b.availableCopies > 0))
    } catch (e) { toast.error(errorMessage(e, 'Could not load books')) }
  }

  const openCreate = () => { setEditing(null); setForm(EMPTY_BOOK); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ isbn: row.isbn, title: row.title, author: row.author, category: row.category || '',
      publisher: row.publisher || '', publishYear: row.publishYear || '', totalCopies: row.totalCopies || 1 })
    setOpen(true)
  }

  const handleSave = async () => {
    if (!form.isbn.trim() || !form.title.trim() || !form.author.trim()) {
      toast.error('ISBN, title and author are required'); return
    }
    if (Number(form.totalCopies) < 1) { toast.error('Total copies must be at least 1'); return }
    const payload = cleanPayload({
      ...form,
      totalCopies: Number(form.totalCopies),
      publishYear: form.publishYear === '' ? null : Number(form.publishYear),
    })
    setSaving(true)
    try {
      if (editing) await libraryAPI.updateBook(editing.id, payload)
      else          await libraryAPI.addBook(payload)
      toast.success(editing ? 'Book updated' : 'Book added')
      setOpen(false); loadBooks()
    } catch (e) { toast.error(errorMessage(e, 'Could not save the book')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this book from the catalogue?')) return
    try { await libraryAPI.deleteBook(id); toast.success('Book deleted'); loadBooks() }
    catch (e) { toast.error(errorMessage(e, 'Could not delete the book')) }
  }

  const handleIssue = async () => {
    if (!issueForm.studentId || !issueForm.bookId) { toast.error('Select a student and a book'); return }
    setIssuing(true)
    try {
      await libraryAPI.issueBook(issueForm.studentId, issueForm.bookId)
      toast.success('Book issued'); setIssueOpen(false)
      tab === 0 ? loadBooks() : loadIssues()
      if (tab === 0) loadIssuesCount()
    } catch (e) { toast.error(errorMessage(e, 'Could not issue the book')) }
    finally { setIssuing(false) }
  }

  const handleReturn = async (id) => {
    try {
      const { data } = await libraryAPI.returnBook(id)
      const fine = data.data?.fineAmount
      toast.success(fine > 0 ? `Book returned. Late fine: ${formatCurrency(fine)}` : 'Book returned')
      loadIssues()
    } catch (e) { toast.error(errorMessage(e, 'Could not return the book')) }
  }

  // Keeps the "Active Issues (n)" tab label correct while the books tab is open
  const loadIssuesCount = useCallback(() => {
    libraryAPI.getActiveIssues({ page: 0, size: 1 })
      .then(r => setITotal(r.data.data.totalElements || 0))
      .catch(() => {})
  }, [])
  useEffect(() => { loadIssuesCount() }, [loadIssuesCount])

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const bookColumns = [
    { id: 'isbn', label: 'ISBN', minWidth: 120,
      render: r => <Typography sx={{ fontSize: '0.8rem', fontFamily: 'monospace', color: '#6B7280' }}>{r.isbn}</Typography> },
    { id: 'title', label: 'Title', minWidth: 220,
      render: r => <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ width: 32, height: 32, borderRadius: '8px', bgcolor: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
          <BookOpen size={14} />
        </Box>
        <Box>
          <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.title}</Typography>
          <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{r.author}</Typography>
        </Box>
      </Box> },
    { id: 'category', label: 'Category', minWidth: 120,
      render: r => r.category ? <Chip label={r.category} size="small" sx={{ bgcolor: '#F1F5F9', color: '#374151', fontSize: '0.75rem' }} /> : '—' },
    { id: 'availableCopies', label: 'Available', minWidth: 90, align: 'center',
      render: r => <Chip label={`${r.availableCopies}/${r.totalCopies}`} size="small"
        color={r.availableCopies > 0 ? 'success' : 'error'} sx={{ fontWeight: 700, fontSize: '0.8rem' }} /> },
    { id: 'actions', label: 'Actions', minWidth: 90, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)} sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}><Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)}
            sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}><Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  const issueColumns = [
    { id: 'studentName', label: 'Student', minWidth: 160,
      render: r => <Box><Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.studentName}</Typography>
        <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{r.rollNumber}</Typography></Box> },
    { id: 'bookTitle', label: 'Book', minWidth: 180,
      render: r => <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.bookTitle}</Typography> },
    { id: 'issueDate', label: 'Issue Date', minWidth: 110,
      render: r => <Typography sx={{ fontSize: '0.85rem' }}>{formatDate(r.issueDate)}</Typography> },
    { id: 'dueDate', label: 'Due Date', minWidth: 110,
      render: r => <Typography sx={{ fontSize: '0.85rem', color: isPastDate(r.dueDate) ? '#EF4444' : '#111827' }}>
        {formatDate(r.dueDate)}
      </Typography> },
    { id: 'fineAmount', label: 'Fine', minWidth: 80,
      render: r => <Typography sx={{ fontSize: '0.85rem', fontWeight: 600, color: r.fineAmount > 0 ? '#EF4444' : '#9CA3AF' }}>
        {r.fineAmount > 0 ? formatCurrency(r.fineAmount) : '—'}
      </Typography> },
    { id: 'actions', label: 'Return', minWidth: 80, align: 'center',
      render: r => <Tooltip title="Mark Returned"><IconButton size="small" onClick={() => handleReturn(r.id)}
        sx={{ color: '#10B981', '&:hover': { bgcolor: '#D1FAE5' } }}><RotateCcw size={15} /></IconButton></Tooltip> },
  ]

  return (
    <Box className="page-fade-in">
      <PageHeader title="Library" subtitle="Manage books and issue records"
        actions={
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button variant="outlined" startIcon={<BookOpen size={16} />} onClick={openIssue}
              sx={{ borderRadius: '10px' }}>Issue Book</Button>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>Add Book</Button>
          </Box>
        } />

      <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0) }}
        sx={{ mb: 2.5, '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.9rem' } }}>
        <Tab label={`Books (${bTotal})`} />
        <Tab label={`Active Issues (${iTotal})`} />
      </Tabs>

      {tab === 0 && (
        <DataTable columns={bookColumns} rows={books} loading={loading} total={bTotal}
          page={page} rowsPerPage={size} onPageChange={setPage}
          onRowsPerPageChange={v => { setSize(v); setPage(0) }}
          onSearch={v => { setSearch(v); setPage(0) }} searchPlaceholder="Search books…" />
      )}
      {tab === 1 && (
        <DataTable columns={issueColumns} rows={issues} loading={loading} total={iTotal}
          page={page} rowsPerPage={size} onPageChange={setPage}
          onRowsPerPageChange={v => { setSize(v); setPage(0) }} />
      )}

      {/* Add/Edit Book */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Book' : 'Add Book'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12}><TextField fullWidth label="ISBN" value={form.isbn} onChange={set('isbn')} required inputProps={{ maxLength: 20 }} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Title" value={form.title} onChange={set('title')} required /></Grid>
            <Grid item xs={8}><TextField fullWidth label="Author" value={form.author} onChange={set('author')} required /></Grid>
            <Grid item xs={4}><TextField fullWidth label="Total Copies" value={form.totalCopies} onChange={set('totalCopies')} type="number" inputProps={{ min: 1 }}
              helperText={editing ? `${editing.totalCopies - editing.availableCopies} currently issued` : ''} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Category" value={form.category} onChange={set('category')} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Publish Year" value={form.publishYear} onChange={set('publishYear')} type="number" /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Publisher" value={form.publisher} onChange={set('publisher')} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : editing ? 'Update' : 'Add'}</Button>
        </DialogActions>
      </Dialog>

      {/* Issue Book */}
      <Dialog open={issueOpen} onClose={() => setIssueOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Issue Book</DialogTitle>
        <DialogContent sx={{ pt: '12px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Autocomplete
            options={students}
            value={students.find(s => s.id === issueForm.studentId) || null}
            onChange={(_, s) => setIssueForm(f => ({ ...f, studentId: s ? s.id : '' }))}
            getOptionLabel={s => `${s.firstName} ${s.lastName} (${s.rollNumber})`}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            renderInput={params => <TextField {...params} label="Student" required />}
          />
          <Autocomplete
            options={availableBooks}
            value={availableBooks.find(b => b.id === issueForm.bookId) || null}
            onChange={(_, b) => setIssueForm(f => ({ ...f, bookId: b ? b.id : '' }))}
            getOptionLabel={b => `${b.title} (${b.availableCopies} available)`}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            noOptionsText="No books available"
            renderInput={params => <TextField {...params} label="Book" required />}
          />
          <Typography sx={{ fontSize: '0.78rem', color: '#9CA3AF' }}>
            Loan period is 14 days. Late returns are fined ₹5 per day.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setIssueOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleIssue} disabled={issuing}>{issuing ? 'Issuing…' : 'Issue'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
