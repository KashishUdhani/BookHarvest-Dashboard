import { useEffect, useState } from "react";
import "./App.css";
import ServiceAgreementForm from "./components/ServiceAgreementForm";
import Transition from "./components/Transition";
import Dashboard from "./components/Dashboard/Dashboard";
import AdminDashboard from "./components/AdminDashborad";
import "./AdminDashboard.css";

function App() {
  const [currentPage, setCurrentPage] = useState("form");
  const [isAdmin, setIsAdmin] = useState(() => window.location.hash === "#/admin");

  useEffect(() => {
    const updateView = () => setIsAdmin(window.location.hash === "#/admin");
    window.addEventListener("hashchange", updateView);
    return () => window.removeEventListener("hashchange", updateView);
  }, []);

  return (
    <>
      <nav aria-label="Portal view" style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center", padding: "14px 24px", background: "#fffdf8", borderBottom: "1px solid #e3dccb" }}>
        <strong>Book Harvest</strong>
        <a href="#/partner" aria-current={!isAdmin ? "page" : undefined} style={{ color: "#294b35", fontWeight: !isAdmin ? 700 : 400 }}>Partner Portal</a>
        <a href="#/admin" aria-current={isAdmin ? "page" : undefined} style={{ color: "#294b35", fontWeight: isAdmin ? 700 : 400 }}>Admin Dashboard</a>
        <span style={{ marginLeft: "auto", color: "#70776b", fontSize: 13 }}>Demo · Sample data</span>
      </nav>

      <div hidden={isAdmin}>
      {currentPage === "form" && (
        <ServiceAgreementForm
          onComplete={() => setCurrentPage("transition")}
        />
      )}

      {currentPage === "transition" && (
        <Transition
          onFinish={() => setCurrentPage("dashboard")}
        />
      )}

      {currentPage === "dashboard" && <Dashboard />}
      </div>
      {isAdmin && <AdminDashboard />}
    </>
  );
}

export default App;
