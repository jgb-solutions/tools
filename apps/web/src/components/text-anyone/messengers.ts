import { FaSms, FaTelegram, FaViber, FaWhatsapp } from 'react-icons/fa'
import { SiSignal } from 'react-icons/si'
import type { MessengerId } from '@jgb/core/messenger-links'

/**
 * Messaging platforms Text Anyone can open, with their UI styling. Class strings are written out
 * in full so Tailwind can detect them. The action gradients are dark enough for white text (4.5:1).
 */
export const MESSENGERS = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: FaWhatsapp,
    gradient: 'from-emerald-600 to-green-700 hover:from-emerald-500 hover:to-green-600',
    tint: 'bg-emerald-500/15 border-emerald-400/40',
    text: 'text-emerald-300',
    shadow: 'shadow-emerald-500/30',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    icon: FaTelegram,
    gradient: 'from-sky-600 to-blue-700 hover:from-sky-500 hover:to-blue-600',
    tint: 'bg-blue-500/15 border-blue-400/40',
    text: 'text-blue-300',
    shadow: 'shadow-blue-500/30',
  },
  {
    id: 'signal',
    name: 'Signal',
    icon: SiSignal,
    gradient: 'from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600',
    tint: 'bg-indigo-500/15 border-indigo-400/40',
    text: 'text-indigo-300',
    shadow: 'shadow-indigo-500/30',
  },
  {
    id: 'sms',
    name: 'SMS',
    icon: FaSms,
    gradient: 'from-slate-600 to-slate-700 hover:from-slate-500 hover:to-slate-600',
    tint: 'bg-slate-500/15 border-slate-400/40',
    text: 'text-slate-300',
    shadow: 'shadow-slate-500/30',
  },
  {
    id: 'viber',
    name: 'Viber',
    icon: FaViber,
    gradient: 'from-purple-600 to-violet-700 hover:from-purple-500 hover:to-violet-600',
    tint: 'bg-purple-500/15 border-purple-400/40',
    text: 'text-purple-300',
    shadow: 'shadow-purple-500/30',
  },
] as const

// Every platform must be a known MessengerId (compile-time check).
const _ids: readonly { id: MessengerId }[] = MESSENGERS
void _ids

export type Messenger = (typeof MESSENGERS)[number]

export const messengerById = (id: MessengerId): Messenger => MESSENGERS.find((m) => m.id === id) ?? MESSENGERS[0]
