import { useEffect, useState } from 'react';
import { fetchUserCategories } from '../common/gun';

const CategoryTabs = ({ selectedCategory, onCategorySelect, ownerPub }) => {
  const [categories, setCategories] = useState(['All']); // Default to "All"

  useEffect(() => {
    if (ownerPub) {
      fetchUserCategories(ownerPub, (fetchedCategories) => {
        const uniqueCategories = Array.from(
          new Set(['All', ...fetchedCategories])
        );
        setCategories(uniqueCategories);
      });
    }
  }, [ownerPub]);

  const handleTabClick = (category) => {
    onCategorySelect(category === 'All' ? '' : category);
  };

  return (
    <div className="flex gap-4 overflow-x-auto py-4 px-2 w-full">
      {categories.map((category, index) => (
        <button
          key={index}
          className={`px-4 py-2 rounded-full text-sm font-medium ${
            selectedCategory === category
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-800'
          }`}
          onClick={() => handleTabClick(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
};

export default CategoryTabs;
