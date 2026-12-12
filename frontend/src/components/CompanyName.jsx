import { Link } from "react-router-dom";
import { cx } from "../utils/cx";

// A company's name as a link to its public page. Used on job cards and job pages.
function CompanyName({ company, className }) {
  return (
    <Link to={"/companies/" + company.slug} className={cx("hover:text-brand-700 hover:underline", className)}>
      {company.name}
    </Link>
  );
}

export default CompanyName;