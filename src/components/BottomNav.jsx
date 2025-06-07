// src/components/BottomNav.jsx
import { Link, useLocation } from 'react-router-dom';

const BottomNav = () => {
  const { pathname } = useLocation();

  const tabs = [
    { label: 'Feed', icon: 'fi fi-rr-home', path: '/' },
    { label: 'Search', icon: 'fi fi-rr-search', path: '/search' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t z-50 flex justify-around py-2">
      {tabs.map((tab) => (
        <Link
          key={tab.path}
          to={tab.path}
          className={`flex flex-col items-center text-sm ${
            pathname === tab.path ? 'text-black' : 'text-gray-400'
          }`}
        >
          <i className={`${tab.icon} text-xl`}></i>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
};

export default BottomNav;
