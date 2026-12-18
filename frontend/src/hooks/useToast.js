import { useContext } from "react";
import { ToastContext } from "../context/toastContext";

// Usage:  const { toast } = useToast();  toast("Saved.");  toast("Something failed.", "error");
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}