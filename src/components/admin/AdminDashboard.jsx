import React, { useContext } from 'react';
import { AdminContext } from '../../common/AdminContext';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const { isAdmin, adminUsername, logoutAdmin } = useContext(AdminContext);
  const navigate = useNavigate();

  if (!isAdmin) {
    return <p>You do not have access to this page.</p>;
  }

  const handleLogout = () => {
    logoutAdmin();
    navigate('/');
  };

  return (
    <div className="admin-dashboard">
      <h1>Welcome, {adminUsername}</h1>
      <button onClick={() => navigate('/admin/posts')}>Manage Posts</button>
      <button onClick={handleLogout} className="text-black">
        Logout
      </button>
    </div>
  );
};

export default AdminDashboard;
