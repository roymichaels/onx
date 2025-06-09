import { useEffect, useState } from 'react';
import { gun } from '../common/gun';
import CategoryModal from './CategoryModal';

const defaultImage =
  'https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK';

const CategorySelector = ({
  selectedCategory,
  setSelectedCategory,
  isAdmin,
}) => {
  const [cats, setCats] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const ref = gun.get('categories');
    const buf = {};
    ref.map().on((c, key) => {
      if (c?.name && key) {
        buf[key] = { ...c, key };
        setCats(Object.values(buf));
      }
    });
    return () => ref.off();
  }, []);

  const display = [
    { key: 'all', name: 'All', imageUrl: defaultImage },
    ...cats.filter((c) => c.key !== 'all'),
  ];

  const open = (cat = null) => {
    setEditing(cat);
    setModalOpen(true);
  };

  return (
    <>
      <div className="flex gap-6 overflow-x-auto py-4 px-2">
        {isAdmin && (
          <div
            onClick={() => open(null)}
            className="flex flex-col items-center cursor-pointer"
          >
            <div className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center">
              <i className="fi fi-rr-add text-2xl text-gray-500" />
            </div>
            <p className="text-sm mt-2 text-gray-700">Add</p>
          </div>
        )}
        {display.map((cat) => (
          <div
            key={cat.key}
            onClick={() =>
              setSelectedCategory(cat.key === 'all' ? '' : cat.key)
            }
            className={`flex flex-col items-center cursor-pointer ${
              selectedCategory === cat.key ? 'scale-110 -translate-y-2' : ''
            }`}
          >
            <div className="relative w-20 h-20 rounded-xl overflow-hidden shadow-sm">
              <img
                src={cat.imageUrl || defaultImage}
                alt={cat.name}
                className="w-full h-full object-cover"
              />
              {isAdmin && cat.key !== 'all' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    open(cat);
                  }}
                  className="absolute top-1 right-1 bg-black bg-opacity-50 text-white rounded-full p-1"
                >
                  <i className="fi fi-rr-edit text-xs" />
                </button>
              )}
            </div>
            <p
              className={`text-sm mt-2 ${
                selectedCategory === cat.key
                  ? 'text-blue-600 font-semibold'
                  : 'text-gray-700'
              }`}
            >
              {cat.name}
            </p>
          </div>
        ))}
      </div>

      {modalOpen && (
        <CategoryModal
          isOpen={modalOpen}
          category={editing}
          isEditMode={!!editing}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
};

export default CategorySelector;
