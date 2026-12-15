import { paragraphProps, headingProps, columnsProps, dividerProps, spacerProps, textProps, imageProps, buttonProps, containerProps } from './properties'
import { z } from 'zod'

export const MAX_BLOCKS = 100
const id = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/)
const base = z.strictObject({ id, parentId: id.nullable(), column: z.int().min(1).max(3).optional() })

export const blockSchema = z.discriminatedUnion('type', [
  base.extend({ type: z.literal('paragraph'), props: paragraphProps }),
  base.extend({ type: z.literal('heading'), props: headingProps }),
  base.extend({ type: z.literal('columns'), props: columnsProps }),
  base.extend({ type: z.literal('divider'), props: dividerProps }),
  base.extend({ type: z.literal('spacer'), props: spacerProps }),
  base.extend({
    type: z.literal('text'),
    props: textProps,
  }),
  base.extend({
    type: z.literal('image'),
    props: imageProps,
  }),
  base.extend({
    type: z.literal('button'),
    props: buttonProps,
  }),
  base.extend({
    type: z.literal('container'),
    props: containerProps,
  }),
])

export const layoutSchema = z.strictObject({
  version: z.literal(1),
  blocks: z.array(blockSchema).max(MAX_BLOCKS),
}).superRefine(({ blocks }, ctx) => {
  const byId = new Map(blocks.map(block => [block.id, block]))
  if (byId.size !== blocks.length) {
    ctx.addIssue({ code: 'custom', message: 'Block IDs must be unique' })
    return
  }

  const verified = new Set<string>()
  for (const block of blocks) {
    if (block.parentId === null && block.column !== undefined) {
      ctx.addIssue({ code: 'custom', message: 'A column requires a parent layout' })
      return
    }
    const path = new Set<string>()
    let current = block
    while (current.parentId !== null && !verified.has(current.id)) {
      if (path.has(current.id)) {
        ctx.addIssue({ code: 'custom', message: 'Circular container hierarchy' })
        return
      }
      path.add(current.id)
      const parent = byId.get(current.parentId)
      if (parent?.type === 'columns') {
        if (!current.column || current.column > Number(parent.props.count) ||
            current.type === 'columns' || current.type === 'container') {
          ctx.addIssue({ code: 'custom', message: 'Invalid column placement' })
          return
        }
      } else if (parent?.type !== 'container' || current.column !== undefined) {
        ctx.addIssue({ code: 'custom', message: 'Parent must be an existing container' })
        return
      }
      current = parent
    }
    for (const key of path) verified.add(key)
  }
})
