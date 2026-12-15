import type { z } from 'zod'
import type { blockSchema, layoutSchema } from '../validation/layout'

import type { appearance } from '../validation/properties'

export type Appearance = z.infer<typeof appearance>
export type Layout = z.infer<typeof layoutSchema>
export type Block = z.infer<typeof blockSchema>
export type BlockId = Block['id']
export type BlockType = Block['type']
export type BlockOf<K extends BlockType> = Extract<Block, { type: K }>
export type TextBlock = BlockOf<'text'>
export type ImageBlock = BlockOf<'image'>
export type ButtonBlock = BlockOf<'button'>
export type ContainerBlock = BlockOf<'container'>

export type BlockUpdate = {
  [K in BlockType]: {
    id: BlockId
    type: K
    changes: Partial<BlockOf<K>['props']>
  }
}[BlockType]

export interface BlockMove {
  column?: number | undefined
  id: BlockId
  parentId: BlockId | null
  index: number
}
