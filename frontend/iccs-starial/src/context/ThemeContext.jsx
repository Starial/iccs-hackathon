import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('starial-theme');
    return saved ? saved === 'dark' : true; // default: dark
  });

  const toggleTheme = () => {
    setIsDark(prev => {
      const next = !prev;
      localStorage.setItem('starial-theme', next ? 'dark' : 'light');
      return next;
    });
  };

  // Apply class to <html> for potential Tailwind dark: usage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

/* ─── Theme token generator ──────────────────────────────────────────────────
   Call getTheme(isDark) anywhere to get the full color palette.
   Dark tokens stay the same as before; light tokens are carefully crafted
   to keep the cyan/purple brand feel on a clean white/slate base.
─────────────────────────────────────────────────────────────────────────── */
export const getTheme = (isDark) => isDark
  ? {
      // ── backgrounds
      bg:  '#06080C',
      bg2: '#0A0F17',
      bg3: '#0E1520',
      s:   '#141C28',
      s2:  '#1A2535',
      // ── borders
      b:   '#1C2B3F',
      b2:  '#243547',
      // ── text
      t:   '#DDE6F0',
      t2:  '#8BA4BE',
      t3:  '#4D6680',
      // ── brand / accent (same in both modes)
      c:   '#00C8F5',   // cyan
      g:   '#00E87A',   // green
      r:   '#FF3355',   // red
      a:   '#FFB020',   // amber
      p:   '#A855F7',   // purple
      tl:  '#00D4B4',   // teal
      o:   '#FF7030',   // orange
    }
  : {
      // ── backgrounds
      bg:  '#F0F4F8',
      bg2: '#FFFFFF',
      bg3: '#F7F9FC',
      s:   '#EEF2F7',
      s2:  '#E4EAF2',
      // ── borders
      b:   '#D1DCE8',
      b2:  '#BDC9D8',
      // ── text
      t:   '#0F1923',
      t2:  '#3D5470',
      t3:  '#7A96B0',
      // ── brand / accent (kept identical for brand consistency)
      c:   '#009EC2',   // slightly deeper cyan for light bg contrast
      g:   '#00B85F',
      r:   '#E8002B',
      a:   '#D4920A',
      p:   '#8B3FD4',
      tl:  '#00A896',
      o:   '#D45A1A',
    };