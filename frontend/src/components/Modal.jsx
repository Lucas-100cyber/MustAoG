import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function Modal({
isOpen,
onClose,
title,
children,
}) {
const dialogRef = useRef(null);

useEffect(() => {
if (!isOpen) return;

const previousOverflow = document.body.style.overflow;
const previouslyFocusedElement = document.activeElement;

const handleEscape = (event) => {
  if (event.key === "Escape") {
    onClose();
  }
};

document.body.style.overflow = "hidden";
window.addEventListener("keydown", handleEscape);
const initialFocusTarget =
  dialogRef.current?.querySelector("[data-autofocus]") ?? dialogRef.current;
initialFocusTarget?.focus();

return () => {
  document.body.style.overflow = previousOverflow;
  window.removeEventListener("keydown", handleEscape);
  if (previouslyFocusedElement instanceof HTMLElement) {
    previouslyFocusedElement.focus();
  }
};

}, [isOpen, onClose]);

if (!isOpen) return null;

return createPortal(
<div
className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/40 sm:items-center"
onClick={onClose}
>
<div
role="dialog"
aria-modal="true"
aria-labelledby="modal-title"
tabIndex={-1}
ref={dialogRef}
className="
relative w-full max-w-md
max-h-[85dvh] overflow-y-auto
rounded-t-3xl sm:rounded-3xl
bg-white p-6
shadow-xl
animate-in fade-in slide-in-from-bottom-4 duration-200
sm:animate-in sm:fade-in sm:zoom-in-95
"
onClick={(event) => event.stopPropagation()}
>
<div className="mb-6 flex items-center justify-between">
<h2
id="modal-title"
className="text-lg font-semibold text-gray-900"
>
{title}
</h2>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close modal"
        className="rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900"
      >
        <X size={20} />
      </button>
    </div>

    {children}
  </div>
</div>,
document.body

);
}