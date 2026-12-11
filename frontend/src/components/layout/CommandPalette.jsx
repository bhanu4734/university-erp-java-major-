import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Dialog, InputBase, Typography, CircularProgress } from '@mui/material'
import { Search, CornerDownLeft, GraduationCap, UserCog, BookOpen, ArrowRight } from 'lucide-react'
import { getNavItems } from './navConfig'
import { studentsAPI, facultyAPI, coursesAPI } from '../../services/api'

/**
 * Ctrl/Cmd+K quick search. Everyone can jump to any page of their portal; admins can also find
 * students (name, roll number, email), faculty and courses across the whole university.
 */
export default function CommandPalette({ open, onClose, role }) {
  const navigate = useNavigate()
  const [q, setQ]             = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [active, setActive]   = useState(0)
  const listRef = useRef(null)
  const isAdmin = role === 'ADMIN'

  useEffect(() => { if (open) { setQ(''); setResults([]); setActive(0) } }, [open])

  // Server search for admins (debounced)
  useEffect(() => {
    if (!isAdmin || q.trim().length < 2) { setResults([]); setLoading(false); return }
    setLoading(true)
    const term = q.trim()
    const t = setTimeout(async () => {
      const [s, f, c] = await Promise.allSettled([
        studentsAPI.getAll({ search: term, size: 5 }),
        facultyAPI.getAll({ search: term, size: 4 }),
        coursesAPI.getAll({ search: term, size: 4 }),
      ])
      const list = []
      if (s.status === 'fulfilled') (s.value.data.data.content || []).forEach(x => list.push({
        type: 'Student', icon: GraduationCap, color: '#2563EB',
        title: `${x.firstName} ${x.lastName}`, sub: `${x.rollNumber} · ${x.departmentName || ''} · Sem ${x.semester}`,
        go: `/admin/students?q=${encodeURIComponent(x.rollNumber)}` }))
      if (f.status === 'fulfilled') (f.value.data.data.content || []).forEach(x => list.push({
        type: 'Faculty', icon: UserCog, color: '#4F46E5',
        title: `${x.firstName} ${x.lastName}`, sub: `${x.employeeId} · ${x.designation || ''} · ${x.departmentName || ''}`,
        go: `/admin/faculty?q=${encodeURIComponent(x.employeeId)}` }))
      if (c.status === 'fulfilled') (c.value.data.data.content || []).forEach(x => list.push({
        type: 'Course', icon: BookOpen, color: '#0D9488',
        title: x.courseName, sub: `${x.courseCode} · Semester ${x.semester} · ${x.credits ?? '—'} credits`,
        go: `/admin/courses?q=${encodeURIComponent(x.courseCode)}` }))
      setResults(list)
      setLoading(false)
    }, 250)
    return () => clearTimeout(t)
  }, [q, isAdmin])

  const pages = useMemo(() => {
    const term = q.trim().toLowerCase()
    return getNavItems(role)
      .filter(n => !term || n.label.toLowerCase().includes(term))
      .map(n => ({ type: 'Page', icon: n.icon, color: '#64748B', title: n.label, sub: 'Go to page', go: n.path }))
  }, [q, role])

  const items = [...results, ...pages]
  useEffect(() => { setActive(0) }, [q, results.length])

  const choose = (item) => { onClose(); navigate(item.go) }

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, items.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && items[active]) { e.preventDefault(); choose(items[active]) }
  }
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  let lastType = null
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth
      PaperProps={{ sx: { borderRadius: '16px', mt: { xs: 2, sm: '12vh' }, alignSelf: 'flex-start', overflow: 'hidden' } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.25, py: 1.75, borderBottom: '1px solid #F1F5F9' }}>
        <Search size={18} color="#94A3B8" />
        <InputBase autoFocus fullWidth value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey}
          placeholder={isAdmin ? 'Search students, faculty, courses or pages…' : 'Search pages…'}
          sx={{ fontSize: '1rem' }} />
        {loading && <CircularProgress size={16} />}
        <Box sx={{ fontSize: '0.68rem', color: '#94A3B8', border: '1px solid #E2E8F0', borderRadius: '6px', px: 0.75, py: 0.2 }}>ESC</Box>
      </Box>
      <Box ref={listRef} sx={{ maxHeight: 420, overflowY: 'auto', py: 1 }}>
        {items.length === 0 && (
          <Typography sx={{ textAlign: 'center', color: '#94A3B8', py: 5, fontSize: '0.9rem' }}>
            {loading ? 'Searching…' : `No results for "${q}"`}
          </Typography>
        )}
        {items.map((it, i) => {
          const header = it.type !== lastType ? it.type : null
          lastType = it.type
          const Icon = it.icon
          return (
            <Box key={`${it.type}-${it.go}-${i}`}>
              {header && (
                <Typography sx={{ px: 2.25, pt: i ? 1.25 : 0.5, pb: 0.5, fontSize: '0.68rem', fontWeight: 700,
                  color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {header === 'Page' ? 'Pages' : header === 'Faculty' ? 'Faculty' : `${header}s`}
                </Typography>
              )}
              <Box data-idx={i} onMouseEnter={() => setActive(i)} onClick={() => choose(it)}
                sx={{ mx: 1, px: 1.25, py: 1, borderRadius: '10px', display: 'flex', alignItems: 'center', gap: 1.5,
                  cursor: 'pointer', bgcolor: i === active ? '#EEF2FF' : 'transparent' }}>
                <Box sx={{ width: 32, height: 32, borderRadius: '9px', display: 'grid', placeItems: 'center', flexShrink: 0,
                  bgcolor: it.color + '18', color: it.color }}>
                  <Icon size={16} />
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontSize: '0.88rem', fontWeight: 600, color: '#0F172A',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.title}</Typography>
                  <Typography sx={{ fontSize: '0.74rem', color: '#94A3B8',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.sub}</Typography>
                </Box>
                {i === active ? <CornerDownLeft size={15} color="#4F46E5" /> : <ArrowRight size={14} color="#CBD5E1" />}
              </Box>
            </Box>
          )
        })}
      </Box>
      <Box sx={{ px: 2.25, py: 1.1, borderTop: '1px solid #F1F5F9', display: 'flex', gap: 2, fontSize: '0.72rem', color: '#94A3B8' }}>
        <span>↑↓ to move</span><span>↵ to open</span><span>Ctrl K to toggle</span>
      </Box>
    </Dialog>
  )
}
