import { useState, useMemo, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { fetchAllUsers } from '../../utils/fetchAllUsers';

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

  // Filter and search logic
  const filteredUsers = useMemo(() => {
    let filtered = users;

    // Apply role filter
    if (activeFilter !== 'all') {
      if (activeFilter === 'banned') {
        filtered = filtered.filter((u) => u.banned);
      } else if (activeFilter === 'active') {
        filtered = filtered.filter((u) => u.isActive);
      } else {
        filtered = filtered.filter((u) => u.role === activeFilter);
      }
    }

    // Apply search
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (u) =>
          u.username.toLowerCase().includes(term) ||
          u.pub.toLowerCase().includes(term) ||
          u.role.toLowerCase().includes(term)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (sortBy === 'createdAt') {
        aVal = a.createdAtRaw || 0;
        bVal = b.createdAtRaw || 0;
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    return filtered;
  }, [users, activeFilter, searchTerm, sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleSelectUser = (userPub) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userPub)) {
      newSelected.delete(userPub);
    } else {
      newSelected.add(userPub);
    }
    setSelectedUsers(newSelected);
    setShowBulkActions(newSelected.size > 0);
  };

  const handleSelectAll = () => {
    if (selectedUsers.size === filteredUsers.length) {
      setSelectedUsers(new Set());
      setShowBulkActions(false);
    } else {
      setSelectedUsers(new Set(filteredUsers.map((u) => u.pub)));
      setShowBulkActions(true);
    }
  };

  const handleBulkRoleUpdate = (role) => {
    selectedUsers.forEach((pub) => onUpdateRole(pub, role));
    setSelectedUsers(new Set());
    setShowBulkActions(false);
  };

  const handleBulkBan = () => {
    const reason = prompt('Ban reason (optional):') || 'Bulk ban action';
    selectedUsers.forEach((pub) => onBanUser(pub, reason));
    setSelectedUsers(new Set());
    setShowBulkActions(false);
  };

  const filters = [
    { id: 'all', label: 'All Users', count: users.length },
    {
      id: 'admin',
      label: 'Admins',
      count: users.filter((u) => u.role === 'admin').length,
    },
    {
      id: 'vip',
      label: 'VIP',
      count: users.filter((u) => u.role === 'vip').length,
    },
    {
      id: 'store',
      label: 'Store',
      count: users.filter((u) => u.role === 'store').length,
    },
    {
      id: 'user',
      label: 'Users',
      count: users.filter((u) => u.role === 'user').length,
    },
    {
      id: 'banned',
      label: 'Banned',
      count: users.filter((u) => u.banned).length,
    },
    {
      id: 'active',
      label: 'Active (7d)',
      count: users.filter((u) => u.isActive).length,
    },
  ];

  const getSortIcon = (field) => {
    if (sortBy !== field) return '↕️';
    return sortOrder === 'asc' ? '↑' : '↓';
  };

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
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
              className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 flex items-center gap-2"
              disabled={loading}
            >
              <span className={loading ? 'animate-spin' : ''}>🔄</span>
              {loading ? 'Loading...' : 'Refresh'}
            </button>
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mt-4">
          {filters.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setActiveFilter(filter.id)}
              className={`px-3 py-1 text-sm rounded-full border ${
                activeFilter === filter.id
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {filter.label} ({filter.count})
            </button>
          ))}
        </div>

        {/* Bulk Actions */}
        {showBulkActions && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex items-center justify-between">
              <span className="text-sm text-blue-800">
                {selectedUsers.size} users selected
              </span>
              <div className="flex gap-2">
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      handleBulkRoleUpdate(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  className="text-sm border border-blue-300 rounded px-2 py-1"
                >
                  <option value="">Change Role...</option>
                  <option value="user">User</option>
                  <option value="vip">VIP</option>
                  <option value="store">Store</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={handleBulkBan}
                  className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Ban Selected
                </button>
                <button
                  onClick={() => {
                    setSelectedUsers(new Set());
                    setShowBulkActions(false);
                  }}
                  className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={
                    selectedUsers.size === filteredUsers.length &&
                    filteredUsers.length > 0
                  }
                  onChange={handleSelectAll}
                  className="rounded border-gray-300"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider  hover:bg-gray-100"
                onClick={() => handleSort('role')}
              >
                Role {getSortIcon('role')}
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider  hover:bg-gray-100"
                onClick={() => handleSort('createdAt')}
              >
                Created {getSortIcon('createdAt')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredUsers.map((user) => (
              <UserRow
                key={user.pub}
                user={user}
                selected={selectedUsers.has(user.pub)}
                onSelect={() => handleSelectUser(user.pub)}
                onUpdateRole={onUpdateRole}
                onBanUser={onBanUser}
                onUnbanUser={onUnbanUser}
              />
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                  {searchTerm || activeFilter !== 'all'
                    ? 'No users match your filters'
                    : 'No users found'}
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
  const [showActions, setShowActions] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  const handleRoleChange = (newRole) => {
    onUpdateRole(user.pub, newRole);
    setShowRoleDropdown(false);
  };

  const handleBan = () => {
    const reason = prompt('Ban reason (optional):') || 'Manual ban';
    onBanUser(user.pub, reason);
    setShowActions(false);
  };

  const getRoleColor = (role) => {
    const colors = {
      admin: 'bg-red-100 text-red-800',
      vip: 'bg-purple-100 text-purple-800',
      store: 'bg-blue-100 text-blue-800',
      user: 'bg-gray-100 text-gray-800',
    };
    return colors[role] || colors.user;
  };

  const getStatusColor = (user) => {
    if (user.banned) return 'bg-red-100 text-red-800';
    if (user.isActive) return 'bg-green-100 text-green-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (user) => {
    if (user.banned) return 'Banned';
    if (user.isActive) return 'Active';
    return 'Inactive';
  };

  return (
    <tr className={`hover:bg-gray-50 ${selected ? 'bg-blue-50' : ''}`}>
      <td className="px-6 py-4">
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          className="rounded border-gray-300"
        />
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center">
          {user.profile_img && (
            <img
              src={user.profile_img}
              alt=""
              className="h-8 w-8 rounded-full mr-3"
            />
          )}
          <div>
            <div className="text-sm font-medium text-gray-900">
              {user.username}
            </div>
            <div className="text-sm text-gray-500 font-mono">
              {user.pub.slice(0, 8)}...
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="relative">
          <span
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleColor(
              user.role
            )}`}
          >
            {user.role}
          </span>
          {showRoleDropdown && (
            <div
              className="absolute left-0 mt-1 w-32 bg-white border border-gray-300 rounded-md shadow-lg"
              style={{ zIndex: 9999 }}
            >
              {['user', 'vip', 'store', 'admin'].map((role) => (
                <button
                  key={role}
                  onClick={() => handleRoleChange(role)}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
                >
                  {role}
                </button>
              ))}
            </div>
          )}
        </div>
      </td>
      <td className="px-6 py-4 text-sm text-gray-500">{user.createdAt}</td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
            user
          )}`}
        >
          {getStatusText(user)}
        </span>
      </td>
      <td className="px-6 py-4 text-sm font-medium">
        <div className="relative">
          <button
            onClick={() => setShowActions(!showActions)}
            className="text-indigo-600 hover:text-indigo-900"
          >
            ⋯
          </button>
          {showActions && (
            <div
              className="absolute right-0 mt-1 w-32 bg-white border border-gray-300 rounded-md shadow-lg"
              style={{ zIndex: 9999 }}
            >
              <button
                onClick={() => {
                  navigator.clipboard.writeText(user.pub);
                  setShowActions(false);
                }}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
              >
                Copy Public Key
              </button>
              {user.banned ? (
                <button
                  onClick={() => {
                    onUnbanUser(user.pub);
                    setShowActions(false);
                  }}
                  className="block w-full px-3 py-2 text-left text-sm text-green-600 hover:bg-gray-100"
                >
                  Unban User
                </button>
              ) : (
                <button
                  onClick={handleBan}
                  className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-gray-100"
                >
                  Ban User
                </button>
              )}
            </div>
          )}
        </div>{' '}
      </td>
    </tr>
  );
};

// Remove onRefresh from PropTypes since we handle refresh internally
UsersPanel.propTypes = {
  onUpdateRole: PropTypes.func.isRequired,
  onBanUser: PropTypes.func.isRequired,
  onUnbanUser: PropTypes.func.isRequired,
};
UserRow.propTypes = {
  selected: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
  onUpdateRole: PropTypes.func.isRequired,
  onBanUser: PropTypes.func.isRequired,
  onUnbanUser: PropTypes.func.isRequired,
};

export default UsersPanel;
