
import { useMemo, useState } from "react";
import {
  Search,
  RotateCcw,
  Plus,
  Users,
  UserRoundCheck,
  UserRoundMinus,
  UserRoundX,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";

import Modal from "../../components/common/Modal.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";

const INITIAL_USERS = [
  {
    id: 1,
    name: "Ayesha Khan",
    email: "ayesha.khan@aisc.edu",
    role: "Student",
    status: "Active",
    date: "Dec 10, 2026",
    initials: "AK",
    avatar: "blue",
    rollNumber: "BCA001",
  },
  {
    id: 2,
    name: "Muhammad Ali",
    email: "m.ali@aisc.edu",
    role: "Mentor",
    status: "Active",
    date: "Dec 08, 2026",
    initials: "MA",
    avatar: "green",
    rollNumber: "FAC001",
  },
  {
    id: 3,
    name: "Fatima Hassan",
    email: "fatima.h@aisc.edu",
    role: "Coordinator",
    status: "Active",
    date: "Dec 05, 2026",
    initials: "FH",
    avatar: "yellow",
    rollNumber: "COO001",
  },
  {
    id: 4,
    name: "Saad Ahmed",
    email: "saad.ahmed@aisc.edu",
    role: "Company",
    status: "Inactive",
    date: "Dec 01, 2026",
    initials: "SA",
    avatar: "blue",
    rollNumber: "COM001",
  },
  {
    id: 5,
    name: "Zainab Abbas",
    email: "zainab.a@aisc.edu",
    role: "Student",
    status: "Active",
    date: "Nov 28, 2026",
    initials: "ZA",
    avatar: "pink",
    rollNumber: "BCA002",
  },
];

const INITIAL_FORM = {
  name: "",
  email: "",
  role: "Student",
  status: "Active",
  rollNumber: "",
};

const TOTAL_USERS = 1248;

const STATISTICS = [
  {
    title: "Total Users",
    value: "1,248",
    icon: Users,
    color: "blue",
  },
  {
    title: "Active Users",
    value: "1,102",
    icon: UserRoundCheck,
    color: "green",
  },
  {
    title: "Inactive Users",
    value: "106",
    icon: UserRoundMinus,
    color: "yellow",
  },
  {
    title: "Blocked Users",
    value: "40",
    icon: UserRoundX,
    color: "pink",
  },
];

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function UsersPage() {
  const [users, setUsers] = useState(INITIAL_USERS);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const [toDelete, setToDelete] = useState(null);

  const [notice, setNotice] = useState("");

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.rollNumber.toLowerCase().includes(query);

      const matchesRole =
        !roleFilter || user.role === roleFilter;

      const matchesStatus =
        !statusFilter || user.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const pageSize = 5;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / pageSize)
  );

  const visibleUsers = filteredUsers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const allVisibleSelected =
    visibleUsers.length > 0 &&
    visibleUsers.every((user) => selectedIds.includes(user.id));

  const toggleAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((old) =>
        old.filter((id) => !visibleUsers.some((user) => user.id === id))
      );
    } else {
      setSelectedIds((old) => [
        ...new Set([...old, ...visibleUsers.map((user) => user.id)]),
      ]);
    }
  };

  const toggleUser = (id) => {
    setSelectedIds((old) =>
      old.includes(id)
        ? old.filter((item) => item !== id)
        : [...old, id]
    );
  };

  const resetFilters = () => {
    setSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setSelectedIds([]);
    setCurrentPage(1);
    setNotice("");
  };

  const openAddForm = () => {
    setEditingUser(null);
    setForm(INITIAL_FORM);
    setNotice("");
    setShowForm(true);
  };

  const openEditForm = (user) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      rollNumber: user.rollNumber,
    });
    setNotice("");
    setShowForm(true);
  };

  const changeField = (e) => {
    const { name, value } = e.target;
    setForm((old) => ({ ...old, [name]: value }));
  };

  const saveUser = (e) => {
    e.preventDefault();

    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim().toLowerCase();

    if (!cleanName || !cleanEmail) return;

    if (editingUser) {
      setUsers((old) =>
        old.map((user) =>
          user.id === editingUser.id
            ? {
                ...user,
                ...form,
                name: cleanName,
                email: cleanEmail,
                initials: getInitials(cleanName),
              }
            : user
        )
      );

      setNotice("User updated successfully.");
    } else {
      const newUser = {
        id: Date.now(),
        ...form,
        name: cleanName,
        email: cleanEmail,
        initials: getInitials(cleanName),
        date: "Dec 19, 2026",
        avatar: "purple",
      };

      setUsers((old) => [newUser, ...old]);
      setCurrentPage(1);
      setNotice("User added successfully.");
    }

    setSelectedIds([]);
    setShowForm(false);
  };

  const deleteUser = () => {
    if (!toDelete) return;

    setUsers((old) => old.filter((user) => user.id !== toDelete.id));
    setSelectedIds((old) => old.filter((id) => id !== toDelete.id));
    setToDelete(null);
    setNotice("User removed from the preview list.");
  };

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    setSelectedIds([]);
  };

  return (
    <div className="users-page">

      {/* PAGE HEADER */}
      <div className="users-page-header">
        <div>
          <h2>Manage Users</h2>
          <p>Create, view, edit, and manage all portal users.</p>
        </div>

        <button
          type="button"
          className="users-add-button"
          onClick={openAddForm}
        >
          <Plus size={21} />
          Add User
        </button>
      </div>

      {notice && (
        <div className="users-notice" role="status">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <section className="users-stats">
        {STATISTICS.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className={`users-stat-card users-stat-${stat.color}`}
              key={stat.title}
            >
              <div className="users-stat-icon">
                <Icon size={31} strokeWidth={1.9} />
              </div>

              <div>
                <p>{stat.title}</p>
                <strong>{stat.value}</strong>
              </div>
            </div>
          );
        })}
      </section>

      {/* MAIN USERS TABLE */}
      <section className="users-table-panel">

        {/* FILTERS */}
        <div className="users-filters">

          <label className="users-search">
            <Search size={20} />

            <input
              type="search"
              placeholder="Search by name, email, or roll number..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
                setSelectedIds([]);
              }}
            />
          </label>

          <select
            className="users-filter-select"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            aria-label="Filter by role"
          >
            <option value="">All Roles</option>
            <option value="Student">Student</option>
            <option value="Mentor">Mentor</option>
            <option value="Coordinator">Coordinator</option>
            <option value="Company">Company</option>
            <option value="Administrator">Administrator</option>
          </select>

          <select
            className="users-filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            aria-label="Filter by status"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Blocked">Blocked</option>
          </select>

          <button
            type="button"
            className="users-reset-button"
            onClick={resetFilters}
          >
            <RotateCcw size={19} />
            Reset
          </button>

        </div>

        {/* TABLE */}
        <div className="users-table-scroll">
          <table className="users-table">

            <thead>
              <tr>
                <th className="users-checkbox-column">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAll}
                    aria-label="Select all visible users"
                  />
                </th>

                <th>#</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {visibleUsers.map((user, index) => (
                <tr key={user.id}>

                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(user.id)}
                      onChange={() => toggleUser(user.id)}
                      aria-label={`Select ${user.name}`}
                    />
                  </td>

                  <td>
                    {(currentPage - 1) * pageSize + index + 1}
                  </td>

                  <td>
                    <div className="users-name-cell">
                      <span className={`users-avatar avatar-${user.avatar}`}>
                        {user.initials}
                      </span>
                      <strong>{user.name}</strong>
                    </div>
                  </td>

                  <td>{user.email}</td>

                  <td>
                    <span className={`users-role role-${user.role.toLowerCase()}`}>
                      {user.role}
                    </span>
                  </td>

                  <td>
                    <span className={`users-status status-${user.status.toLowerCase()}`}>
                      <span />
                      {user.status}
                    </span>
                  </td>

                  <td className="users-created-date">
                    {user.date}
                  </td>

                  <td>
                    <div className="users-row-actions">

                      <button
                        type="button"
                        className="users-edit-action"
                        title={`Edit ${user.name}`}
                        onClick={() => openEditForm(user)}
                      >
                        <Pencil size={20} />
                      </button>

                      <button
                        type="button"
                        className="users-delete-action"
                        title={`Delete ${user.name}`}
                        onClick={() => setToDelete(user)}
                      >
                        <Trash2 size={20} />
                      </button>

                    </div>
                  </td>

                </tr>
              ))}

              {visibleUsers.length === 0 && (
                <tr>
                  <td colSpan="8" className="users-empty">
                    No users found. Try changing your search or filters.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

        {/* PAGINATION */}
        <div className="users-pagination">

          <span className="users-pagination-info">
            Showing {filteredUsers.length ? (currentPage - 1) * pageSize + 1 : 0}
            {" "}to{" "}
            {Math.min(currentPage * pageSize, filteredUsers.length)}
            {" "}of{" "}
            {search || roleFilter || statusFilter
              ? filteredUsers.length
              : TOTAL_USERS} users
          </span>

          <div className="users-pagination-controls">

            <button
              type="button"
              aria-label="First page"
              disabled={currentPage === 1}
              onClick={() => goToPage(1)}
            >
              <ChevronsLeft size={17} />
            </button>

            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => goToPage(currentPage - 1)}
            >
              <ChevronLeft size={17} />
            </button>

            {[1, 2, 3, 4, 5].map((page) => (
              <button
                type="button"
                key={page}
                className={currentPage === page ? "active" : ""}
                onClick={() => goToPage(page)}
              >
                {page}
              </button>
            ))}

            <span className="users-pagination-dots">...</span>

            <button
              type="button"
              onClick={() => goToPage(250)}
              className={currentPage === 250 ? "active" : ""}
            >
              250
            </button>

            <button
              type="button"
              aria-label="Next page"
              onClick={() => goToPage(currentPage + 1)}
            >
              <ChevronRight size={17} />
            </button>

            <button
              type="button"
              aria-label="Last page"
              onClick={() => goToPage(250)}
            >
              <ChevronsRight size={17} />
            </button>

          </div>
        </div>

      </section>

      {/* ADD / EDIT USER MODAL */}
      {showForm && (
        <Modal
          open
          title={editingUser ? "Edit User" : "Add New User"}
          onClose={() => setShowForm(false)}
        >
          <form className="users-form" onSubmit={saveUser}>

            <div className="field">
              <label htmlFor="user-name">Full Name *</label>
              <input
                id="user-name"
                name="name"
                value={form.name}
                onChange={changeField}
                placeholder="Enter full name"
                required
                maxLength={100}
              />
            </div>

            <div className="field">
              <label htmlFor="user-email">Email Address *</label>
              <input
                id="user-email"
                type="email"
                name="email"
                value={form.email}
                onChange={changeField}
                placeholder="Enter email address"
                required
                maxLength={120}
              />
            </div>

            <div className="field">
              <label htmlFor="user-roll">Roll / Employee Number</label>
              <input
                id="user-roll"
                name="rollNumber"
                value={form.rollNumber}
                onChange={changeField}
                placeholder="Enter ID number"
              />
            </div>

            <div className="users-form-row">
              <div className="field">
                <label htmlFor="user-role">Role</label>
                <select
                  id="user-role"
                  name="role"
                  value={form.role}
                  onChange={changeField}
                >
                  <option>Student</option>
                  <option>Mentor</option>
                  <option>Coordinator</option>
                  <option>Company</option>
                  <option>Administrator</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="user-status">Status</label>
                <select
                  id="user-status"
                  name="status"
                  value={form.status}
                  onChange={changeField}
                >
                  <option>Active</option>
                  <option>Inactive</option>
                  <option>Blocked</option>
                </select>
              </div>
            </div>

            <div className="users-form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button type="submit" className="btn btn-primary">
                {editingUser ? "Save Changes" : "Add User"}
              </button>
            </div>

          </form>
        </Modal>
      )}

      {/* DELETE CONFIRMATION */}
      {toDelete && (
        <ConfirmDialog
          open
          title="Delete User?"
          message={`Are you sure you want to remove ${toDelete.name} from this preview list?`}
          confirmLabel="Delete User"
          danger
          onConfirm={deleteUser}
          onClose={() => setToDelete(null)}
        />
      )}

    </div>
  );
}
