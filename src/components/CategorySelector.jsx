import React from 'react';

const CategorySelector = ({
  selectedCategory,
  onCategorySelect,
  categories,
}) => {
  return (
    <div className="category-selector">
      <select
        value={selectedCategory}
        onChange={(e) => onCategorySelect(e.target.value)}
        className="input-box"
      >
        {categories.map((category) => (
          <option key={category.key} value={category.key}>
            {category.display}
          </option>
        ))}
      </select>
    </div>
  );
};

export default CategorySelector;
