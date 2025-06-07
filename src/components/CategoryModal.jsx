import { useEffect, useState } from 'react';
import { gun } from '../common/gun';
import { toast } from 'react-hot-toast';
import axios from 'axios';

const CategoryModal = ({ isOpen, onClose, category, isEditMode }) => {
  const [name, setName] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [pricing, setPricing] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setName(category?.name || '');
      setImageUrl(category?.imageUrl || '');
      const parsedPricing =
        typeof category?.pricing === 'string'
          ? JSON.parse(category.pricing)
          : category?.pricing || [];
      setPricing(parsedPricing);
    }
  }, [isOpen, category]);

  const handleAddTier = () => {
    setPricing([...pricing, { from: '', to: '', price: '' }]);
  };

  const handleTierChange = (index, key, value) => {
    const updated = [...pricing];
    updated[index][key] = value;
    setPricing(updated);
  };

  const handleDeleteTier = (index) => {
    setPricing(pricing.filter((_, i) => i !== index));
  };

  const handleDeleteCategory = () => {
    gun.get('categories').get(category.key).put(null);
    toast.success('Category deleted');
    onClose();
  };

  const handleSubmit = async () => {
    if (!name.trim()) return toast.error('Name is required');
    let uploadedImageUrl = imageUrl;

    if (imageFile) {
      const formData = new FormData();
      formData.append('file', imageFile);
      try {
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
        uploadedImageUrl = `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
      } catch (err) {
        console.error('Upload error:', err);
        return toast.error('Failed to upload image');
      }
    }

    const payload = {
      key: name.toLowerCase(),
      name,
      imageUrl: uploadedImageUrl,
      pricing: JSON.stringify(pricing),
      parentKey: parentKey || null,
    };

    gun.get('categories').get(payload.key).put(payload);
    toast.success(isEditMode ? 'Category updated' : 'Category created');
    onClose();
  };

  if (!isOpen) return null;
  const [parentOptions, setParentOptions] = useState([]);
  const [parentKey, setParentKey] = useState('');

  useEffect(() => {
    const ref = gun.get('categories');
    const collected = [];

    ref.map().once((cat, key) => {
      if (!cat || !cat.name || !key) return;
      collected.push({ ...cat, key });
    });

    setTimeout(() => setParentOptions(collected), 500); // slight delay for update
  }, [isOpen]);

  useEffect(() => {
    setParentKey(category?.parentKey || '');
  }, [category]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex justify-center items-center px-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl relative mt-20 mb-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-4 text-xl text-gray-500 hover:text-black"
        >
          ×
        </button>

        <h2 className="text-2xl font-bold text-center mb-6">
          {isEditMode ? 'Edit Category' : 'Create Category'}
        </h2>

        <div className="w-28 h-28 mx-auto relative border border-gray-200 rounded-xl overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Preview"
              className="object-cover w-full h-full"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              <i className="fi fi-rr-image text-3xl"></i>
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                setImageFile(file);
                setImageUrl(URL.createObjectURL(file));
              }
            }}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </div>
        <label className="text-sm font-medium mb-1 block">Name</label>
        <input
          className="w-full mb-4 px-3 py-2 border rounded-md"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <label className="text-sm font-medium mt-6 block">
          Parent Category
        </label>
        <select
          className="w-full mt-1 px-3 py-2 border rounded-md"
          value={parentKey}
          onChange={(e) => setParentKey(e.target.value)}
        >
          <option value="">— None —</option>
          <option value="flowers">Flowers | פרחים</option>
          <option value="extracts">Extracts | תמציות</option>
          <option value="specials">Specials | מיוחדים</option>
        </select>

        <label className="text-sm font-semibold mb-2 block">
          Pricing Tiers (₪)
        </label>
        <div className="space-y-2">
          {pricing.map((tier, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="number"
                placeholder="From"
                value={tier.from}
                onChange={(e) => handleTierChange(i, 'from', e.target.value)}
                className="w-1/4 px-2 py-1 border rounded text-sm"
              />
              <input
                type="number"
                placeholder="To"
                value={tier.to}
                onChange={(e) => handleTierChange(i, 'to', e.target.value)}
                className="w-1/4 px-2 py-1 border rounded text-sm"
              />
              <input
                type="number"
                placeholder="₪"
                value={tier.price}
                onChange={(e) => handleTierChange(i, 'price', e.target.value)}
                className="w-1/3 px-2 py-1 border rounded text-sm"
              />
              <button
                onClick={() => handleDeleteTier(i)}
                className="text-red-500 hover:text-red-700"
              >
                🗑
              </button>
            </div>
          ))}
        </div>

        <button
          className="text-xs text-blue-600 mt-3 underline"
          onClick={handleAddTier}
        >
          + Add Pricing Tier
        </button>
        <label className="text-sm font-medium mt-6 block">
          Parent Category
        </label>
        <div className="flex gap-2 flex-wrap mt-2">
          {parentOptions.map((parent) => (
            <button
              key={parent.key}
              onClick={() => setParentKey(parent.key)}
              className={`px-3 py-1 text-sm rounded-md ${
                parentKey === parent.key
                  ? 'bg-black text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              {parent.name}
            </button>
          ))}

          <button
            onClick={() => {
              const newParentName = prompt('Enter new parent category name:');
              if (newParentName) {
                const key = newParentName.trim().toLowerCase();
                const newParent = { name: newParentName, key };
                gun.get('categories').get(key).put(newParent);
                setParentKey(key);
                toast.success('Parent category created');
              }
            }}
            className="bg-gray-100 text-black px-3 py-1 rounded-md text-sm hover:bg-gray-200"
          >
            + New Parent
          </button>
        </div>

        <div className="mt-16 flex justify-between items-center">
          {isEditMode && (
            <button
              className=" bg-red text-white px-6 py-2 rounded hover:bg-gray-800"
              onClick={handleDeleteCategory}
            >
              Delete
            </button>
          )}
          <button
            onClick={handleSubmit}
            className="ml-auto bg-black text-white px-6 py-2 rounded hover:bg-gray-800"
          >
            {isEditMode ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategoryModal;
