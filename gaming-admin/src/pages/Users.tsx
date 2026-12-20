import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { DataTable, type DataTableColumn } from "../components/ui/DataTable";

interface PlayerRow {
  id: number;
  mobileNumber: string;
  fullName: string;
  status: "Active" | "Suspended" | "PendingVerification";
  joinedOn: string;
}

// MOCK DATA — Sprint 1 placeholder. Replace with GET /api/admin/users once that
// endpoint exists; the backend's sp_GetUserById/sp_GetUserByMobile procedures
// already support the single-user lookups this page will eventually extend.
const MOCK_PLAYERS: PlayerRow[] = [
  { id: 1, mobileNumber: "9876500001", fullName: "Rohit Sharma", status: "Active", joinedOn: "2026-11-02" },
  { id: 2, mobileNumber: "9876500002", fullName: "Anjali Verma", status: "Active", joinedOn: "2026-11-05" },
  { id: 3, mobileNumber: "9876500003", fullName: "Karan Mehta", status: "PendingVerification", joinedOn: "2026-12-01" },
  { id: 4, mobileNumber: "9876500004", fullName: "Priya Nair", status: "Suspended", joinedOn: "2026-10-18" },
];

const columns: DataTableColumn<PlayerRow>[] = [
  { key: "fullName", header: "Name" },
  { key: "mobileNumber", header: "Mobile Number" },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <Badge tone={row.status === "Active" ? "success" : row.status === "Suspended" ? "danger" : "warning"}>
        {row.status}
      </Badge>
    ),
  },
  { key: "joinedOn", header: "Joined On" },
];

export default function Users() {
  return (
    <Card title="Player Accounts" action={<span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>Mock data — Sprint 1</span>}>
      <DataTable columns={columns} rows={MOCK_PLAYERS} searchKeys={["fullName", "mobileNumber"]} />
    </Card>
  );
}
