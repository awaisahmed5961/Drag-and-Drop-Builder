import type { CSSProperties } from 'react'
import type { Appearance, TextBlock } from '../types'

const shadows = {
  none: 'none',
  soft: '0 2px 5px rgb(20 26 51 / 12%)',
  medium: '0 4px 12px rgb(20 26 51 / 18%)',
  strong: '0 8px 20px rgb(20 26 51 / 26%)',
}

export function pixelStyle(value: number | readonly number[]) {
  return typeof value === 'number' ? value : value.map(px => px + 'px').join(' ')
}

export function appearanceStyle(value: Appearance): CSSProperties {
  const { borderRadius, borderWidth, borderColor, borderStyle, shadow } = value
  return {
    borderRadius: pixelStyle(borderRadius),
    borderWidth: pixelStyle(borderWidth),
    borderColor, borderStyle, boxShadow: shadows[shadow],
  }
}

const weights = { regular: 400, medium: 500, semibold: 600, bold: 700 }

export function fontStyle(value: Pick<TextBlock['props'], 'fontSize' | 'fontWeight'>): CSSProperties {
  return { fontSize: value.fontSize, fontWeight: weights[value.fontWeight] }
}
