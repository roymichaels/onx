// ✅ UnfoldingCategoryList.jsx (WhatsApp-style rounded filters)
import React from 'react';

const UnfoldingCategoryList = ({
  categories = [],
  onSelect,
  selectedKeys = [],
}) => {
  return (
    <div className="flex flex-wrap gap-2 px-2 py-3">
      {categories.map((cat) => (
        <button
          key={cat.key}
          onClick={() => onSelect(cat.key)}
          className={`rounded-full px-4 py-2 text-sm font-medium ${
            selectedKeys.includes(cat.key) ? 'btn-dark' : 'btn-light'
          }`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
};

export default UnfoldingCategoryList;
