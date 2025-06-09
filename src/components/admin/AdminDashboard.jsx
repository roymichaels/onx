import { useContext, useEffect, useState } from 'react';
import { useAdmin } from '../../contexts/AdminContext';
import { UserContext } from '../../App';
import { gun } from '../../common/gun';
import UsersPanel from './UsersPanel';
// import PostsPanel from './PostsPanel';
// import AnalyticsPanel from './AnalyticsPanel';
// import SystemPanel from './SystemPanel';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [systemStats, setSystemStats] = useState({});
  const [loading, setLoading] = useState(true);
  const { isAdmin, isSuperAdmin } = useAdmin();
  const { userAuth } = useContext(UserContext);
  const adminUsername = userAuth.username;

  // Load all data on mount
  // In AdminDashboard.jsx
  useEffect(() => {
    if (!isAdmin) return;

    console.log('Loading admin dashboard data...');
    Promise.all([loadUsers(), loadPosts(), loadSystemStats()])
      .then(() => {
        console.log('Admin dashboard data loaded');
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error loading admin data:', err);
        setLoading(false);
      });
  }, [isAdmin]);
  const loadUsers = () => {
    return new Promise((resolve) => {
      const usersList = [];
      const processedPubs = new Set();

      const fetchUserData = async (userPub) => {
        if (!userPub || processedPubs.has(userPub)) return;
        processedPubs.add(userPub);

        const user = {
          pub: userPub,
          username: '—',
          createdAt: '—',
          createdAtRaw: 0,
          role: 'user',
          profile_img: '',
          banned: false,
          isActive: false,
          lastActive: 'Never',
        };

        try {
          // Fetch all user data concurrently
          const [
            userData,
            alias,
            role,
            profileImg,
            banned,
            createdAt,
            lastActive,
          ] = await Promise.all([
            new Promise((r) => gun.user(userPub).on(r)),
            new Promise((r) => gun.user(userPub).get('alias').on(r)),
            new Promise((r) => gun.user(userPub).get('role').on(r)),
            new Promise((r) => gun.user(userPub).get('profile_img').on(r)),
            new Promise((r) => gun.user(userPub).get('banned').on(r)),
            new Promise((r) => gun.user(userPub).get('createdAt').on(r)),
            new Promise((r) => gun.user(userPub).get('lastActive').on(r)),
          ]);

          if (!userData) return;

          // Update user object with fetched data
          if (alias) user.username = alias;
          if (role) user.role = role;
          if (profileImg) user.profile_img = profileImg;
          if (banned !== undefined) user.banned = !!banned;
          if (createdAt) {
            user.createdAt = new Date(createdAt).toLocaleDateString();
            user.createdAtRaw = createdAt;
          }
          if (lastActive) {
            user.lastActive = new Date(lastActive).toLocaleDateString();
            user.isActive = Date.now() - lastActive < 7 * 24 * 60 * 60 * 1000;
          }

          usersList.push(user);
          setUsers([...usersList]);
          console.log(`Loaded user: ${alias || userPub}`);
        } catch (err) {
          console.error(`Error loading user ${userPub}:`, err);
        }
      };
      // Method 1: Get users from users index
      gun
        .get('users')
        .map()
        .on((data, userPub) => {
          fetchUserData(userPub);
        });

      // Method 2: Get users from graph
      const graph = gun.back(-1)._.graph;
      if (graph) {
        Object.keys(graph)
          .filter((key) => key.startsWith('~') && !key.includes('@'))
          .forEach((key) => {
            const userPub = key.slice(1);
            fetchUserData(userPub);
          });
      }

      // Method 3: Try to get users from aliases index
      gun
        .get('~@')
        .map()
        .on((data, alias) => {
          if (data && data['#']) {
            const userPub = data['#'].slice(1).split('/')[0];
            fetchUserData(userPub);
          }
        });
      // Ensure we resolve with the latest user list
      setTimeout(() => {
        console.log(`Found ${usersList.length} total users`);
        resolve(usersList);
      }, 2000);
    });
  };
  // Also check graph for any users that might not be in the index

  const loadPosts = () => {
    return new Promise((resolve) => {
      const postsList = [];

      gun
        .get('post/${postID}')
        .map()
        .on(async (postData, postId) => {
          if (!postData || !postId) return;

          const fullPost = {
            id: postId,
            ...postData,
            approved: postData.approved || false,
            deleted: postData.deleted || false,
          };

          // Get author info
          if (postData.author?.['#']) {
            const authorPub = postData.author['#'].split('/')[1];
            if (authorPub) {
              await new Promise((authorResolve) => {
                gun
                  .user(authorPub)
                  .get('alias')
                  .on((alias) => {
                    fullPost.authorUsername = alias || 'Anonymous';
                    authorResolve();
                  });
              });
            }
          }

          postsList.push(fullPost);
          setPosts([...postsList]);
        });

      setTimeout(() => resolve(postsList), 1000);
    });
  };

  const loadSystemStats = () => {
    return new Promise((resolve) => {
      const stats = {
        totalNodes: Object.keys(gun.back(-1)._.graph || {}).length,
        connectedPeers: 0,
        lastSync: Date.now(),
        uptime: Date.now(),
      };

      // Try to get peer info
      gun.on('hi', (peer) => {
        stats.connectedPeers++;
      });

      setSystemStats(stats);
      resolve(stats);
    });
  };

  // Admin actions
  // in AdminDashboard.jsx
  const updateUserRole = (userPub, newRole) => {
    gun
      .get('user')
      .get(userPub)
      .get('profile')
      .get('role')
      .put(newRole, (ack) => {
        if (ack.err) {
          console.error('Failed to update role:', ack.err);
          return;
        }
        // Only runs on success:
        setUsers((prev) =>
          prev.map((u) => (u.pub === userPub ? { ...u, role: newRole } : u))
        );
      });
  };

  const banUser = (userPub, reason = '') => {
    const timestamp = Date.now();

    gun.user(userPub).get('banned').put(true);
    gun.user(userPub).get('bannedAt').put(timestamp);
    gun.user(userPub).get('banReason').put(reason);
    gun.user(userPub).get('bannedBy').put(adminUsername);

    // Update local state
    setUsers((prev) =>
      prev.map((u) =>
        u.pub === userPub
          ? {
              ...u,
              banned: true,
              bannedAt: timestamp,
              banReason: reason,
            }
          : u
      )
    );
  };

  const unbanUser = (userPub) => {
    gun.user(userPub).get('banned').put(false);
    gun.user(userPubKey).get('unbannedAt').put(Date.now());
    gun.user(userPub).get('unbannedBy').put(adminUsername);

    setUsers((prev) =>
      prev.map((u) => (u.pub === userPub ? { ...u, banned: false } : u))
    );
  };

  const deletePost = (postId, reason = '') => {
    gun.get('post').get(postId).get('deleted').put(true);
    gun.get('post').get(postId).get('deletedAt').put(Date.now());
    gun.get('post').get(postId).get('deletedBy').put(adminUsername);
    gun.get('post').get(postId).get('deleteReason').put(reason);

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, deleted: true, deleteReason: reason } : p
      )
    );
  };

  const approvePost = (postId) => {
    gun.get('post').get(postId).get('approved').put(true);
    gun.get('post').get(postId).get('approvedAt').put(Date.now());
    gun.get('post').get(postId).get('approvedBy').put(adminUsername);

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, approved: true } : p))
    );
  };

  const handleLogout = () => {
    logoutAdmin();
    useNavigate('/');
  };

  // Calculate dashboard stats
  const getDashboardStats = () => {
    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.isActive).length;
    const bannedUsers = users.filter((u) => u.banned).length;
    const totalPosts = posts.length;
    const pendingPosts = posts.filter((p) => !p.approved && !p.deleted).length;
    const deletedPosts = posts.filter((p) => p.deleted).length;

    return {
      totalUsers,
      activeUsers,
      bannedUsers,
      totalPosts,
      pendingPosts,
      deletedPosts,
      ...systemStats,
    };
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">
            Access Denied
          </h2>
          <p className="text-gray-600">You do not have admin privileges.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = getDashboardStats();
  const tabs = [
    { id: 'users', label: 'Users', count: stats.totalUsers },
    { id: 'posts', label: 'Posts', count: stats.totalPosts },
    { id: 'analytics', label: 'Analytics', count: null },
    { id: 'system', label: 'System', count: null },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                ONX Admin Panel
              </h1>
              <p className="text-sm text-gray-500">
                Welcome back, {adminUsername}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm text-red-600 hover:text-red-800 border border-red-300 hover:border-red-400 rounded-md transition-colors"
            >
              Logout
            </button>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 py-4 border-t">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {stats.totalUsers}
              </div>
              <div className="text-xs text-gray-500">Total Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {stats.activeUsers}
              </div>
              <div className="text-xs text-gray-500">Active Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {stats.bannedUsers}
              </div>
              <div className="text-xs text-gray-500">Banned Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {stats.totalPosts}
              </div>
              <div className="text-xs text-gray-500">Total Posts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {stats.pendingPosts}
              </div>
              <div className="text-xs text-gray-500">Pending</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">
                {stats.totalNodes}
              </div>
              <div className="text-xs text-gray-500">DB Nodes</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex space-x-8 border-t">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-black text-black'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className="ml-2 py-0.5 px-2 rounded-full bg-gray-100 text-gray-600 text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mb-20">
        {activeTab === 'users' && (
          <UsersPanel
            onUpdateRole={updateUserRole}
            onBanUser={banUser}
            onUnbanUser={unbanUser}
          />
        )}

        {/* {activeTab === 'posts' && (
          <PostsPanel
            posts={posts}
            onDeletePost={deletePost}
            onApprovePost={approvePost}
            onRefresh={loadPosts}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPanel users={users} posts={posts} stats={stats} />
        )}

        {activeTab === 'system' && (
          <SystemPanel
            gun={gun}
            stats={systemStats}
            onRefresh={loadSystemStats}
          />
        )} */}
      </div>
    </div>
  );
};

export default AdminDashboard;
