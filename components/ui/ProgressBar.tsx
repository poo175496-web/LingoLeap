'use client'

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface ProgressBarProps {
  progress: number // 0-1
  color?: 'green' | 'blue' | 'orange' | 'red'
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  className?: string
}

const colors = {
  green: 'bg-[#58CC02]',
  blue: 'bg-[#1CB0F6]',
  orange: 'bg-[#FF9600]',
  red: 'bg-[#FF4B4B]',
}

const sizes = {
  sm: 'h-2',
  md: 'h-3',
  lg: 'h-4',
}

export default function ProgressBar({
  progress,
  color = 'green',
  size = 'md',
  showLabel = false,
  className,
}: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, progress * 100))

  return (
    <div className={cn('w-full', className)}>
      <div className={cn('w-full rounded-full bg-gray-200 overflow-hidden', sizes[size])}>
        <motion.div
          className={cn('h-full rounded-full', colors[color])}
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
      {showLabel && (
        <p className="text-xs text-gray-500 mt-1 text-right">{Math.round(percent)}%</p>
      )}
    </div>
  )
}
