import type { Block, BlockId } from '../types'

export function subtreeIds(blocks: readonly Block[], root: BlockId) {
  const children = new Map<BlockId, BlockId[]>()
  for (const { id, parentId } of blocks) {
    if (parentId === null) continue
    const siblings = children.get(parentId) ?? []
    siblings.push(id)
    children.set(parentId, siblings)
  }

  // Set iteration also visits newly added descendants.
  const ids = new Set([root])
  for (const id of ids) {
    for (const child of children.get(id) ?? []) ids.add(child)
  }
  return ids
}

export function canPlace(blocks: readonly Block[], type: Block['type'], parentId: BlockId | null, column?: number) {
  if (parentId === null) return column === undefined
  const parent = blocks.find(item => item.id === parentId)
  if (column === undefined) return parent?.type === 'container'
  return parent?.type === 'columns' && type !== 'columns' && type !== 'container' &&
    Number.isInteger(column) && column >= 1 && column <= Number(parent.props.count)
}
