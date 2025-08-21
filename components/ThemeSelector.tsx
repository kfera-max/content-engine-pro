import React from 'react';
import { useTheme, Theme } from '../contexts/ThemeContext';

const themes: { value: Theme; label: string; preview: string }[] = [
  { value: 'theme-dark', label: 'Dark', preview: '🌙' },
  { value: 'theme-light', label: 'Light', preview: '☀️' },
  { value: 'theme-matrix', label: 'Matrix', preview: '💚' },
  { value: 'theme-solarized', label: 'Solarized', preview: '🌅' },
  { value: 'theme-nord', label: 'Nord', preview: '❄️' },
  { value: 'theme-rose-pine', label: 'Rosé Pine', preview: '🌹' },
];

export const ThemeSelector: React.FC = () => {
  const { theme, setTheme } = useTheme();

  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newTheme = e.target.value as Theme;
    console.log('ThemeSelector: Changing theme from', theme, 'to', newTheme);
    setTheme(newTheme);
  };

  console.log('ThemeSelector: Current theme is', theme);

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="theme-select" className="text-sm font-medium text-muted-foreground">
        Theme:
      </label>
      <select
        id="theme-select"
        value={theme}
        onChange={handleThemeChange}
        className="px-3 py-1 rounded-md bg-card border border-border text-card-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {themes.map((t) => (
          <option key={t.value} value={t.value}>
            {t.preview} {t.label}
          </option>
        ))}
      </select>
    </div>
  );
};