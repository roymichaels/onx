// src/components/BottomNav.jsx
import { Link, useLocation } from 'react-router-dom';

const BottomNav = () => {
  const { pathname } = useLocation();

  const tabs = [
    { label: 'פיד', icon: 'fi fi-rr-home', path: '/' },
    { label: 'חיפוש', icon: 'fi fi-rr-search', path: '/search' },
    // You can add more tabs here if needed
  ];

  return (
    <>
      {/* Desktop sidebar (hidden on mobile) */}
      <aside className="hidden md:flex fixed top-0 left-0 h-full w-14 flex-col items-center bg-white border-r shadow-sm z-50 pt-6">
        {tabs.map((tab) => (
          <Link
            key={tab.path}
            to={tab.path}
            className={`flex flex-col items-center justify-center w-full font-semibold py-4 ${
              pathname === tab.path
                ? 'text-black  font-black bg-gray-100'
                : 'text-gray-400 '
            }`}
          >
            <i className={`${tab.icon} text-xl mb-1`}></i>
          </Link>
        ))}
      </aside>

      {/* Mobile bottom nav (hidden on desktop) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-50 flex justify-around py-2 shadow-md">
        {tabs.map((tab) => (
          <Link
            key={tab.path}
            to={tab.path}
            className={`flex flex-col items-center text-sm ${
              pathname === tab.path ? 'text-black font-bold' : 'text-gray-400'
            }`}
          >
            <i className={`${tab.icon} text-xl mb-1`}></i>
            {tab.label}
          </Link>
        ))}
      </nav>
    </>
  );
};

export default BottomNav;
