/**
 * Clean up raw phone-field input before formatting. A "+" after existing digits means a full
 * international number was typed or pasted on top ("555 12+509 3456 7890"): keep only the part from
 * the last "+", otherwise the formatter treats the "+" as invalid and silently drops the rest.
 */
export function normalizePhoneInput(value: string): string {
  const plus = value.lastIndexOf('+')
  return plus > 0 ? value.slice(plus) : value
}
