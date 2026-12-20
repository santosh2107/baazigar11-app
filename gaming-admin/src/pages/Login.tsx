import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../lib/apiClient";
import { useAuthStore } from "../store/authStore";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();
  const setTokens = useAuthStore((s) => s.setTokens);
  const setUser = useAuthStore((s) => s.setUser);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await apiClient.post("/api/auth/admin-login", { email, password });
      const { accessToken, refreshToken } = response.data.data;
      setTokens(accessToken, refreshToken);

      const meResponse = await apiClient.get("/api/users/me");
      const profile = meResponse.data.data;
      setUser({ id: profile.id, email: profile.email, fullName: profile.fullName, roles: profile.roles });

      navigate("/", { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Login failed. Check your credentials and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-brand">
          <span className="login-brand-icon">🏏</span>
          <h1>Baazigar11 Admin</h1>
        </div>
        <p className="login-subtitle">Sign in to manage matches, contests and players.</p>

        {error && <div className="login-error">{error}</div>}

        <Input
          label="Email"
          type="email"
          id="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@baazigar11.dev"
          required
        />
        <Input
          label="Password"
          type="password"
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />

        <Button type="submit" loading={loading} style={{ width: "100%", marginTop: 8 }}>
          Sign in
        </Button>

        <p className="login-hint">Dev seed: superadmin@baazigar11.dev / Admin@123</p>
      </form>
    </div>
  );
}
