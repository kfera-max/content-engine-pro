import React, { createContext, useContext, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';

export type Theme = 'theme-dark' | 'theme-light' | 'theme-matrix' | 'theme-solarized' | 'theme-nord' | 'theme-rose-pine';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const ALL_THEMES: Theme[] = ['theme-dark', 'theme-light', 'theme-matrix', 'theme-solarized', 'theme-nord', 'theme-rose-pine'];

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, _setTheme] = useLocalStorage<Theme>('cep-theme', 'theme-dark');

  // This effect ensures the theme class is correctly applied on initial load
  // and whenever the theme state changes programmatically from other sources.
  useEffect(() => {
    const body = window.document.body;
    if (!body.classList.contains(theme)) {
        body.classList.remove(...ALL_THEMES);
        body.classList.add(theme);
    }
  }, [theme]);

  const setTheme = (newTheme: Theme) => {
    // Apply the theme to the DOM immediately for an instant visual response.
    // This avoids waiting for React's render cycle.
    const body = window.document.body;
    body.classList.remove(...ALL_THEMES);
    body.classList.add(newTheme);
    console.log('Theme changed to:', newTheme, 'Body classes:', body.className);
    
    // Then, update the React state, which will persist to localStorage via the hook.
    _setTheme(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
