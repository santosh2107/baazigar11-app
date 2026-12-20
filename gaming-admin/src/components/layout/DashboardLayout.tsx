import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import "./DashboardLayout.css";

export function DashboardLayout() {
  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="dashboard-layout-main">
        <Header />
        <main className="dashboard-layout-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
