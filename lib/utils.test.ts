import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fmtCurrency,
  fmtPct,
  fmtNum,
  fmtAge,
  fmtTimeAgo,
  plColor,
  marginColor,
} from './utils'

describe('fmtCurrency', () => {
  it('returns dash for null and undefined', () => {
    expect(fmtCurrency(null)).toBe('—')
    expect(fmtCurrency(undefined)).toBe('—')
  })

  it('formats zero with currency symbol', () => {
    expect(fmtCurrency(0)).toBe('$0.00')
  })

  it('formats positive USD by default', () => {
    expect(fmtCurrency(1234.5)).toBe('$1,234.50')
  })

  it('formats negative numbers', () => {
    expect(fmtCurrency(-1234.5)).toBe('-$1,234.50')
  })

  it('honors a custom currency', () => {
    expect(fmtCurrency(1234.5, 'EUR')).toBe('€1,234.50')
  })
})

describe('fmtPct', () => {
  it('returns dash for null', () => {
    expect(fmtPct(null)).toBe('—')
  })

  it('formats with default 1 decimal', () => {
    expect(fmtPct(12.345)).toBe('12.3%')
  })

  it('honors a custom decimal count', () => {
    expect(fmtPct(12.345, 2)).toBe('12.35%')
  })
})

describe('fmtNum', () => {
  it('returns dash for null', () => {
    expect(fmtNum(null)).toBe('—')
  })

  it('formats with default 2 decimals', () => {
    expect(fmtNum(3.14159)).toBe('3.14')
  })

  it('honors a custom decimal count', () => {
    expect(fmtNum(3.14159, 4)).toBe('3.1416')
  })
})

describe('fmtAge', () => {
  it('returns dash for null', () => {
    expect(fmtAge(null)).toBe('—')
  })

  it('formats seconds under a minute', () => {
    expect(fmtAge(45)).toBe('45s')
  })

  it('formats minutes under an hour', () => {
    expect(fmtAge(125)).toBe('2m')
  })

  it('formats hours+minutes', () => {
    expect(fmtAge(3661)).toBe('1h 1m')
  })
})

describe('fmtTimeAgo', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2025-01-01T12:00:00Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns dash for null/undefined', () => {
    expect(fmtTimeAgo(null)).toBe('—')
    expect(fmtTimeAgo(undefined)).toBe('—')
    expect(fmtTimeAgo('')).toBe('—')
  })

  it('shows seconds for under a minute', () => {
    expect(fmtTimeAgo('2025-01-01T11:59:30Z')).toBe('30s ago')
  })

  it('shows minutes for under an hour', () => {
    expect(fmtTimeAgo('2025-01-01T11:30:00Z')).toBe('30m ago')
  })

  it('shows hours for under a day', () => {
    expect(fmtTimeAgo('2025-01-01T08:00:00Z')).toBe('4h ago')
  })

  it('shows days for older', () => {
    expect(fmtTimeAgo('2024-12-29T12:00:00Z')).toBe('3d ago')
  })
})

describe('plColor', () => {
  it('returns slate for null', () => {
    expect(plColor(null)).toBe('text-slate-400')
  })

  it('returns emerald for zero or positive', () => {
    expect(plColor(0)).toBe('text-emerald-400')
    expect(plColor(100)).toBe('text-emerald-400')
  })

  it('returns red for negative', () => {
    expect(plColor(-1)).toBe('text-red-400')
  })
})

describe('marginColor', () => {
  it('returns slate for null', () => {
    expect(marginColor(null)).toBe('text-slate-400')
  })

  it('returns emerald at or above 200', () => {
    expect(marginColor(200)).toBe('text-emerald-400')
    expect(marginColor(500)).toBe('text-emerald-400')
  })

  it('returns amber between 150 and 200', () => {
    expect(marginColor(150)).toBe('text-amber-400')
    expect(marginColor(199)).toBe('text-amber-400')
  })

  it('returns red below 150', () => {
    expect(marginColor(149)).toBe('text-red-400')
    expect(marginColor(50)).toBe('text-red-400')
  })
})
