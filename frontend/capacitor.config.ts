import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uz.safarai.travel',
  appName: 'SAFAR AI',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#070D1E',
      showSpinner: false
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#070D1E'
    }
  }
};

export default config;
