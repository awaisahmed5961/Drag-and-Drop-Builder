import { useState } from 'react'
import { AppearanceFields, FontFields } from './AppearanceFields'
import type { BlockOf, BlockType } from '../../types'
import { alignment, lengths, objectFit, objectPosition, headingLevel, columnCount, paragraphProps } from '../../validation/properties'
import { AddressField, Choice, ColorField, Dimensions, PixelField, StringField } from './Fields'

interface Editor<K extends BlockType> {
  value: BlockOf<K>['props']
  change: (changes: Partial<BlockOf<K>['props']>) => void
}

export function TextEditor({ value, change }: Editor<'text'>) {
  return <>
    <StringField maxLength={lengths.text} label="Text content" multiline value={value.text} onChange={text => change({ text })} />
    <FontFields value={value} change={change} />
    <ColorField label="Text color" value={value.color} onChange={color => change({ color })} />
    <Choice label="Text alignment" options={alignment.options} value={value.align} onChange={align => change({ align })} />
  </>
}

export function ImageEditor({ value, change }: Editor<'image'>) {
  return <>
    <AddressField label="Image URL" value={value.src} onChange={src => change({ src })} />
    <StringField maxLength={lengths.alt} label="Alternative text" value={value.alt} onChange={alt => change({ alt })} />
    <Dimensions {...value} change={change} />
    <Choice label="Image alignment" options={alignment.options} value={value.align} onChange={align => change({ align })} />
    <Choice label="Object fit" options={objectFit.options} value={value.objectFit} onChange={objectFit => change({ objectFit })} />
    <Choice label="Object position" options={objectPosition.options} value={value.objectPosition}
      onChange={objectPosition => change({ objectPosition })} />
    <AppearanceFields value={value} change={change} />
  </>
}

export function ButtonEditor({ value, change }: Editor<'button'>) {
  return <>
    <StringField maxLength={lengths.label} label="Button label" value={value.label} onChange={label => change({ label })} />
    <ColorField label="Background color" value={value.backgroundColor} onChange={backgroundColor => change({ backgroundColor })} />
    <ColorField label="Text color" value={value.color} onChange={color => change({ color })} />
    <AddressField label="URL" value={value.href} onChange={href => change({ href })} />
    <Choice label="Button alignment" options={alignment.options} value={value.align} onChange={align => change({ align })} />
    <AppearanceFields value={value} change={change} />
    <fieldset className="style-fields">
      <legend>Typography &amp; spacing</legend>
      <FontFields value={value} change={change} />
      <PixelField label="Horizontal padding" kind="padding" value={value.paddingX} onChange={paddingX => change({ paddingX })} />
      <PixelField label="Vertical padding" kind="padding" value={value.paddingY} onChange={paddingY => change({ paddingY })} />
    </fieldset>
  </>
}

export function ContainerEditor({ value, change }: Editor<'container'>) {
  return <>
    <ColorField label="Background color" value={value.backgroundColor} onChange={backgroundColor => change({ backgroundColor })} />
    <PixelField label="Padding" kind="padding" value={value.padding} onChange={padding => change({ padding })} />
    <Dimensions {...value} change={change} />
    <AppearanceFields value={value} change={change} />
  </>
}

export function HeadingEditor({ value, change }: Editor<'heading'>) {
  return <>
    <Choice label="Heading level" options={headingLevel.options} value={value.level} onChange={level => change({ level })} />
    <TextEditor value={value} change={change} />
  </>
}

export function ParagraphEditor({ value, change }: Editor<'paragraph'>) {
  return <>
    <TextEditor value={value} change={change} />
    <Choice label="Line height" options={paragraphProps.shape.lineHeight.unwrap().options}
      value={value.lineHeight} onChange={lineHeight => change({ lineHeight })} />
  </>
}

export function ColumnsEditor({ value, change, thirdOccupied }: Editor<'columns'> & { thirdOccupied: boolean }) {
  // Let the user control the disclosure after opening this block.
  const [initiallyOpen] = useState(() => Boolean(value.first || value.second || value.third))
  return <>
    <Choice label="Column count" options={thirdOccupied ? ['3'] : columnCount.options} value={value.count} onChange={count => change({ count })} />
    {thirdOccupied && <p>Move or remove the blocks in column 3 before switching to two columns.</p>}
    <PixelField label="Column gap"  kind="gap" value={value.gap} onChange={gap => change({ gap })} />
    <p>Drop blocks into each column or use its Add menu.</p>
    <details open={initiallyOpen}>
      <summary>Optional introductory text</summary>
      <StringField multiline label="First column"  maxLength={1000} value={value.first} onChange={first => change({ first })} />
      <StringField multiline label="Second column" maxLength={1000} value={value.second} onChange={second => change({ second })} />
      {value.count === '3' &&
        <StringField multiline label="Third column" maxLength={1000} value={value.third} onChange={third => change({ third })} />}
    </details>
  </>
}

export function DividerEditor({ value, change }: Editor<'divider'>) {
  return <>
    <ColorField label="Line color" value={value.color} onChange={color => change({ color })} />
    <PixelField label="Thickness" kind="thickness" value={value.thickness} onChange={thickness => change({ thickness })} />
  </>
}

export function SpacerEditor({ value, change }: Editor<'spacer'>) {
  return <PixelField label="Height" kind="space" value={value.height} onChange={height => change({ height })} />
}
