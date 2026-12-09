import { Link } from "react-router-dom";
import { buttonClasses } from "../utils/buttonClasses";

// A link that looks like a button. Use it to go to another page.
function ButtonLink({ variant, size, fullWidth, className, to, children, ...rest }) {
  return (
    <Link to={to} className={buttonClasses({ variant, size, fullWidth, className })} {...rest}>
      {children}
    </Link>
  );
}

export default ButtonLink;