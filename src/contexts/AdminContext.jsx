import { createContext, useContext, useState, useEffect } from 'react';
import { user } from '../common/gun';

export const AdminContext = createContext();

const AdminProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(
    () => sessionStorage.getItem('isAdmin') === 'true'
  );
  const [isStorePostlistUser, setIsStorePostlistUser] = useState(
    () => sessionStorage.getItem('isStoreUser') === 'true'
  );
  const [adminChecked, setAdminChecked] = useState(false);
  const [adminUsername, setAdminUsername] = useState(
    () => sessionStorage.getItem('adminUsername') || ''
  );

  // Constants for admin validation
  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim());

  const STORE_POSTLIST_USERNAME = (
    import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser'
  )
    .split(',')
    .map((username) => username.trim());

  const isStrictMatch = (input, target) =>
    input?.toLowerCase() === target?.toLowerCase();

  const checkIsAdminUser = (alias) =>
    ADMIN_USERNAMES.some((admin) => isStrictMatch(alias, admin));

  const checkIsStorePostlistUser = (alias) =>
    STORE_POSTLIST_USERNAME.some((store) => isStrictMatch(alias, store));

  useEffect(() => {
    let isMounted = true;

    // Check admin status whenever user changes
    const checkAdminStatus = () => {
      user.get('alias').on((alias) => {
        if (!isMounted) return;

        if (alias) {
          if (import.meta.env.DEV) {
            console.log('Checking admin status for:', alias);
          }

          const isAdminUser = checkIsAdminUser(alias);
          const isStoreUser = checkIsStorePostlistUser(alias);

          setIsAdmin(isAdminUser);
          setIsStorePostlistUser(isStoreUser);
          setAdminUsername(alias);

          // Save admin status to prevent flashing
          sessionStorage.setItem('isAdmin', isAdminUser);
          sessionStorage.setItem('isStoreUser', isStoreUser);
          sessionStorage.setItem('adminUsername', alias);
        } else {
          // Clear admin status if no user
          setIsAdmin(false);
          setIsStorePostlistUser(false);
          setAdminUsername('');
          sessionStorage.removeItem('isAdmin');
          sessionStorage.removeItem('isStoreUser');
          sessionStorage.removeItem('adminUsername');
        }
        setAdminChecked(true);
      });
    };

    checkAdminStatus();

    // Cleanup
    return () => {
      isMounted = false;
    };
  }, []);

  // Persist admin state to sessionStorage whenever it changes
  useEffect(() => {
    sessionStorage.setItem('isAdmin', isAdmin);
    sessionStorage.setItem('isStoreUser', isStorePostlistUser);
    if (adminUsername) {
      sessionStorage.setItem('adminUsername', adminUsername);
    } else {
      sessionStorage.removeItem('adminUsername');
    }
  }, [isAdmin, isStorePostlistUser, adminUsername]);

  // Enhanced logout function
  const logoutAdmin = () => {
    // Clear admin states
    setIsAdmin(false);
    setIsStorePostlistUser(false);
    setAdminUsername('');

    // Clear storage
    sessionStorage.clear();
    localStorage.clear();

    // Clear Gun user
    if (user && user.is) {
      user.leave();
    }

    // Force reload to clear all states
    window.location.href = '/signin';
  };

  return (
    <AdminContext.Provider
      value={{
        isAdmin,
        isStorePostlistUser,
        adminChecked,
        adminUsername,
        logoutAdmin,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export default AdminProvider;

// Custom hook
export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
