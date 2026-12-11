// Polyfills must load before any app code (imports run in order).
import './src/polyfills'
// Error reporting next, so errors during startup are reported too.
import './src/lib/error-reporting'
// Register the app through Expo Router last.
import 'expo-router/entry'
