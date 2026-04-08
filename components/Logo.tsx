'use client'

interface LogoProps {
  size?: number
  showText?: boolean
  textSize?: string
}

export default function Logo({ size = 32, showText = true, textSize = 'text-[18px]' }: LogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size, background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)', borderRadius: 0, boxShadow: '0 4px 12px rgba(99,102,241,0.35)' }}>
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="3" fill="white" />
          <line x1="12" y1="3" x2="12" y2="7" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="12" y1="17" x2="12" y2="21" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="3" y1="12" x2="7" y2="12" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="17" y1="12" x2="21" y2="12" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      {showText && (
        <span className={`font-bold tracking-tight ${textSize}`} style={{ color: '#0f172a' }}>
          Reel<span style={{ color: '#6366f1' }}>Mind</span>
        </span>
      )}
    </div>
  )
}
