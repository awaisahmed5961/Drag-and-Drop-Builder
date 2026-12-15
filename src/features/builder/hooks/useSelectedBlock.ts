import { useAppSelector } from '../../../app/hooks'
import { selectSelectedBlock } from '../store/selectors'

export function useSelectedBlock() {
  return useAppSelector(selectSelectedBlock)
}
