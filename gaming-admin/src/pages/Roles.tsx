import { Card } from "../components/ui/Card";
import { DataTable, type DataTableColumn } from "../components/ui/DataTable";

interface RoleRow {
  id: string;
  name: string;
  description: string;
}

// These four roles are real — seeded by database/002_seed_roles.sql and enforced
// by the backend's RoleNames constants and [Authorize(Roles=...)] checks.
const ROLES: RoleRow[] = [
  { id: "SuperAdmin", name: "SuperAdmin", description: "Full access to the admin panel and all platform settings" },
  { id: "GameManager", name: "GameManager", description: "Manages matches, fantasy contests and predictions" },
  { id: "SupportExecutive", name: "SupportExecutive", description: "Handles player support tickets and read-only reports" },
  { id: "Player", name: "Player", description: "Mobile app end user" },
];

const columns: DataTableColumn<RoleRow>[] = [
  { key: "name", header: "Role" },
  { key: "description", header: "Description" },
];

export default function Roles() {
  return (
    <Card title="Platform Roles">
      <DataTable columns={columns} rows={ROLES} searchable={false} pageSize={20} />
    </Card>
  );
}
