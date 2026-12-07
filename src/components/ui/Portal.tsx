import React from 'react';
import { createPortal } from 'react-dom';

/** Renders children on <body>, so sheets always cover the whole screen. */
export const Portal: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  createPortal(children, document.body);
