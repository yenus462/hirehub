import { useState } from "react";
import { usePageTitle } from "../hooks/usePageTitle";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";
import Input from "../components/Input";
import Alert from "../components/Alert";
import Badge from "../components/Badge";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";

// A development-only page that shows every component, so we can check the design in one place.
// It is only routed when running "npm run dev", never in a production build.
function DesignPreview() {
  usePageTitle("Design preview");
  const [loading, setLoading] = useState(false);

  const fakeSave = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1500);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-12 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold">Design preview</h1>

      <section>
        <h2 className="mb-4 text-xl font-bold">Buttons</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Button loading={loading} onClick={fakeSave}>
            {loading ? "Saving..." : "Click to test loading"}
          </Button>
          <ButtonLink to="/" variant="secondary">
            Link button
          </ButtonLink>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Inputs</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Email" type="email" placeholder="you@example.com" hint="We never share your email." />
          <Input label="Password" type="password" placeholder="At least 8 characters" />
          <Input label="With an error" defaultValue="oops" error="This field is not valid." />
          <Input label="Disabled" defaultValue="Cannot edit" disabled />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Alerts, badges and spinner</h2>
        <div className="space-y-3">
          <Alert tone="info">This is an information message.</Alert>
          <Alert tone="success">Your changes were saved.</Alert>
          <Alert tone="error">Something went wrong. Please try again.</Alert>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Badge>Neutral</Badge>
          <Badge tone="brand">Full-time</Badge>
          <Badge tone="success">Hired</Badge>
          <Badge tone="warning">Interview</Badge>
          <Badge tone="danger">Rejected</Badge>
          <Spinner className="h-6 w-6 text-brand-600" />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Empty state</h2>
        <EmptyState title="No jobs yet" text="When jobs are posted they will show up here." action={<Button>Post a job</Button>} />
      </section>
    </div>
  );
}

export default DesignPreview;