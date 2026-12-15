import { appearanceStyle, fontStyle, pixelStyle } from '../utils/blockStyles'
import { shallowEqual } from 'react-redux'
import { memo, useState } from 'react'
import { Columns } from './Columns'
import { Image } from 'lucide-react'
import { useAppSelector } from '../../../app/hooks'
import { selectBlockById, selectChildIds } from '../store/selectors'
import type { BlockId, ContainerBlock, ImageBlock } from '../types'

function Container({ block, preview }: { block: ContainerBlock; preview: boolean }) {
  const children = useAppSelector(state => selectChildIds(state, block.id), shallowEqual)
  const { direction, width, height, padding, backgroundColor } = block.props
  return (
    <span className="container-content" style={{
      ...appearanceStyle(block.props), flexDirection: direction, width: width ?? '100%', height: height ?? 'auto',
      padding: pixelStyle(padding), backgroundColor,
    }}>
      {children.length ? children.map(id =>
        <BlockRenderer key={id} id={id} preview={preview} />) : 'Empty container'}
    </span>
  )
}

function ImageContent({ value }: { value: ImageBlock['props'] }) {
  const [status, setStatus] = useState<'loading' | 'failed' | 'ready'>('loading')
  const { width, height, src, alt, objectFit } = value
  const style = {
    ...appearanceStyle(value), width: width ?? '100%', height: height ?? 'auto',
    objectFit, objectPosition: value.objectPosition,
    marginLeft: value.align === 'left' ? 0 : 'auto',
    marginRight: value.align === 'right' ? 0 : 'auto',
  }
  if (!src || status === 'failed') {
    return (
      <span className="image-content" style={style}>
        <Image size={29} />{src ? 'Image unavailable. Check the URL.' : 'Add an image URL in Properties'}
      </span>
    )
  }
  return (
    <span className="image-frame" aria-busy={status === 'loading'}>
      {status === 'loading' && <span className="image-content" role="status">Loading image…</span>}
      <img referrerPolicy="no-referrer" draggable={false} src={src} alt={alt}
        style={style} onLoad={() => setStatus('ready')} onError={() => setStatus('failed')} />
    </span>
  )
}

export const BlockRenderer = memo(function BlockRenderer({ id, preview = false }: { id: BlockId; preview?: boolean }) {
  const block = useAppSelector(state => selectBlockById(state, id))
  if (!block) return null
  const { type, props } = block
  switch (type) {
    case 'heading': {
      const Tag = preview ? props.level : 'span'
      return <Tag className="text-content heading-content" style={{
        ...fontStyle(props), color: props.color, textAlign: props.align,
      }}>{props.text}</Tag>
    }
    case 'paragraph': {
      const Tag = preview ? 'p' : 'span'
      return <Tag className="text-content" style={{
        ...fontStyle(props), color: props.color, textAlign: props.align, lineHeight: props.lineHeight,
      }}>{props.text}</Tag>
    }
    case 'columns': return <Columns id={id} preview />
    case 'divider':
      return <span role="separator" className="divider-content"
        style={{ height: props.thickness, backgroundColor: props.color }} />
    case 'spacer':
      return <span className="spacer-content" style={{ height: props.height }} aria-hidden="true">
        {!preview && <span>{props.height} px</span>}
      </span>
    case 'text':
      return <span className="text-content" style={{
        ...fontStyle(props), color: props.color, textAlign: props.align,
      }}>{props.text}</span>
    case 'button': {
      const { backgroundColor, color, align, label, href } = props
      const style = {
        ...appearanceStyle(props), ...fontStyle(props), backgroundColor, color,
        paddingInline: pixelStyle(props.paddingX), paddingBlock: pixelStyle(props.paddingY),
      }
      return (
        <span className="button-wrapper" style={{ textAlign: align }}>
          {preview && href
            ? <a className="button-content" style={style} href={href} target="_blank" rel="noopener noreferrer">{label || 'Button'}</a>
            : <span className="button-content" style={style}>{label || 'Button'}</span>}
        </span>
      )
    }
    case 'image': return <ImageContent key={props.src} value={props} />
    case 'container': return <Container block={block} preview={preview} />
  }
})
