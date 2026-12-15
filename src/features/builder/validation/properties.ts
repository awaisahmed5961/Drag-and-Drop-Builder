import { z } from 'zod'

export const colors = z.string().regex(/^#[0-9a-f]{6}$/i, 'Use six hex digits, e.g. #6946e9.')
export const alignment = z.enum(['left', 'center', 'right'])
export const objectFit = z.enum(['cover', 'contain', 'fill', 'none', 'scale-down'])
export const limits = {
  borderRadius: { min: 0, max: 1024 },
  borderWidth: { min: 0, max: 24 },
  fontSize: { min: 8, max: 200 },
  space: { min: 1, max: 512 },
  thickness: { min: 1, max: 32 },
  gap: { min: 0, max: 64 },
  padding: { min: 0, max: 256 },
  dimension: { min: 1, max: 4096 },
}
function pixels({ min, max }: { min: number; max: number }) {
  return z.int().min(min).max(max)
}

export const lengths = { text: 3000, label: 256, alt: 512, url: 2048 }
export const webAddress = z.string().max(lengths.url).refine(value => {
  if (!value) return true
  if (/[\s\\\u0000-\u001f]/.test(value)) return false
  if (value.startsWith('/') && !value.startsWith('//')) return true
  if (!/^https?:\/\/[^/]/i.test(value) || !URL.canParse(value)) return false
  const url = new URL(value)
  return !url.username && !url.password
}, 'Enter an HTTP(S) URL or a path starting with /.')

const dimensions = {
  width: pixels(limits.dimension).nullable().default(null),
  height: pixels(limits.dimension).nullable().default(null),
}

export const borderStyle = z.enum(['solid', 'dashed', 'dotted'])
export const shadow = z.enum(['none', 'soft', 'medium', 'strong'])
export const fontWeight = z.enum(['regular', 'medium', 'semibold', 'bold'])
export const objectPosition = z.enum(['center', 'top', 'bottom', 'left', 'right'])

// A single value links all sides. Tuples follow CSS shorthand order.
function fourSides(range: { min: number; max: number }) {
  const px = pixels(range)
  return z.union([px, z.tuple([px, px, px, px])])
}

const pad = pixels(limits.padding)
const axisPadding = z.union([pad, z.tuple([pad, pad])])

export const appearance = z.strictObject({
  borderRadius: fourSides(limits.borderRadius).default(8),
  borderWidth: fourSides(limits.borderWidth).default(0),
  borderStyle: borderStyle.default('solid'),
  borderColor: colors.default('#202438'),
  shadow: shadow.default('none'),
})

export const textProps = z.strictObject({
  text: z.string().max(lengths.text),
  fontWeight: fontWeight.default('regular'),
  fontSize: pixels(limits.fontSize).default(16),
  color: colors.default('#202438'),
  align: alignment.default('left'),
})

export const imageProps = z.strictObject({
  ...appearance.shape,
  borderRadius: fourSides(limits.borderRadius).default(0),
  align: alignment.default('left'),
  objectPosition: objectPosition.default('center'),
  src: webAddress,
  alt: z.string().max(lengths.alt),
  ...dimensions,
  objectFit: objectFit.default('cover'),
})

export const buttonProps = z.strictObject({
  ...appearance.shape,
  fontWeight: fontWeight.default('semibold'),
  fontSize: pixels(limits.fontSize).default(13),
  paddingX: axisPadding.default(16),
  paddingY: axisPadding.default(9),
  label: z.string().max(lengths.label),
  href: webAddress,
  backgroundColor: colors.default('#6946e9'),
  color: colors.default('#ffffff'),
  align: alignment.default('left'),
})

export const containerProps = z.strictObject({
  ...appearance.shape,
  borderWidth: fourSides(limits.borderWidth).default(1),
  borderStyle: borderStyle.default('dashed'),
  borderColor: colors.default('#bec2d2'),
  direction: z.enum(['row', 'column']),
  backgroundColor: colors.default('#ffffff'),
  padding: fourSides(limits.padding).default(24),
  ...dimensions,
})

export const headingLevel = z.enum(['h1', 'h2', 'h3', 'h4'])
export const headingProps = textProps.extend({
  fontWeight: fontWeight.default('bold'),
  level: headingLevel.default('h2'),
  fontSize: pixels(limits.fontSize).default(32),
})
export const paragraphProps = textProps.extend({
  lineHeight: z.enum(['1.25', '1.5', '1.75', '2']).default('1.75'),
})
export const columnCount = z.enum(['2', '3'])
export const columnsProps = z.strictObject({
  count: columnCount.default('2'),
  gap: pixels(limits.gap).default(16),
  first: z.string().max(1000),
  second: z.string().max(1000),
  third: z.string().max(1000).default('Third column'),
})
export const dividerProps = z.strictObject({
  color: colors.default('#b7bdcc'),
  thickness: pixels(limits.thickness).default(1),
})
export const spacerProps = z.strictObject({
  height: pixels(limits.space).default(32),
})
