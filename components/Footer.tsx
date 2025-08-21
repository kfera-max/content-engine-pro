import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="shrink-0 px-4 sm:px-6 lg:px-8 py-4 border-t border-border text-center text-xs text-muted-foreground">
      <p>&copy; {new Date().getFullYear()} AI Suite Pro. All rights reserved.</p>
    </footer>
  );
};