// components/LoadMore.jsx
import { useEffect, useState, useRef } from 'react';

const LoadMore = ({
  items = [],
  itemsPerPage = 6,
  renderItem,
  wrapperClassName = 'flex flex-col gap-6',
}) => {
  const [visibleCount, setVisibleCount] = useState(itemsPerPage);
  const containerRef = useRef();

  useEffect(() => {
    if (visibleCount > itemsPerPage) {
      const lastItem = containerRef.current?.lastElementChild;
      lastItem?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [visibleCount]);

  const visibleItems = items.slice(0, visibleCount);

  return (
    <div className={wrapperClassName} ref={containerRef}>
      {visibleItems.map(renderItem)}

      {visibleItems.length < items.length && (
        <button
          onClick={() => setVisibleCount((prev) => prev + itemsPerPage)}
          className="mt-6 px-4 py-2 mx-auto bg-black text-white rounded hover:bg-gray-800 transition col-span-full md:mb-24"
        >
          Load More
        </button>
      )}
    </div>
  );
};

export default LoadMore;
