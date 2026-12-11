import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Box, TextField, Button, Typography, InputAdornment, IconButton, Alert, CircularProgress } from '@mui/material'
import {
  Eye, EyeOff, GraduationCap, ArrowRight, CalendarCheck, ClipboardList,
  Wallet, LibraryBig, ShieldCheck, Presentation, BookOpenText,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

/* Seeded accounts from backend/src/main/resources/sample_data.sql */
const DEMO_ROLES = [
  { key: 'admin', label: 'Admin', icon: ShieldCheck, color: '#4F46E5', password: 'Admin@123', users: [
    { name: 'Super Admin', email: 'admin@university.edu', meta: 'Full system access' },
  ]},
  { key: 'faculty', label: 'Faculty', icon: Presentation, color: '#2563EB', password: 'Faculty@123', users: [
    { name: 'Rajesh Kumar', email: 'rajesh.kumar@university.edu' },
    { name: 'Priya Sharma', email: 'priya.sharma@university.edu' },
    { name: 'Amit Patel',   email: 'amit.patel@university.edu' },
    { name: 'Sunita Rao',   email: 'sunita.rao@university.edu' },
  ]},
  { key: 'student', label: 'Student', icon: BookOpenText, color: '#0D9488', password: 'Student@123', users: [
    { name: 'Arjun Singh', email: 'arjun.singh@student.university.edu' },
    { name: 'Meera Nair',  email: 'meera.nair@student.university.edu' },
    { name: 'Kiran Reddy', email: 'kiran.reddy@student.university.edu' },
    { name: 'Pooja Verma', email: 'pooja.verma@student.university.edu' },
    { name: 'Rahul Gupta', email: 'rahul.gupta@student.university.edu' },
  ]},
]

const MODULES = [
  { icon: CalendarCheck, title: 'Attendance & timetables', text: 'Mark, track and schedule every class.',     rgb: '99,102,241' },  // indigo
  { icon: ClipboardList, title: 'Exams & grading',          text: 'Internal and external marks, auto-graded.', rgb: '236,72,153' },  // pink
  { icon: Wallet,        title: 'Fees',                     text: 'Payment status for every student.',         rgb: '16,185,129' },  // emerald
  { icon: LibraryBig,    title: 'Library',                  text: 'Issue, return and fines in one place.',     rgb: '245,158,11' },  // amber
]

const initials = (name) => name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()

const Logo = ({ dark }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
    <Box sx={{ width: 36, height: 36, borderRadius: '10px', display: 'grid', placeItems: 'center',
      background: 'linear-gradient(135deg, #6366F1 0%, #2563EB 100%)',
      boxShadow: '0 6px 20px rgba(79,70,229,0.35)' }}>
      <GraduationCap size={19} color="#fff" />
    </Box>
    <Typography sx={{ fontWeight: 700, fontSize: '0.98rem', letterSpacing: '-0.01em',
      color: dark ? '#fff' : '#0F172A' }}>
      University ERP
    </Typography>
  </Box>
)

const FieldLabel = ({ children, htmlFor, action }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.75 }}>
    <Typography component="label" htmlFor={htmlFor}
      sx={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
      {children}
    </Typography>
    {action}
  </Box>
)

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '10px', bgcolor: '#fff', fontSize: '0.92rem',
    '& fieldset': { borderColor: '#E2E8F0' },
    '&:hover fieldset': { borderColor: '#CBD5E1' },
    '&.Mui-focused fieldset': { borderColor: '#4F46E5', borderWidth: '1.5px' },
    '&.Mui-focused': { boxShadow: '0 0 0 4px rgba(79,70,229,0.10)' },
  },
  '& input': { py: 1.4 },
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [form, setForm]               = useState({ email: '', password: '' })
  const [showPass, setShowPass]       = useState(false)
  const [loading, setLoading]         = useState(false)
  const [demoLoading, setDemoLoading] = useState('')
  const [error, setError]             = useState('')
  const [roleKey, setRoleKey]         = useState('admin')

  const activeRole = DEMO_ROLES.find((r) => r.key === roleKey)

  const signIn = async (email, password) => {
    setError('')
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success(`Welcome back, ${user.firstName}!`)
      if (user.role === 'ADMIN')        navigate('/admin/dashboard')
      else if (user.role === 'FACULTY') navigate('/faculty/dashboard')
      else                              navigate('/student/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password')
    } finally {
      setLoading(false)
      setDemoLoading('')
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    signIn(form.email, form.password)
  }

  const handleDemo = (email, password) => {
    setForm({ email, password })
    setDemoLoading(email)
    signIn(email, password)
  }

  return (
    <Box sx={{ position: 'fixed', inset: 0, display: 'flex', bgcolor: '#fff' }}>

      {/* ── LEFT: brand panel ─────────────────────────────────────────── */}
      <Box sx={{
        flex: '1 1 56%', display: { xs: 'none', md: 'flex' }, flexDirection: 'column',
        position: 'relative', overflow: 'hidden', color: '#fff',
        bgcolor: '#1E1B4B',
        backgroundImage: `
          radial-gradient(800px 520px at 90% -10%, rgba(168,85,247,0.55), transparent 60%),
          radial-gradient(700px 520px at -10% 110%, rgba(59,130,246,0.45), transparent 60%),
          radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px),
          linear-gradient(150deg, #1E1B4B 0%, #312E81 50%, #3B0764 100%)`,
        backgroundSize: 'auto, auto, 22px 22px, auto',
        px: { md: 6, lg: 9 }, py: { md: 5, lg: 6 },
      }}>
        <Logo dark />

        <Box sx={{ my: 'auto', maxWidth: 560 }}>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}>
            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 1.5, py: 0.6, mb: 3,
              borderRadius: 99, border: '1px solid rgba(255,255,255,0.14)', bgcolor: 'rgba(255,255,255,0.04)' }}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#34D399',
                boxShadow: '0 0 0 4px rgba(52,211,153,0.18)' }} />
              <Typography sx={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>
                Academic management platform
              </Typography>
            </Box>

            <Typography component="h1" sx={{
              fontSize: { md: '2.6rem', lg: '3.25rem' }, fontWeight: 800, lineHeight: 1.08,
              letterSpacing: '-0.035em', mb: 2.5,
            }}>
              Everything your campus runs on,{' '}
              <Box component="span" sx={{
                background: 'linear-gradient(90deg, #A5B4FC 0%, #60A5FA 50%, #5EEAD4 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>
                in one place.
              </Box>
            </Typography>
            <Typography sx={{ fontSize: '1.02rem', color: 'rgba(255,255,255,0.62)', lineHeight: 1.65, maxWidth: 470 }}>
              Students, faculty and administrators share one workspace for classes, results, fees and more.
            </Typography>
          </motion.div>

          <Box sx={{ mt: 5, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
            {MODULES.map(({ icon: Icon, title, text, rgb }, i) => (
              <motion.div key={title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25 + i * 0.08, ease: 'easeOut' }}>
                <Box sx={{
                  height: '100%', p: 2.25, borderRadius: '16px',
                  background: `linear-gradient(145deg, rgba(${rgb},0.22) 0%, rgba(${rgb},0.06) 100%)`,
                  border: `1px solid rgba(${rgb},0.35)`,
                  boxShadow: `inset 0 1px 0 rgba(255,255,255,0.06)`,
                  transition: 'transform .2s, box-shadow .2s, border-color .2s',
                  '&:hover': { transform: 'translateY(-2px)', borderColor: `rgba(${rgb},0.6)`,
                    boxShadow: `0 12px 30px rgba(${rgb},0.25), inset 0 1px 0 rgba(255,255,255,0.08)` },
                }}>
                  <Box sx={{ width: 36, height: 36, borderRadius: '10px', display: 'grid', placeItems: 'center', mb: 1.5,
                    background: `rgb(${rgb})`, color: '#fff', boxShadow: `0 6px 16px rgba(${rgb},0.45)` }}>
                    <Icon size={17} />
                  </Box>
                  <Typography sx={{ fontSize: '0.9rem', fontWeight: 600, mb: 0.4, color: '#fff' }}>{title}</Typography>
                  <Typography sx={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.68)', lineHeight: 1.5 }}>{text}</Typography>
                </Box>
              </motion.div>
            ))}
          </Box>
        </Box>

        <Typography sx={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.38)' }}>
          © {new Date().getFullYear()} University ERP · Secure role-based access
        </Typography>
      </Box>

      {/* ── RIGHT: form panel ─────────────────────────────────────────── */}
      <Box sx={{ flex: { xs: '1 1 100%', md: '1 1 44%' }, minWidth: 0, height: '100%', overflowY: 'auto',
        display: 'flex', flexDirection: 'column', bgcolor: '#FAF9FF',
        backgroundImage: 'radial-gradient(600px 400px at 100% 0%, rgba(167,139,250,0.14), transparent 70%), radial-gradient(500px 400px at 0% 100%, rgba(96,165,250,0.10), transparent 70%)' }}>
        <Box sx={{ display: { xs: 'block', md: 'none' }, px: 3, pt: 3 }}><Logo /></Box>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          style={{ margin: 'auto 0', width: '100%' }}>
          <Box sx={{ width: '100%', maxWidth: 420, mx: 'auto', px: 3, py: { xs: 4, md: 6 } }}>

            <Typography component="h2" sx={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.025em',
              color: '#0F172A', mb: 0.75 }}>
              Sign in
            </Typography>
            <Typography sx={{ color: '#64748B', fontSize: '0.92rem', mb: 4 }}>
              Welcome back. Enter your details to continue.
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: '10px', fontSize: '0.85rem' }}>{error}</Alert>}

            <Box component="form" onSubmit={handleSubmit} noValidate={false}>
              <Box sx={{ mb: 2.25 }}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <TextField id="email" fullWidth type="email" placeholder="you@university.edu"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required autoFocus autoComplete="email" sx={fieldSx} />
              </Box>

              <Box sx={{ mb: 3 }}>
                <FieldLabel htmlFor="password" action={
                  <Typography component="button" type="button"
                    onClick={() => toast('Please contact the university IT helpdesk or the administrator to reset your password.', { icon: '🔑' })}
                    sx={{ fontSize: '0.8rem', color: '#4F46E5', fontWeight: 600, background: 'none', border: 'none',
                      cursor: 'pointer', p: 0, '&:hover': { textDecoration: 'underline' } }}>
                    Forgot password?
                  </Typography>
                }>Password</FieldLabel>
                <TextField id="password" fullWidth type={showPass ? 'text' : 'password'} placeholder="••••••••"
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required autoComplete="current-password" sx={fieldSx}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small"
                          aria-label={showPass ? 'Hide password' : 'Show password'}>
                          {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>

              <Button type="submit" fullWidth variant="contained" disabled={loading}
                endIcon={!loading && !demoLoading ? <ArrowRight size={17} /> : null}
                sx={{ py: 1.35, borderRadius: '10px', fontWeight: 600, fontSize: '0.95rem',
                  background: '#0F172A !important', color: '#fff',
                  '&:hover': { background: '#1E293B !important' },
                  '&.Mui-disabled': { color: 'rgba(255,255,255,0.7)', background: '#334155 !important' } }}>
                {loading && !demoLoading ? <CircularProgress size={20} color="inherit" /> : 'Sign in'}
              </Button>
            </Box>

            {/* ── Demo accounts ─────────────────────────────────────────── */}
            <Box sx={{ mt: 4.5, pt: 3.5, borderTop: '1px solid #F1F5F9' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
                <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                  Try a demo account
                </Typography>
                <Typography sx={{ fontSize: '0.74rem', color: '#94A3B8' }}>
                  Password: <Box component="span" sx={{ fontFamily: 'ui-monospace, monospace', color: '#475569' }}>
                    {activeRole.password}
                  </Box>
                </Typography>
              </Box>

              {/* Role tabs */}
              <Box role="tablist" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.5, p: 0.5,
                bgcolor: '#F1F5F9', borderRadius: '11px', mb: 1.5 }}>
                {DEMO_ROLES.map(({ key, label, icon: Icon, color, users }) => {
                  const active = key === roleKey
                  return (
                    <Box key={key} component="button" type="button" role="tab" aria-selected={active}
                      onClick={() => setRoleKey(key)}
                      sx={{ position: 'relative', border: 'none', cursor: 'pointer', borderRadius: '8px', py: 0.9,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75,
                        font: 'inherit', fontSize: '0.82rem', fontWeight: 600,
                        bgcolor: 'transparent', color: active ? '#0F172A' : '#64748B',
                        '&:hover': { color: '#0F172A' } }}>
                      {active && (
                        <motion.div layoutId="role-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                          style={{ position: 'absolute', inset: 0, borderRadius: 8, background: '#fff',
                            boxShadow: '0 1px 3px rgba(15,23,42,0.1)' }} />
                      )}
                      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        <Icon size={14} color={active ? color : 'currentColor'} />
                        {label}
                        <Box component="span" sx={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 500 }}>{users.length}</Box>
                      </Box>
                    </Box>
                  )
                })}
              </Box>

              {/* Users of the selected role */}
              <AnimatePresence mode="wait">
                <motion.div key={roleKey} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
                  <Box sx={{ border: '1px solid #EEF2F6', borderRadius: '12px', overflow: 'hidden' }}>
                    {activeRole.users.map(({ name, email, meta }, i) => (
                      <Box key={email} component="button" type="button" disabled={loading}
                        onClick={() => handleDemo(email, activeRole.password)}
                        sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1.15,
                          border: 'none', borderTop: i ? '1px solid #F1F5F9' : 'none', bgcolor: '#fff',
                          font: 'inherit', textAlign: 'left', cursor: loading ? 'default' : 'pointer',
                          transition: 'background .15s',
                          '&:hover:not(:disabled)': { bgcolor: '#F8FAFC' },
                          '&:hover:not(:disabled) .go': { opacity: 1, transform: 'translateX(0)', color: activeRole.color },
                          '&:disabled': { opacity: demoLoading === email ? 1 : 0.55 } }}>
                        <Box sx={{ width: 34, height: 34, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center',
                          fontSize: '0.75rem', fontWeight: 700, color: activeRole.color, bgcolor: activeRole.color + '14' }}>
                          {initials(name)}
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography sx={{ fontSize: '0.87rem', fontWeight: 600, color: '#0F172A', lineHeight: 1.3 }}>
                            {name}
                          </Typography>
                          <Typography sx={{ fontSize: '0.76rem', color: '#94A3B8', lineHeight: 1.3,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {meta || email}
                          </Typography>
                        </Box>
                        {demoLoading === email
                          ? <CircularProgress size={16} sx={{ color: activeRole.color }} />
                          : <Box className="go" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.76rem',
                              fontWeight: 600, color: '#94A3B8', opacity: 1, transform: 'translateX(-3px)', transition: 'all .15s' }}>
                              Sign in <ArrowRight size={14} />
                            </Box>}
                      </Box>
                    ))}
                  </Box>
                </motion.div>
              </AnimatePresence>
            </Box>

            <Typography sx={{ mt: 4, textAlign: 'center', fontSize: '0.85rem', color: '#64748B' }}>
              Don&rsquo;t have an account?{' '}
              <Typography component={Link} to="/register"
                sx={{ color: '#4F46E5', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                Create one
              </Typography>
            </Typography>
          </Box>
        </motion.div>
      </Box>
    </Box>
  )
}
