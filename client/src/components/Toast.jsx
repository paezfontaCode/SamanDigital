// Toast.jsx
import React, { useState, useEffect, createContext, useContext } from 'react';

const ToastContext = createContext(null);
export function useToast() { return useContext(ToastContext); }

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  function show(message, type = 'info') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </ToastContext.Provider>
  );
}
