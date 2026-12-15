import { blockSchema } from '../validation/layout'
import { nanoid } from '@reduxjs/toolkit'
import type { Block, BlockType } from '../types'

export function createBlock(type: BlockType): Block {
  const base = { id: nanoid(), parentId: null }
  switch (type) {
    case 'paragraph': return blockSchema.parse({ ...base, type, props: { text: 'Write a paragraph to tell your story.' } })
    case 'heading': return blockSchema.parse({ ...base, type, props: { text: 'Section heading' } })
    case 'columns': return blockSchema.parse({ ...base, type, props: { first: '', second: '', third: '' } })
    case 'divider':
    case 'spacer': return blockSchema.parse({ ...base, type, props: {} })
    case 'text': return blockSchema.parse({ ...base, type, props: { text: 'Add your text here' } })
    case 'image': return blockSchema.parse({ ...base, type, props: { src: '', alt: '' } })
    case 'button': return blockSchema.parse({ ...base, type, props: { label: 'Click me', href: '' } })
    case 'container': return blockSchema.parse({ ...base, type, props: { direction: 'column' } })
  }
}
