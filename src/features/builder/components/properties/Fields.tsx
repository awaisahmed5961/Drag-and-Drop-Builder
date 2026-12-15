import { useId, useState } from 'react'
import { colors, lengths, limits, webAddress } from '../../validation/properties'

interface Field<T> {
  label: string
  value: T
  onChange: (value: T) => void
}

// Only unfinished, invalid input lives here. Valid values always come from Redux.
function useDraft(value: string, commit: (raw: string) => boolean) {
  const [invalid, setInvalid] = useState<string | null>(null)
  const errorId = useId()
  return {
    errorId,
    invalid: invalid !== null,
    input: {
      value: invalid ?? value,
      'aria-invalid': invalid !== null,
      'aria-describedby': invalid !== null ? errorId : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const raw = event.target.value
        setInvalid(commit(raw) ? null : raw)
      },
      onBlur: () => setInvalid(null),
    },
  }
}

export function StringField({ label, value, onChange, maxLength, multiline = false }: Field<string> & { maxLength: number; multiline?: boolean }) {
  const props = { maxLength, value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) }
  return <label>{label}{multiline ? <textarea rows={4} {...props} /> : <input {...props} />}</label>
}

export function AddressField({ label, value, onChange }: Field<string>) {
  const draft = useDraft(value, raw => {
    if (!webAddress.safeParse(raw).success) return false
    onChange(raw)
    return true
  })
  return (
    <div>
      <label>{label}<input {...draft.input} maxLength={lengths.url} inputMode="url" placeholder="https://example.com" /></label>
      {draft.invalid && <small role="status" id={draft.errorId}>Use http://, https:// or a path starting with /.</small>}
    </div>
  )
}

export function ColorField({ label, value, onChange }: Field<string>) {
  const draft = useDraft(value, raw => {
    if (!colors.safeParse(raw).success) return false
    onChange(raw)
    return true
  })
  const id = useId()
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="color-control">
        <input type="color" aria-label={label + ' picker'} value={value}
          onChange={e => onChange(e.target.value)} />
        <input id={id} {...draft.input} spellCheck={false} />
      </div>
      {draft.invalid && <small role="status" id={draft.errorId}>Use six hex digits, for example #6946e9.</small>}
    </div>
  )
}

type PixelProps = (Field<number> & { kind: Exclude<keyof typeof limits, 'dimension'> }) |
  (Field<number | null> & { kind: 'dimension' })

export function PixelField(props: PixelProps & { compactLabel?: string }) {
  const { min, max } = limits[props.kind]
  const draft = useDraft(String(props.value ?? ''), raw => {
    if (raw === '' && props.kind === 'dimension') {
      props.onChange(null)
      return true
    }
    const n = Number(raw)
    if (!/^\d+$/.test(raw) || n < min || n > max) return false
    props.onChange(n)
    return true
  })
  return (
    <div>
      <label>{props.compactLabel ?? (props.label + ' (px)')}
        <input {...draft.input} aria-label={props.compactLabel !== undefined ? props.label + ' (px)' : undefined}
          inputMode="numeric" placeholder={props.kind === 'dimension' ? 'Auto' : ''} />
      </label>
      {draft.invalid && <small role="status" id={draft.errorId}>Enter a whole number from {min} to {max}.</small>}
    </div>
  )
}

export function Choice<T extends string>({ label, value, options, onChange }: Field<T> & { options: readonly T[] }) {
  return (
    <label>{label}
      <select value={value} onChange={event => {
        const option = options.find(item => item === event.target.value)
        if (option) onChange(option)
      }}>
        {options.map(item => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
      </select>
    </label>
  )
}

interface Size {
  width: number | null
  height: number | null
}

export function Dimensions({ width, height, change }: Size & { change: (patch: Partial<Size>) => void }) {
  return (
    <div className="dimensions">
      <PixelField label="Width" kind="dimension" value={width} onChange={width => change({ width })} />
      <PixelField label="Height" kind="dimension" value={height} onChange={height => change({ height })} />
    </div>
  )
}
