import { Link2, Unlink2 } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Appearance, BlockOf } from '../../types'
import { PixelField } from './Fields'

type Four = Exclude<Appearance['borderRadius'], number>
// Show corners in reading order while storing them clockwise for CSS.
const corners = [['Top left', 0], ['Top right', 1], ['Bottom left', 3], ['Bottom right', 2]] as const
const sides = [['Top', 0], ['Right', 1], ['Bottom', 2], ['Left', 3]] as const

interface EdgeProps {
  kind: 'borderRadius' | 'borderWidth' | 'padding'
  label: string
  value: number | Four
  onChange: (value: number | Four) => void
  linkedFields?: ReactNode
}

export function EdgeFields({ kind, label, value, onChange, linkedFields }: EdgeProps) {
  const radius = kind === 'borderRadius'
  const names = radius ? corners : sides
  const linked = typeof value === 'number'
  const action = (linked ? 'Unlink ' : 'Link ') + label.toLowerCase()
  const Icon = linked ? Link2 : Unlink2
  return (
    <div className="edge-fields">
      <div className="edge-heading">
        <span>{label} (px)</span>
        <button type="button" className="edge-toggle" aria-label={action}
          title={linked ? action : action + (linkedFields ? ' using top and left' : ' using ' + names[0][0].toLowerCase())}
          onClick={() => onChange(linked ? [value, value, value, value] : value[0])}>
          <Icon size={15} aria-hidden="true" />{linked ? 'Unlink' : 'Link'}
        </button>
      </div>
      {linked ? linkedFields ?? (
        <PixelField compactLabel="" label={label} kind={kind} value={value} onChange={onChange} />
      ) : (
        <div className="edge-grid">
          {names.map(([name, index]) => (
            <PixelField key={name} compactLabel={name} label={name + ' ' + (radius ? 'radius' : label.toLowerCase())}
              kind={kind} value={value[index]} onChange={px => {
                const next: Four = [...value]
                next[index] = px
                onChange(next)
              }} />
          ))}
        </div>
      )}
    </div>
  )
}

type ButtonPadding = Pick<BlockOf<'button'>['props'], 'paddingX' | 'paddingY'>

export function ButtonPaddingFields({ value, change }: {
  value: ButtonPadding
  change: (patch: Partial<ButtonPadding>) => void
}) {
  const { paddingX, paddingY } = value
  const [left, right] = typeof paddingX === 'number' ? [paddingX, paddingX] : paddingX
  const [top, bottom] = typeof paddingY === 'number' ? [paddingY, paddingY] : paddingY
  const linked = typeof paddingX === 'number' && typeof paddingY === 'number'
  return (
    <EdgeFields label="Padding" kind="padding" value={linked ? top : [top, right, bottom, left]}
      onChange={next => {
        if (typeof next === 'number') change({ paddingX: left, paddingY: top })
        else if (linked) change({ paddingX: [left, right], paddingY: [top, bottom] })
        else change({ paddingX: [next[3], next[1]], paddingY: [next[0], next[2]] })
      }}
      linkedFields={<div className="edge-grid">
        <PixelField compactLabel="Horizontal" label="Horizontal padding" kind="padding" value={left} onChange={paddingX => change({ paddingX })} />
        <PixelField compactLabel="Vertical" label="Vertical padding" kind="padding" value={top} onChange={paddingY => change({ paddingY })} />
      </div>} />
  )
}
