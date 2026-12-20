import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import "./Header.css";

export function Header() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="app-header">
      <div />
      <div className="app-header-user">
        <div className="app-header-user-info">
          <span className="app-header-user-name">{user?.fullName ?? user?.email ?? "Admin"}</span>
          <span className="app-header-user-role">{user?.roles?.[0] ?? "Staff"}</span>
        </div>
        <button className="app-header-logout" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </header>
  );
}
