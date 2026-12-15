export const canvasId = 'canvas'
export const columnZone = (parentId: string, column: number) => 'column:' + parentId + ':' + column
export const rowId = (id: string, zone = canvasId) => zone + '/row:' + id
export const zoneOf = (target: string) => target.split('/')[0]

export function placement(zone: string) {
  if (zone === canvasId) return { parentId: null }
  const [, parentId, column] = zone.split(':')
  return { parentId, column: Number(column) }
}
