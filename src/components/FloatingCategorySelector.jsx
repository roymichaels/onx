import { useEffect, useState } from 'react';
import { gun } from '../common/gun';
import EditCategoryModal from './EditCategoryModal';
import { useAdmin } from '../contexts/AdminContext';

const FloatingCategorySelector = ({ onSelect }) => {
  const [categories, setCategories] = useState([]);
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState('');
  const { isAdmin } = useAdmin();

  useEffect(() => {
    const fetched = [];
    gun
      .get('categories')
      .map()
      .once((cat) => {
        if (cat?.name && !cat?.parentKey) {
          fetched.push(cat);
          setCategories([...fetched]);
        }
      });
  }, []);

  const handleSelect = (key) => {
    const newKey = selected === key ? '' : key; // toggle selection
    setSelected(newKey);
    onSelect(newKey); // notify parent
  };

  return (
    <div className="w-full">
      {/* Filter row */}
      <div className="flex items-center gap-2 px-2 pb-3 pt-2 overflow-x-auto scrollbar-hide">
        {/* Add/edit button */}
        {expanded && isAdmin && (
          <div
            onClick={() => setEditing({})}
            className="w-8 h-8 shrink-0 rounded-lg bg-[#100A10] hover:bg-[#100A10] flex items-center justify-center cursor-pointer transition opacity-70"
          >
            <i className="fi fi-rr-plus text-white text-xs " />
          </div>
        )}

        {expanded &&
          categories.map((cat) => (
            <div
              key={cat.key}
              onClick={() => handleSelect(cat.key)}
              className={`flex flex-col items-center justify-center shrink-0 cursor-pointer transition duration-150 ease-in-out ${
                selected === cat.key ? 'scale-105' : 'opacity-70'
              }`}
            >
              <div
                className={`w-full h-8 rounded-lg bg-[#100A10] flex items-center p-4 justify-center mb-1 shadow ${
                  selected === cat.key ? 'ring-2 ring-[#D3AF37]' : ''
                }`}
              >
                <img
                  src={cat.imageUrl || '/default-icon.svg'}
                  alt={cat.name}
                  className="w-7 h-7 object-contain"
                />
                <span className="text-xs font-medium text-center w-full truncate text-white">
                  {cat.name}
                </span>
              </div>
            </div>
          ))}
        {/* Categories */}
        {editing && (
          <EditCategoryModal
            category={editing}
            onClose={() => setEditing(null)}
          />
        )}
      </div>
    </div>
  );
};

export default FloatingCategorySelector;
