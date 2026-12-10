import { Box, Typography, Button } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, Home } from 'lucide-react'
import { motion } from 'framer-motion'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #F5F3FF 0%, #EEF2FF 50%, #DBEAFE 100%)',
      p: 2, textAlign: 'center',
    }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Box sx={{ width: 88, height: 88, borderRadius: '24px', mx: 'auto', mb: 3,
          background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 16px 40px rgba(79,70,229,0.25)' }}>
          <GraduationCap size={40} color="#fff" />
        </Box>
        <Typography sx={{ fontSize: '5rem', fontWeight: 800, color: '#4F46E5', lineHeight: 1 }}>404</Typography>
        <Typography variant="h5" sx={{ fontWeight: 700, mt: 1, mb: 1, color: '#111827' }}>
          Page not found
        </Typography>
        <Typography sx={{ color: '#6B7280', mb: 4, maxWidth: 360, mx: 'auto' }}>
          The page you&rsquo;re looking for doesn&rsquo;t exist or has been moved.
        </Typography>
        <Button variant="contained" startIcon={<Home size={16} />}
          onClick={() => navigate('/')}
          sx={{ borderRadius: '12px', px: 3, py: 1.3 }}>
          Back to Dashboard
        </Button>
      </motion.div>
    </Box>
  )
}
