import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.mrfrankofc.movieverse',
  appName: 'MovieVerse',
  webDir: 'dist',
  backgroundColor: '#07080B',
  android: { allowMixedContent: true, backgroundColor: '#07080B', adjustMarginsForEdgeToEdge: 'force' },
  server: { androidScheme: 'https', cleartext: true },
  plugins: {
    // Route fetch() through the native HTTP stack: no browser CORS limits for the movie APIs.
    CapacitorHttp: { enabled: true },
    StatusBar: { style: 'DARK', overlaysWebView: false, backgroundColor: '#07080B' },
  },
}
export default config
