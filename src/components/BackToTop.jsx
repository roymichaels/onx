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
      className="fixed bottom-8 right-6 bg-black text-white p-3 rounded-full shadow-lg z-50 hover:bg-gray-800 transition"
      title="Back to Top"
    >
      ⬆️
    </button>
  );
};

export default BackToTop;
