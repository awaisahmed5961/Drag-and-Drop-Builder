import type { Appearance, TextBlock } from '../../types'
import { borderStyle, fontWeight, shadow } from '../../validation/properties'
import { Choice, ColorField, PixelField } from './Fields'

interface Fields<T> {
  value: T
  change: (patch: Partial<T>) => void
}

export function AppearanceFields({ value, change }: Fields<Appearance>) {
  return (
    <fieldset className="style-fields">
      <legend>Border &amp; shadow</legend>
      <PixelField label="Border radius" kind="borderRadius" value={value.borderRadius}
        onChange={borderRadius => change({ borderRadius })} />
      <PixelField label="Border width" kind="borderWidth" value={value.borderWidth}
        onChange={borderWidth => change({ borderWidth })} />
      {value.borderWidth > 0 && <>
        <Choice label="Border style" options={borderStyle.options} value={value.borderStyle}
          onChange={borderStyle => change({ borderStyle })} />
        <ColorField label="Border color" value={value.borderColor}
          onChange={borderColor => change({ borderColor })} />
      </>}
      <Choice label="Shadow" options={shadow.options} value={value.shadow}
        onChange={shadow => change({ shadow })} />
    </fieldset>
  )
}

export function FontFields({ value, change }: Fields<Pick<TextBlock['props'], 'fontSize' | 'fontWeight'>>) {
  return (
    <div className="dimensions">
      <PixelField label="Font size" kind="fontSize" value={value.fontSize}
        onChange={fontSize => change({ fontSize })} />
      <Choice label="Weight" options={fontWeight.options} value={value.fontWeight}
        onChange={fontWeight => change({ fontWeight })} />
    </div>
  )
}
