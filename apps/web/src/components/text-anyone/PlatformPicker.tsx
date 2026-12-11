import type { MessengerId } from '@jgb/core/messenger-links'
import { OptionPicker } from '@/components/tool/OptionPicker'
import { MESSENGERS } from './messengers'

/** Messaging platform dropdown for Text Anyone. */
export function PlatformPicker({ value, onChange, accent }: { value: MessengerId; onChange: (id: MessengerId) => void; accent: string }) {
  return (
    <OptionPicker
      label="Platform"
      options={MESSENGERS}
      value={value}
      onChange={onChange}
      accent={accent}
      ring="focus:ring-purple-500/20"
      arrow="text-purple-300"
    />
  )
}
