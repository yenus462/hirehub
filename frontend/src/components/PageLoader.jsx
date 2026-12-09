import Spinner from "./Spinner";

// A centred "loading" block for whole pages
function PageLoader({ text = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-24 text-slate-600" role="status">
      <Spinner className="h-8 w-8 text-brand-600" />
      <p className="text-sm font-medium">{text}</p>
    </div>
  );
}

export default PageLoader;