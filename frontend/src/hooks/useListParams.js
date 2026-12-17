import { useSearchParams } from "react-router-dom";

// The state of a list page (filters, search, page) lives in the address bar, so links can be shared.
// get("status") reads one value. update({ status: "OPEN", page: "" }) changes some. An empty value removes it.
export function useListParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const get = (key) => searchParams.get(key) || "";

  const update = (changes) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next);
  };

  const clear = () => setSearchParams(new URLSearchParams());

  const goToPage = (nextPage) => {
    update({ page: String(nextPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return { queryString, page, get, update, clear, goToPage };
}