import { useState } from "react";
import { usePageTitle } from "../hooks/usePageTitle";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";

// A TEMPORARY development page to test login before the real login page exists (Task 12 removes it)
function DevAuth() {
  usePageTitle("Dev login");
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState("seeker@example.com");
  const [password, setPassword] = useState("Seeker1234");
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-12">
      <h1 className="text-2xl font-extrabold">Dev login (temporary)</h1>
      <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <Alert tone="error">{error}</Alert>
      <div className="flex gap-3">
        <Button onClick={handleLogin}>Log in</Button>
        <Button variant="secondary" onClick={logout}>
          Log out
        </Button>
      </div>
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
        {user ? JSON.stringify(user, null, 2) : "Not logged in"}
      </pre>
    </div>
  );
}

export default DevAuth;