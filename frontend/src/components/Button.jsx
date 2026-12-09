import Spinner from "./Spinner";
import { buttonClasses } from "../utils/buttonClasses";

// A button. loading shows a spinner and blocks clicks, which stops double submits.
function Button({ variant, size, fullWidth, className, loading = false, disabled = false, type = "button", children, ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

export default Button;