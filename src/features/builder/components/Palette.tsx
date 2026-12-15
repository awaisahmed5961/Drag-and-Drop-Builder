import { memo, useState } from 'react'
import { useAppSelector } from '../../../app/hooks'
import { selectBlocks } from '../store/selectors'
import { MAX_BLOCKS } from '../validation/layout'
import { useDraggable } from '@dnd-kit/core'
import { Heading, Pilcrow, Columns2, Minus, UnfoldVertical, Box, GripVertical, Image, Keyboard, LayoutGrid, MousePointerClick, Type } from 'lucide-react'
import type { BlockType } from '../types'

const tools = {
  text: { label: 'Text', Icon: Type },
  image: { label: 'Image', Icon: Image },
  button: { label: 'Button', Icon: MousePointerClick },
  container: { label: 'Container', Icon: Box },
  heading: { label: 'Heading', Icon: Heading },
  paragraph: { label: 'Paragraph', Icon: Pilcrow },
  columns: { label: 'Columns', Icon: Columns2 },
  divider: { label: 'Divider', Icon: Minus },
  spacer: { label: 'Spacer', Icon: UnfoldVertical },
}

const groups = {
  Basic: ['text', 'image', 'button', 'container'],
  Typography: ['heading', 'paragraph'],
  Layout: ['columns', 'divider', 'spacer'],
} satisfies Record<string, BlockType[]>
const categories = Object.keys(groups) as (keyof typeof groups)[]

export function BlockLabel({ type }: { type: BlockType }) {
  const { label, Icon } = tools[type]
  return <><span className={'symbol ' + type}><Icon size={21} /></span>{label}</>
}

type PaletteProps = { onInsert: (type: BlockType) => void }

function Tile({ type, onInsert }: PaletteProps & { type: BlockType }) {
  const drag = useDraggable({ id: 'palette:' + type, data: { type } })
  return (
    <button ref={drag.setNodeRef} {...drag.attributes} {...drag.listeners}
      className="tile" onClick={() => onInsert(type)} aria-label={'Add ' + tools[type].label}>
      <GripVertical className="dots" size={15} />
      <BlockLabel type={type} />
    </button>
  )
}

export const Palette = memo(function Palette({ onInsert }: PaletteProps) {
  const [category, setCategory] = useState<keyof typeof groups>('Basic')
  const full = useAppSelector(state => selectBlocks(state).length >= MAX_BLOCKS)
  return (
    <aside className="palette" aria-label="Block palette">
      <h2><LayoutGrid /> Blocks</h2>
      <p className={full ? 'limit' : undefined} role="status">{full ? 'Block limit reached. Remove a block to add another.' : 'Drag or click to add a block.'}</p>
      {!full && <>
        <div className="palette-groups" role="group" aria-label="Block categories">
          {categories.map(name => <button key={name} aria-pressed={category === name}
            onClick={() => setCategory(name)}>{name}</button>)}
        </div>
        {categories.map(name => (
          <section key={name} className="block-group" aria-label={name} data-current={category === name}>
            <h3>{name}</h3>
            <div className="tiles">
              {groups[name].map(type => <Tile key={type} type={type} onInsert={onInsert} />)}
            </div>
          </section>
        ))}
      </>}
      <div className="shortcuts">
        <h3><Keyboard size={17} /> Keyboard shortcuts</h3>
        <p>Pick up / drop <kbd>Space</kbd></p>
        <p>Move block <span><kbd>↑</kbd> <kbd>↓</kbd></span></p>
        <p>Cancel drag <kbd>Esc</kbd></p>
        <p>Delete block <kbd>Del</kbd></p>
      </div>
    </aside>
  )
})
