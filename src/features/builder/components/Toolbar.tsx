import { LayoutFiles } from './LayoutFiles'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { selectCanRedo, selectCanUndo } from '../store/selectors'
import { redo, undo } from '../store/history'
import { Undo2, Redo2, Eye, Layers, Monitor, Smartphone, Tablet, X } from 'lucide-react'

const devices = { Desktop: Monitor, Tablet, Mobile: Smartphone }
export type Device = keyof typeof devices

interface Props {
  device: Device
  setDevice: (device: Device) => void
  preview: boolean
  togglePreview: () => void
}

function HistoryControls() {
  const dispatch = useAppDispatch()
  const canUndo = useAppSelector(selectCanUndo)
  const canRedo = useAppSelector(selectCanRedo)
  return (
    <div className="history-tools" role="group" aria-label="Layout history">
      <button disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl/⌘ Z)"
        aria-keyshortcuts="Control+z Meta+z" onClick={() => dispatch(undo())}><Undo2 size={18} /></button>
      <button disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl/⌘ Shift Z)"
        aria-keyshortcuts="Control+Shift+z Meta+Shift+z Control+y" onClick={() => dispatch(redo())}><Redo2 size={18} /></button>
    </div>
  )
}

export function Toolbar({ device, setDevice, preview, togglePreview }: Props) {
  return (
    <header className="toolbar">
      <h1><span><Layers size={22} /></span>Drag-and-Drop Builder</h1>
      <div className="devices" role="group" aria-label="Canvas size">
        {(Object.keys(devices) as Device[]).map(name => {
          const Icon = devices[name]
          return <button key={name} aria-pressed={name === device} title={name}
            aria-label={name} onClick={() => setDevice(name)}><Icon size={18} /></button>
        })}
      </div>
      {!preview && <HistoryControls />}
      <div className="file-tools">
        {!preview && <LayoutFiles />}
        <button className="preview" onClick={togglePreview}>
          {preview ? <><X size={16} />Exit preview</> : <><Eye size={17} />Preview</>}
        </button>
      </div>
    </header>
  )
}
