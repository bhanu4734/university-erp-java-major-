import { Box, Card, CardContent, Typography, Skeleton } from '@mui/material'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { motion } from 'framer-motion'

export default function StatCard({ title, value, subtitle, icon: Icon,
  color = '#2563EB', bgColor = '#EEF2FF', trend, loading = false, delay = 0 }) {

  const trendIcon = trend > 0
    ? <TrendingUp size={13} /> : trend < 0
    ? <TrendingDown size={13} /> : <Minus size={13} />
  const trendColor = trend > 0 ? '#10B981' : trend < 0 ? '#EF4444' : '#6B7280'

  if (loading) return (
    <Card sx={{ borderRadius: '20px', p: 0.5 }}>
      <CardContent>
        <Skeleton variant="rounded" height={80} />
      </CardContent>
    </Card>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
    >
      <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9',
        boxShadow: '0 2px 8px rgba(0,0,0,0.05)', transition: 'all 0.2s ease',
        '&:hover': { boxShadow: '0 8px 24px rgba(0,0,0,0.09)', transform: 'translateY(-2px)' } }}>
        <CardContent sx={{ p: '20px !important' }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <Box>
              <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#6B7280',
                textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
                {title}
              </Typography>
              <Typography sx={{ fontSize: String(value ?? '').length > 7 ? '1.4rem' : '1.75rem', fontWeight: 700,
                color: '#111827', lineHeight: 1.1, mb: 0.5, whiteSpace: 'nowrap' }}>
                {value}
              </Typography>
              {subtitle && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                  {trend !== undefined && (
                    <Box sx={{ display: 'flex', alignItems: 'center', color: trendColor,
                      fontSize: '0.75rem', fontWeight: 600 }}>
                      {trendIcon} {Math.abs(trend)}%
                    </Box>
                  )}
                  <Typography sx={{ fontSize: '0.78rem', color: '#9CA3AF' }}>
                    {subtitle}
                  </Typography>
                </Box>
              )}
            </Box>
            <Box sx={{ width: 44, height: 44, borderRadius: '12px',
              bgcolor: bgColor, display: 'flex', alignItems: 'center',
              justifyContent: 'center', color, flexShrink: 0 }}>
              <Icon size={20} strokeWidth={2} />
            </Box>
          </Box>
        </CardContent>
      </Card>
    </motion.div>
  )
}
