import { useEffect } from "react";

// Sets the browser tab title:  usePageTitle("Jobs")  gives  "Jobs | HireHub"
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? title + " | HireHub" : "HireHub";
  }, [title]);
}