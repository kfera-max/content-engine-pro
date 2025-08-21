import React from 'react';
import { useTheme, Theme } from '../../../contexts/ThemeContext';
import { CheckCircleIcon } from '../../icons/CheckCircleIcon';

const ThemeCard: React.FC<{
  themeName: string;
  themeClass: Theme;
  isSelected: boolean;
  onSelect: () => void;
  previewColors: { bg: string; card: string; primary: string; text: string };
}> = ({ themeName, themeClass, isSelected, onSelect, previewColors }) => {
  return (
    <div
      onClick={onSelect}
      className={`p-2 border-2 rounded-lg cursor-pointer transition-colors ${
        isSelected ? 'border-primary' : 'border-transparent hover:border-border'
      }`}
    >
      <div className="space-y-1.5 p-4 rounded-md" style={{ backgroundColor: previewColors.bg }}>
        <div className="space-y-2">
          <div className="w-full h-2 rounded-sm" style={{ backgroundColor: previewColors.text }} />
          <div className="w-10/12 h-2 rounded-sm" style={{ backgroundColor: previewColors.text }} />
        </div>
        <div className="flex items-center space-x-2 pt-2">
          <div className="w-8 h-4 rounded-sm" style={{ backgroundColor: previewColors.card }} />
          <div className="w-16 h-4 rounded-sm" style={{ backgroundColor: previewColors.primary }} />
        </div>
      </div>
      <div className="flex items-center justify-between pt-2">
        <span className="text-sm font-medium">{themeName}</span>
        {isSelected && <CheckCircleIcon className="h-5 w-5 text-primary" />}
      </div>
    </div>
  );
};

const ThemeTab: React.FC = () => {
  const { theme, setTheme } = useTheme();

  const themes = [
    {
      name: 'Dark',
      class: 'theme-dark' as Theme,
      colors: { bg: '#0a0f1b', card: '#1a2332', primary: '#3b82f6', text: '#9ca3af' },
    },
    {
      name: 'Light',
      class: 'theme-light' as Theme,
      colors: { bg: '#ffffff', card: '#f8fafc', primary: '#2563eb', text: '#64748b' },
    },
    {
      name: 'Matrix',
      class: 'theme-matrix' as Theme,
      colors: { bg: '#000000', card: '#0a0a0a', primary: '#00ff41', text: '#008f00' },
    },
    {
      name: 'Solarized',
      class: 'theme-solarized' as Theme,
      colors: { bg: '#002b36', card: '#073642', primary: '#268bd2', text: '#657b83' },
    },
    {
      name: 'Nord',
      class: 'theme-nord' as Theme,
      colors: { bg: '#2e3440', card: '#3b4252', primary: '#88c0d0', text: '#a3be8c' },
    },
    {
      name: 'Rose Pine',
      class: 'theme-rose-pine' as Theme,
      colors: { bg: '#191724', card: '#1f1d2e', primary: '#eb6f92', text: '#908caa' },
    },
  ];

  return (
    <section>
      <h3 className="text-lg font-semibold mb-3 text-foreground">Theme</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Select a theme for the application. Your preference will be saved for your next visit.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {themes.map((t) => (
          <ThemeCard
            key={t.name}
            themeName={t.name}
            themeClass={t.class}
            isSelected={theme === t.class}
            onSelect={() => setTheme(t.class)}
            previewColors={t.colors}
          />
        ))}
      </div>
    </section>
  );
};

export default ThemeTab;