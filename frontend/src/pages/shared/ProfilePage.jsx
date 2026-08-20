import { useState } from 'react'
import { Box, Card, Typography, Avatar, Grid, TextField, Button, Divider, Chip } from '@mui/material'
import { User, Mail, Phone, Shield, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import { useAuth } from '../../context/AuthContext'

export default function ProfilePage() {
  const { user } = useAuth()
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName:  user?.lastName  || '',
    phone:     user?.phone     || '',
  })
  const [saving, setSaving] = useState(false)

  const roleColor = { ADMIN: '#4F46E5', FACULTY: '#2563EB', STUDENT: '#14B8A6' }
  const roleBg    = { ADMIN: '#EDE9FE', FACULTY: '#DBEAFE', STUDENT: '#CCFBF1' }

  const handleSave = async () => {
    setSaving(true)
    setTimeout(() => {
      toast.success('Profile updated successfully')
      setSaving(false)
    }, 800)
  }

  return (
    <Box className="page-fade-in">
      <PageHeader title="My Profile" subtitle="Manage your account information" />

      <Grid container spacing={3}>
        {/* Avatar card */}
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, textAlign: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Avatar sx={{ width: 96, height: 96, bgcolor: '#2563EB', mx: 'auto', mb: 2,
              fontSize: '2rem', fontWeight: 700 }}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </Avatar>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography sx={{ color: '#6B7280', fontSize: '0.875rem', mb: 2 }}>{user?.email}</Typography>
            <Chip label={user?.role} size="small"
              sx={{ bgcolor: roleBg[user?.role], color: roleColor[user?.role],
                fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em' }} />

            <Divider sx={{ my: 3 }} />

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, textAlign: 'left' }}>
              {[
                { icon: User,   label: 'Name',  value: `${user?.firstName} ${user?.lastName}` },
                { icon: Mail,   label: 'Email', value: user?.email },
                { icon: Phone,  label: 'Phone', value: user?.phone || 'Not set' },
                { icon: Shield, label: 'Role',  value: user?.role },
              ].map(({ icon: Icon, label, value }) => (
                <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{ width: 32, height: 32, borderRadius: '8px', bgcolor: '#F8FAFC',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280' }}>
                    <Icon size={14} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', fontWeight: 600,
                      textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</Typography>
                    <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>{value}</Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Card>
        </Grid>

        {/* Edit form */}
        <Grid item xs={12} md={8}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Edit Profile</Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="First Name" value={form.firstName}
                  onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Last Name" value={form.lastName}
                  onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Email" value={user?.email || ''} disabled
                  helperText="Email cannot be changed" />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Phone" value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2.5 }}>Change Password</Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField fullWidth label="Current Password" type="password" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="New Password" type="password" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Confirm New Password" type="password" />
              </Grid>
            </Grid>

            <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
              <Button variant="contained" startIcon={<Save size={16} />}
                onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </Button>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
