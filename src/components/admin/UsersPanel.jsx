// src/components/admin/UsersPanel.jsx
import { useState, useMemo, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { fetchAllUsers } from '../../utils/fetchAllUsers';
import { set } from 'idb-keyval';

const UsersPanel = ({ onUpdateRole, onBanUser, onUnbanUser }) => {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUsers, setSelectedUsers] = useState(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    try {
      const usersList = await fetchAllUsers();
      setUsers(usersList);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    handleRefresh();
  }, [handleRefresh]);

  // Filters, search, sort
  const filteredUsers = useMemo(() => {
    let out = [...users];
    if (activeFilter !== 'all') {
      out = out.filter((u) =>
        activeFilter === 'banned'
          ? u.banned
          : activeFilter === 'active'
          ? u.isActive
          : u.role === activeFilter
      );
    }
    if (searchTerm) {
      const t = searchTerm.toLowerCase();
      out = out.filter(
        (u) =>
          u.username.toLowerCase().includes(t) ||
          u.pub.toLowerCase().includes(t) ||
          u.role.toLowerCase().includes(t)
      );
    }
    out.sort((a, b) => {
      const aVal =
        sortBy === 'createdAt'
          ? a.createdAtRaw
          : a[sortBy].toString().toLowerCase();
      const bVal =
        sortBy === 'createdAt'
          ? b.createdAtRaw
          : b[sortBy].toString().toLowerCase();
      if (sortOrder === 'asc') return aVal > bVal ? 1 : -1;
      return aVal < bVal ? 1 : -1;
    });
    return out;
  }, [users, activeFilter, searchTerm, sortBy, sortOrder]);

  // Selections & bulk
  const toggleSelect = (pub) => {
    const s = new Set(selectedUsers);
    s.has(pub) ? s.delete(pub) : s.add(pub);
    setSelectedUsers(s);
    setShowBulkActions(s.size > 0);
  };
  const selectAll = () => {
    if (selectedUsers.size === filteredUsers.length) {
      setSelectedUsers(new Set());
      setShowBulkActions(false);
    } else {
      setSelectedUsers(new Set(filteredUsers.map((u) => u.pub)));
      setShowBulkActions(true);
    }
  };

  const roleColors = {
    admin: 'bg-red-100 text-red-800',
    vip: 'bg-purple-100 text-purple-800',
    store: 'bg-blue-100 text-blue-800',
    user: 'bg-gray-100 text-gray-800',
  };
  const getRoleColor = (r) => roleColors[r] || roleColors.user;
  const statusColor = (u) =>
    u.banned
      ? 'bg-red-100 text-red-800'
      : u.isActive
      ? 'bg-green-100 text-green-800'
      : 'bg-gray-100 text-gray-800';
  const statusText = (u) =>
    u.banned ? 'Banned' : u.isActive ? 'Active' : 'Inactive';

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {/* Header & Filters */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              User Management
            </h2>
            <p className="text-sm text-gray-500">
              {filteredUsers.length} of {users.length} users
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 flex items-center gap-1"
            >
              {loading ? <span className="animate-spin">🔄</span> : '🔄'}{' '}
              {loading ? 'Loading...' : 'Refresh'}
            </button>
            <input
              type="text"
              placeholder="Search…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'all', label: 'All' },
            { id: 'admin', label: 'Admins' },
            { id: 'vip', label: 'VIP' },
            { id: 'store', label: 'Store' },
            { id: 'user', label: 'Users' },
            { id: 'banned', label: 'Banned' },
            { id: 'active', label: 'Active (7d)' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id)}
              className={`px-3 py-1 text-sm rounded-full border ${
                activeFilter === f.id
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {f.label} (
              {
                users.filter((u) =>
                  f.id === 'all'
                    ? true
                    : f.id === 'banned'
                    ? u.banned
                    : f.id === 'active'
                    ? u.isActive
                    : u.role === f.id
                ).length
              }
              )
            </button>
          ))}
        </div>

        {showBulkActions && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md flex justify-between">
            <span className="text-blue-800">{selectedUsers.size} selected</span>
            <div className="flex gap-2">
              <select
                onChange={(e) => {
                  e.target.value &&
                    (Array.from(selectedUsers).forEach((pub) =>
                      onUpdateRole(pub, e.target.value)
                    ),
                    setSelectedUsers(new Set()),
                    setShowBulkActions(false));
                }}
                className="border border-blue-300 rounded px-2 py-1"
              >
                <option value="">Change Role…</option>
                <option value="user">User</option>
                <option value="vip">VIP</option>
                <option value="store">Store</option>
                <option value="admin">Admin</option>
              </select>
              <button
                onClick={() => {
                  const reason = prompt('Ban reason?') || '';
                  selectedUsers.forEach((pub) => onBanUser(pub, reason));
                  setSelectedUsers(new Set());
                  setShowBulkActions(false);
                }}
                className="px-3 py-1 bg-red-600 text-white rounded"
              >
                Ban
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MOBILE CARDS */}
      <div className="sm:hidden p-4 space-y-2">
        {filteredUsers.map((u) => (
          <div
            key={u.pub}
            className="bg-white p-4 rounded-lg shadow flex justify-between items-center"
          >
            <div>
              <div className="font-semibold">{u.username}</div>
              <div className="text-xs text-gray-500">{u.pub.slice(0, 8)}…</div>
              <span
                className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded ${getRoleColor(
                  u.role
                )}`}
              >
                {u.role}
              </span>
            </div>
            <button
              onClick={() =>
                onUpdateRole(u.pub, u.role === 'user' ? 'admin' : 'user')
              }
              className="text-blue-600 text-sm"
            >
              {u.role === 'user' ? 'Make Admin' : 'Demote'}
            </button>
          </div>
        ))}
      </div>

      {/* DESKTOP TABLE */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2">
                <input
                  type="checkbox"
                  checked={
                    selectedUsers.size === filteredUsers.length &&
                    filteredUsers.length > 0
                  }
                  onChange={selectAll}
                  className="rounded border-gray-300"
                />
              </th>
              <th className="px-4 py-2 text-left text-xs text-gray-500 uppercase">
                User
              </th>
              <th
                className="px-4 py-2 text-left text-xs text-gray-500 uppercase cursor-pointer"
                onClick={() => {
                  setSortBy('role');
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                }}
              >
                Role{' '}
                {sortBy === 'role' ? (sortOrder === 'asc' ? '↑' : '↓') : '↕️'}
              </th>
              <th
                className="px-4 py-2 text-left text-xs text-gray-500 uppercase cursor-pointer"
                onClick={() => {
                  setSortBy('createdAt');
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                }}
              >
                Created{' '}
                {sortBy === 'createdAt'
                  ? sortOrder === 'asc'
                    ? '↑'
                    : '↓'
                  : '↕️'}
              </th>
              <th className="px-4 py-2 text-left text-xs text-gray-500 uppercase">
                Status
              </th>
              <th className="px-4 py-2 text-left text-xs text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredUsers.map((u) => (
              <UserRow
                key={u.pub}
                user={u}
                selected={selectedUsers.has(u.pub)}
                onSelect={() => toggleSelect(u.pub)}
                onUpdateRole={onUpdateRole}
                onBanUser={onBanUser}
                onUnbanUser={onUnbanUser}
              />
            ))}
            {!filteredUsers.length && (
              <tr>
                <td colSpan="6" className="py-8 text-center text-gray-500">
                  {searchTerm || activeFilter !== 'all'
                    ? 'No users match.'
                    : 'No users found.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const UserRow = ({
  user,
  selected,
  onSelect,
  onUpdateRole,
  onBanUser,
  onUnbanUser,
}) => {
  const [showRole, setShowRole] = useState(false);
  const [showAct, setShowAct] = useState(false);
  const colors = {
    admin: 'bg-red-100 text-red-800',
    vip: 'bg-purple-100 text-purple-800',
    store: 'bg-blue-100 text-blue-800',
    user: 'bg-gray-100 text-gray-800',
  };
  const getStatus = (u) =>
    u.banned
      ? ['Banned', 'bg-red-100 text-red-800']
      : u.isActive
      ? ['Active', 'bg-green-100 text-green-800']
      : ['Inactive', 'bg-gray-100 text-gray-800'];

  const [statusLabel, statusClass] = getStatus(user);

  return (
    <tr className={`${selected ? 'bg-blue-50' : ''} hover:bg-gray-50`}>
      <td className="px-4 py-2">
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          className="rounded border-gray-300"
        />
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-2">
          {user.profile_img && (
            <img
              src={user.profile_img}
              alt=""
              className="h-8 w-8 rounded-full"
            />
          )}
          <div>
            <div className="font-medium text-gray-900">{user.username}</div>
            <div className="text-xs text-gray-500 font-mono">
              {user.pub.slice(0, 8)}…
            </div>
          </div>
        </div>
      </td>
      <td className="px-4 py-2 relative">
        <span
          onClick={() => setShowRole(!showRole)}
          className={`inline-block px-2 py-1 text-xs font-semibold rounded ${
            colors[user.role]
          }`}
        >
          {user.role}
        </span>
        {showRole && (
          <div
            className="absolute mt-1 left-0 bg-white border border-gray-300 rounded shadow z-10"
            style={{ minWidth: '6rem' }}
          >
            {['user', 'vip', 'store', 'admin'].map((r) => (
              <button
                key={r}
                onClick={() => {
                  onUpdateRole(user.pub, r);
                  setShowRole(false);
                }}
                className="block w-full px-3 py-2 text-sm hover:bg-gray-100"
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </td>
      <td className="px-4 py-2 text-sm text-gray-500">{user.createdAt}</td>
      <td className="px-4 py-2">
        <span
          className={`inline-block px-2 py-1 text-xs font-semibold rounded ${statusClass}`}
        >
          {statusLabel}
        </span>
      </td>
      <td className="px-4 py-2 relative">
        <button onClick={() => setShowAct(!showAct)}>⋯</button>
        {showAct && (
          <div
            className="absolute right-0 mt-1 bg-white border border-gray-300 rounded shadow z-10"
            style={{ minWidth: '6rem' }}
          >
            {user.banned ? (
              <button
                onClick={() => {
                  onUnbanUser(user.pub);
                  setShowAct(false);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-green-600 hover:bg-gray-100"
              >
                Unban User
              </button>
            ) : (
              <button
                onClick={() => {
                  handleBan();
                  setShowAct(false);
                }}
                className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-gray-100"
              >
                Ban User
              </button>
            )}

            {/* Make Admin / Demote Admin */}
            <button
              onClick={() => {
                const newRole = user.role === 'user' ? 'admin' : 'user';
                onUpdateRole(user.pub, newRole);
                setShowAct(false);
              }}
              className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
            >
              {user.role === 'user' ? 'Make Admin' : 'Demote Admin'}
            </button>

            <button
              onClick={() => {
                navigator.clipboard.writeText(user.pub);
                setShowAct(false);
              }}
              className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
            >
              Copy Public Key
            </button>
          </div>
        )}
      </td>
    </tr>
  );
};

UsersPanel.propTypes = {
  onUpdateRole: PropTypes.func.isRequired,
  onBanUser: PropTypes.func.isRequired,
  onUnbanUser: PropTypes.func.isRequired,
};
UserRow.propTypes = {
  user: PropTypes.object.isRequired,
  selected: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
  onUpdateRole: PropTypes.func.isRequired,
  onBanUser: PropTypes.func.isRequired,
  onUnbanUser: PropTypes.func.isRequired,
};

export default UsersPanel;
