import { useEffect, useState } from "react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { DataTable, type DataTableColumn } from "../components/ui/DataTable";
import { ErrorBox } from "../components/ui/ErrorBox";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { apiErrors } from "../lib/matches";
import { roleLabel, statusTone, useCanManageUsers, userApi, type AdminUser, type UserPage } from "../lib/users";
import { useAuthStore } from "../store/authStore";
import "./Users.css";

const SEARCH_DELAY_MS = 300;

export default function Users() {
  const canManage = useCanManageUsers();
  const myId = useAuthStore((s) => s.user?.id);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // The last answer from the server, and which search and page it was for.
  const [answer, setAnswer] = useState<{ key: string; result: UserPage | null; errors: string[] } | null>(null);
  const [changing, setChanging] = useState<AdminUser | null>(null);
  const key = `${page}|${query}`;
  const loading = answer?.key !== key;
  const result = answer?.result ?? null;
  const errors = answer?.errors ?? [];

  // Waits until typing stops, then searches from the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let current = true; // an answer to an older search or page is dropped
    userApi
      .list(query, page)
      .then((found) => current && setAnswer({ key, result: found, errors: [] }))
      .catch(
        (error) => current && setAnswer((last) => ({ key, result: last?.result ?? null, errors: apiErrors(error) })),
      );
    return () => {
      current = false;
    };
  }, [query, page, key]);

  const replace = (user: AdminUser) =>
    setAnswer(
      (last) =>
        last?.result
          ? { ...last, result: { ...last.result, users: last.result.users.map((u) => (u.id === user.id ? user : u)) } }
          : last,
    );

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: "fullName",
      header: "Name",
      render: (row) => (
        <>
          <div className={row.status === "Deleted" ? "users-muted" : ""}>{row.fullName || "No name"}</div>
          <div className="users-id">#{row.id}</div>
        </>
      ),
    },
    { key: "mobileNumber", header: "Mobile", render: (row) => row.mobileNumber ?? "—" },
    { key: "email", header: "Email", render: (row) => row.email ?? "—" },
    { key: "roles", header: "Roles", render: (row) => row.roles.map(roleLabel).join(", ") || "—" },
    { key: "status", header: "Status", render: (row) => <Badge tone={statusTone(row.status)}>{row.status}</Badge> },
    {
      key: "createdAtUtc",
      header: "Joined",
      render: (row) => new Date(row.createdAtUtc).toLocaleDateString([], { dateStyle: "medium" }),
    },
    { key: "teams", header: "Teams" },
    { key: "answers", header: "Answers" },
    {
      key: "actions",
      header: "",
      render: (row) =>
        canManage &&
        row.id !== myId &&
        (row.status === "Blocked" ? (
          <Button variant="secondary" onClick={() => setChanging(row)}>
            Unblock
          </Button>
        ) : row.status !== "Deleted" ? (
          <Button variant="danger" onClick={() => setChanging(row)}>
            Block
          </Button>
        ) : null),
    },
  ];

  const total = result?.total ?? 0;
  const pageSize = result?.pageSize ?? 50;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const shownPage = result?.page ?? page; // the page whose rows are on screen, while the next one loads
  const first = total === 0 ? 0 : (shownPage - 1) * pageSize + 1;

  return (
    <Card title="Users">
      <div className="users-page">
        <div className="users-toolbar">
          <Input
            placeholder="Search by name, mobile, email or user id"
            value={search}
            maxLength={100}
            aria-label="Search users"
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="users-count">
            {result && `${first}–${Math.min(shownPage * pageSize, total)} of ${total.toLocaleString()}`}
          </span>
        </div>
        <ErrorBox errors={errors} />
        <DataTable
          columns={columns}
          rows={result?.users ?? []}
          loading={loading && !result}
          searchable={false}
          pageSize={pageSize}
          emptyLabel={query ? `No users match "${query}".` : "No users yet."}
        />
        {pages > 1 && (
          <div className="users-pages">
            <Button variant="secondary" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <span>
              Page {page} of {pages}
            </span>
            <Button variant="secondary" disabled={page >= pages || loading} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        )}
      </div>
      {changing && (
        <BlockModal
          user={changing}
          onClose={() => setChanging(null)}
          onDone={(user) => {
            replace(user);
            setChanging(null);
          }}
        />
      )}
    </Card>
  );
}

interface BlockModalProps {
  user: AdminUser;
  onClose: () => void;
  onDone: (user: AdminUser) => void;
}

function BlockModal({ user, onClose, onDone }: BlockModalProps) {
  const blocking = user.status !== "Blocked";
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const name = user.fullName || `user #${user.id}`;

  const save = async () => {
    setErrors([]);
    setSaving(true);
    try {
      onDone(await userApi.setBlocked(user.id, blocking));
    } catch (error) {
      setErrors(apiErrors(error));
      setSaving(false);
    }
  };

  return (
    <Modal title={blocking ? `Block ${name}?` : `Unblock ${name}?`} open onClose={onClose}>
      <div className="users-modal">
        <div>
          {blocking
            ? "They are logged out at once and can't use the app. They are hidden from leaderboards. Their teams, answers and points are kept, so unblocking brings them back."
            : "They can log in again, and they come back on leaderboards with their points."}
        </div>
        <ErrorBox errors={errors} />
        <div className="users-actions">
          <Button variant={blocking ? "danger" : "primary"} loading={saving} onClick={save}>
            {blocking ? "Yes, block" : "Yes, unblock"}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
}
