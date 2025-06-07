// components/BackToTop.jsx
import { useEffect, useState } from 'react';

const BackToTop = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShow(window.scrollY > 300);
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  if (!show) return null;

  return (
    <button
      onClick={scrollToTop}
      className="fixed bottom-20 left-6 text-4xl p-3 rounded-full shadow-lg z-50 hover:bg-gray-800 transition"
      title="Back to Top"
    >
      ⬆️
    </button>
  );
};

export default BackToTop;
