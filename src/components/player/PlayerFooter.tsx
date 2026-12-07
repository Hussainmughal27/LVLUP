import React from 'react';

export const PlayerFooter: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
    {children}
  </footer>
);
