import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

const Ctx = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setItems((list) => [...list, { id, message, type }]);
    setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), 3500);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] space-y-2" aria-live="polite">
        {items.map((it) => (
          <div key={it.id} className="flex items-center gap-2 rounded-lg border border-line bg-card px-4 py-3 text-sm">
            {it.type === 'error' ? (
              <AlertCircle size={18} className="text-red-600" />
            ) : (
              <CheckCircle2 size={18} className="text-primary" />
            )}
            {it.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

/** Returns push(message, 'success' | 'error'). */
export const useToast = () => useContext(Ctx);
