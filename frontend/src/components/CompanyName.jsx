// A company's name. Plain text for now: Task 21 turns it into a link to the company page.
function CompanyName({ company, className }) {
  return <span className={className}>{company.name}</span>;
}

export default CompanyName;