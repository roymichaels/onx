import { useEffect, useState } from 'react';
import { gun } from '../common/gun';
import { toast } from 'react-hot-toast';
import axios from 'axios';

const CategorySelector = ({
  selectedCategory,
  setSelectedCategory,
  isAdmin,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryImage, setCategoryImage] = useState(null);
  const [categoryList, setCategoryList] = useState([]);

  const defaultImage =
    'https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK';

  useEffect(() => {
    const categoriesRef = gun.get('categories');

    const updateCategories = {};
    categoriesRef.map().on((data, key) => {
      if (!data) {
        setCategoryList((prev) => prev.filter((cat) => cat.key !== key));
        return;
      }
      updateCategories[key] = { ...data, key };
      setCategoryList(Object.values(updateCategories));
    });

    return () => {
      categoriesRef.off();
    };
  }, []);

  const handleCreateCategory = async () => {
    const trimmedName = categoryName.trim();
    if (!trimmedName || !categoryImage) {
      toast.error('Please provide both a valid category name and image.');
      return;
    }

    const categoryKey = trimmedName.toLowerCase();
    const isDuplicate = categoryList.some((cat) => cat?.key === categoryKey);

    if (isDuplicate) {
      toast.error('A category with this name already exists.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', categoryImage);

      const res = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: import.meta.env.VITE_PINATA_JWT,
          },
        }
      );

      const imageUrl = `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
      const newCategory = {
        key: categoryKey,
        name: trimmedName,
        imageUrl,
      };

      gun.get('categories').get(categoryKey).put(newCategory);
      toast.success('Category created successfully!');
      setCategoryName('');
      setCategoryImage(null);
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error creating category:', error);
      toast.error('Failed to create category.');
    }
  };

  const handleDeleteCategory = (categoryKey) => {
    gun.get('categories').get(categoryKey).put(null);
    setCategoryList((prev) => prev.filter((cat) => cat.key !== categoryKey));
    toast.success('Category deleted');
  };

  const allCategory = {
    key: 'all',
    name: 'All',
    imageUrl: defaultImage,
  };

  const filteredCategories = categoryList.filter(
    (cat, index, self) =>
      cat &&
      cat.key !== 'all' &&
      index === self.findIndex((c) => c.key === cat.key)
  );

  const fullCategoryList = [allCategory, ...filteredCategories];

  return (
    <>
      <div className="flex gap-6 overflow-x-auto py-8 px-2 w-full">
        {isAdmin && (
          <div
            className="flex flex-col items-center cursor-pointer"
            onClick={() => setIsModalOpen(true)}
          >
            <div className="w-20 h-20 rounded-lg border-4 border-gray-300 flex items-center justify-center text-gray-500">
              <i className="fi fi-rr-add text-2xl"></i>
            </div>
            <p className="text-sm mt-2 text-gray-700 text-center">
              Add Category
            </p>
          </div>
        )}

        {fullCategoryList.map((category) => (
          <div
            key={category.key}
            className={`flex flex-col items-center cursor-pointer transition-all duration-300 relative ${
              selectedCategory === category.key
                ? 'transform translate-y-[-10px] scale-110'
                : ''
            }`}
            onClick={() =>
              setSelectedCategory(category.key === 'all' ? '' : category.key)
            }
          >
            <div
              className={`w-20 h-20 rounded-xl transition-all duration-300 ${
                selectedCategory === category.key
                  ? 'border-blue-500 shadow-lg'
                  : 'border-gray-300'
              } overflow-hidden`}
            >
              <img
                src={category.imageUrl || defaultImage}
                alt={category.name}
                className="w-full h-full object-cover"
              />
              {isAdmin && category.key !== 'all' && (
                <button
                  className="absolute -top-3 -right-3 text-red rounded-full w-6 h-6 flex items-center justify-center font-bold text-xl"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteCategory(category.key);
                  }}
                >
                  &times;
                </button>
              )}
            </div>
            <p
              className={`text-sm mt-2 transition-all duration-300 ${
                selectedCategory === category.key
                  ? 'text-blue-500 font-semibold'
                  : 'text-gray-700'
              } text-center`}
            >
              {category.name}
            </p>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div
          className="fixed  inset-0 z-50 bg-black bg-opacity-50 flex justify-center items-center"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-lg shadow-lg w-full max-w-md p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
              onClick={() => setIsModalOpen(false)}
            >
              <i className="fi fi-rr-cross text-xl"></i>
            </button>
            <h2 className="text-lg font-semibold mb-4 text-center">
              Create Category
            </h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category Name
              </label>
              <input
                type="text"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="w-full px-4 py-2 border rounded-md"
                placeholder="Enter category name"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Upload Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setCategoryImage(e.target.files[0])}
                className="w-full px-4 py-2 border rounded-md"
              />
            </div>
            <div className="flex justify-end gap-4">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCategory}
                className="px-4 py-2 bg-black text-white rounded-md hover:bg-blue-600"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CategorySelector;
