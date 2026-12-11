// The shared logic in @jgb/core uses the web-standard URL parser and crypto.getRandomValues
// (passwords). React Native's URL is incomplete and it has no Web Crypto, so fill both in.
import 'react-native-url-polyfill/auto'
import { getRandomValues } from 'expo-crypto'

if (typeof globalThis.crypto?.getRandomValues !== 'function') {
  ;(globalThis as { crypto?: unknown }).crypto = { ...(globalThis.crypto ?? {}), getRandomValues }
}
