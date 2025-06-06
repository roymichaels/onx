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
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryList, setCategoryList] = useState([]);

  useEffect(() => {
    const ref = gun.get('categories');
    const collected = {};

    const listener = ref.map().once((cat, key) => {
      if (!cat || !cat.name || !key) return;

      collected[key] = { ...cat, key };

      const unique = Object.values(collected).filter(
        (v, i, a) => a.findIndex((t) => t.key === v.key) === i
      );

      setCategoryList(unique);
    });

    return () => ref.off();
  }, []);

  const openModal = (cat = null) => {
    setEditingCategory(cat);
    setModalOpen(true);
  };

  const allCategory = {
    key: 'all',
    name: 'All',
    imageUrl: defaultImage,
  };

  const filtered = categoryList.filter(
    (cat, i, self) =>
      cat &&
      cat.key !== 'all' &&
      !cat.parentKey && // <- root level only for now
      i === self.findIndex((c) => c.key === cat.key)
  );

  const fullList = [allCategory, ...filtered];

  return (
    <>
      <div className="flex gap-6 overflow-x-auto py-8 px-2 w-full">
        {isAdmin && (
          <div
            className="flex flex-col items-center cursor-pointer"
            onClick={() => openModal(null)}
          >
            <div className="w-20 h-20 rounded-xlflex items-center justify-center text-gray-500">
              <i className="fi fi-rr-add text-2xl"></i>
            </div>
            <p className="text-sm mt-2 text-gray-700 text-center">Add</p>
          </div>
        )}

        {fullList.map((cat) => (
          <div
            key={cat.key}
            className={`relative flex flex-col items-center group cursor-pointer ${
              selectedCategory === cat.key
                ? 'transform -translate-y-2 scale-110'
                : ''
            }`}
            onClick={() =>
              setSelectedCategory(cat.key === 'all' ? '' : cat.key)
            }
          >
            <div className="relative w-20 h-20 rounded-xl overflow-hidden shadow-sm">
              <img
                src={cat.imageUrl || defaultImage}
                className="w-full h-full object-cover"
                alt={cat.name}
              />
              {isAdmin && cat.key !== 'all' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openModal(cat);
                  }}
                  className="absolute top-1 right-1 text-white shadow text-xs sm:block  group-hover:block"
                >
                  <i className="fi-rr-edit"></i>
                </button>
              )}
            </div>
            <p
              className={`text-sm mt-2 text-center ${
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
          onClose={() => setModalOpen(false)}
          category={editingCategory}
          isEditMode={!!editingCategory}
        />
      )}
    </>
  );
};

export default CategorySelector;
