// Minimal toast hook compatible with shadcn/ui toaster
import * as React from "react";
import type { ToastActionElement, ToastProps } from "@/components/ui/toast";

const TOAST_LIMIT = 3;
const TOAST_REMOVE_DELAY = 4000;

type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: ToastActionElement;
};

type State = { toasts: ToasterToast[] };

const listeners: Array<(state: State) => void> = [];
let memoryState: State = { toasts: [] };
let count = 0;
function genId() { count = (count + 1) % Number.MAX_SAFE_INTEGER; return count.toString(); }

const dispatch = (next: State) => {
  memoryState = next;
  listeners.forEach((l) => l(memoryState));
};

function toast({ ...props }: Omit<ToasterToast, "id">) {
  const id = genId();
  const update = (p: ToasterToast) => dispatch({ toasts: memoryState.toasts.map((t) => (t.id === id ? { ...t, ...p } : t)) });
  const dismiss = () => dispatch({ toasts: memoryState.toasts.map((t) => (t.id === id ? { ...t, open: false } : t)) });
  dispatch({
    toasts: [{ ...props, id, open: true, onOpenChange: (o) => { if (!o) dismiss(); } }, ...memoryState.toasts].slice(0, TOAST_LIMIT),
  });
  setTimeout(() => dispatch({ toasts: memoryState.toasts.filter((t) => t.id !== id) }), TOAST_REMOVE_DELAY);
  return { id, dismiss, update };
}

function useToast() {
  const [state, setState] = React.useState<State>(memoryState);
  React.useEffect(() => {
    listeners.push(setState);
    return () => { const i = listeners.indexOf(setState); if (i > -1) listeners.splice(i, 1); };
  }, []);
  return { ...state, toast, dismiss: (id?: string) => dispatch({ toasts: memoryState.toasts.filter((t) => t.id !== id) }) };
}

export { useToast, toast };
