import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Box, Card, TextField, Button, Typography, InputAdornment,
  IconButton, Alert, CircularProgress, Select, MenuItem, FormControl, InputLabel } from '@mui/material'
import { Eye, EyeOff, Mail, Lock, User, Phone, GraduationCap } from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { authAPI } from '../../services/api'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm]         = useState({ firstName:'', lastName:'', email:'', password:'', phone:'', role:'STUDENT' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await authAPI.register(form)
      toast.success('Account created successfully!')
      // auto-login
      const user = await login(form.email, form.password)
      if (user.role === 'ADMIN')   navigate('/admin/dashboard')
      else if (user.role === 'FACULTY') navigate('/faculty/dashboard')
      else navigate('/student/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #F5F3FF 0%, #EEF2FF 50%, #DBEAFE 100%)', p: 2 }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card sx={{ width: { xs: '100%', sm: 480 }, borderRadius: '28px',
          boxShadow: '0 32px 80px rgba(79,70,229,0.15)', p: { xs: 3, sm: 5 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: '12px',
              background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <GraduationCap size={22} color="#fff" />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: '#111827', lineHeight: 1.1 }}>University ERP</Typography>
              <Typography sx={{ fontSize: '0.7rem', color: '#6B7280' }}>Create your account</Typography>
            </Box>
          </Box>

          <Typography variant="h4" sx={{ fontWeight: 800, color: '#111827', mb: 0.5 }}>Create account</Typography>
          <Typography sx={{ color: '#6B7280', mb: 3, fontSize: '0.9rem' }}>Join the university portal</Typography>

          {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: '12px' }}>{error}</Alert>}

          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField fullWidth label="First Name" value={form.firstName} onChange={set('firstName')} required
                InputProps={{ startAdornment: <InputAdornment position="start"><User size={16} color="#9CA3AF" /></InputAdornment> }} />
              <TextField fullWidth label="Last Name" value={form.lastName} onChange={set('lastName')} required />
            </Box>

            <TextField fullWidth label="Email address" type="email" value={form.email} onChange={set('email')} required
              InputProps={{ startAdornment: <InputAdornment position="start"><Mail size={16} color="#9CA3AF" /></InputAdornment> }} />

            <TextField fullWidth label="Phone" value={form.phone} onChange={set('phone')}
              InputProps={{ startAdornment: <InputAdornment position="start"><Phone size={16} color="#9CA3AF" /></InputAdornment> }} />

            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select value={form.role} onChange={set('role')} label="Role"
                sx={{ borderRadius: '10px' }}>
                <MenuItem value="STUDENT">Student</MenuItem>
                <MenuItem value="FACULTY">Faculty</MenuItem>
                <MenuItem value="ADMIN">Admin</MenuItem>
              </Select>
            </FormControl>

            <TextField fullWidth label="Password" type={showPass ? 'text' : 'password'}
              value={form.password} onChange={set('password')} required
              InputProps={{
                startAdornment: <InputAdornment position="start"><Lock size={16} color="#9CA3AF" /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }} />

            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
              sx={{ mt: 0.5, py: 1.4, borderRadius: '12px', fontWeight: 700, fontSize: '0.95rem' }}>
              {loading ? <CircularProgress size={22} color="inherit" /> : 'Create Account'}
            </Button>
          </Box>

          <Typography sx={{ mt: 3, textAlign: 'center', fontSize: '0.875rem', color: '#6B7280' }}>
            Already have an account?{' '}
            <Typography component={Link} to="/login"
              sx={{ color: '#4F46E5', fontWeight: 600, '&:hover': { color: '#2563EB' } }}>
              Sign in
            </Typography>
          </Typography>
        </Card>
      </motion.div>
    </Box>
  )
}
