import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";

interface Options { title: string; body?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean }
type Confirm = (options: string | Options) => Promise<boolean>;

const ConfirmContext = createContext<Confirm>(() => Promise.resolve(false));
export const useConfirm = () => useContext(ConfirmContext);

/** In-app replacement for window.confirm: `if (await confirm({ title: "Delete?", danger: true })) ...` */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<Options | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback<Confirm>((input) => new Promise<boolean>((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setOptions(typeof input === "string" ? { title: input } : input);
  }), []);

  const close = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  useEffect(() => {
    if (!options) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [options, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && createPortal(
        <div className="modal-backdrop fixed inset-0 z-[100] grid place-items-center bg-black/55 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]"
          onMouseDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title" className="modal-panel card w-full max-w-sm p-5">
            {options.danger && <span className="mb-2 grid h-10 w-10 place-items-center rounded-[30%] bg-red-50 text-red-600"><AlertTriangle size={20} aria-hidden="true" /></span>}
            <h2 id="confirm-dialog-title" className="font-display text-lg font-bold">{options.title}</h2>
            {options.body && <p className="mt-2 text-sm leading-6 text-ink/70">{options.body}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => close(false)}>{options.cancelLabel ?? "Cancel"}</button>
              <button type="button" autoFocus className={options.danger ? "btn bg-red-600 text-white hover:bg-red-700" : "btn-primary"} onClick={() => close(true)}>{options.confirmLabel ?? "Confirm"}</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </ConfirmContext.Provider>
  );
}