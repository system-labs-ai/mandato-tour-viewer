import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#0D111A',
        mist: '#ECF4FF',
        accent: '#2F7CF6',
        accentSoft: '#8CB3FF',
      },
      boxShadow: {
        glass: '0 12px 48px rgba(7, 12, 28, 0.25)',
      },
      backgroundImage: {
        aura: 'radial-gradient(1000px 520px at 10% 10%, rgba(74, 144, 226, 0.25), transparent 70%), radial-gradient(900px 600px at 90% 0%, rgba(44, 174, 174, 0.18), transparent 60%), linear-gradient(170deg, #09111d 0%, #0b1727 40%, #0f1d31 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
