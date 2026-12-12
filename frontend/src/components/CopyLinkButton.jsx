import { useState } from "react";
import Button from "./Button";

// Copies the address of the current page. If the browser refuses, it says so.
function CopyLinkButton({ className }) {
  const [status, setStatus] = useState("idle");

  const handleClick = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2500);
  };

  return (
    <Button variant="secondary" size="sm" onClick={handleClick} className={className}>
      <span aria-live="polite">{status === "copied" ? "Link copied" : status === "failed" ? "Could not copy" : "Copy link"}</span>
    </Button>
  );
}

export default CopyLinkButton;