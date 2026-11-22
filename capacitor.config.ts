import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor Configuration for Switch
 * 
 * Supports:
 * 1. Hosted Next.js Server (Production or Local Dev via CAPACITOR_SERVER_URL)
 * 2. Fallback Web Directory: 'public'
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL || 'https://switchh-seven.vercel.app';

const config: CapacitorConfig = {
  appId: 'com.switchsocial.app',
  appName: 'Switch',
  webDir: 'public',
  server: {
    ...(serverUrl ? { url: serverUrl } : {}),
    cleartext: true,
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#2463D3',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#2463D3',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
