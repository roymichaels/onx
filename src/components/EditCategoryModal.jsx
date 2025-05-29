import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { gun } from '../common/gun';
import PricingClassEditor from './PricingClassEditor';

const EditCategoryModal = ({ category, onClose }) => {
  const [name, setName] = useState(category.name || '');
  const [imageUrl, setImageUrl] = useState(category.imageUrl || '');
  const [editingPricing, setEditingPricing] = useState(false);

  const handleSave = () => {
    if (!name.trim() || !imageUrl.trim()) {
      toast.error('Name and image URL are required');
      return;
    }

    const updated = {
      ...category,
      name: name.trim(),
      imageUrl: imageUrl.trim(),
    };

    gun
      .get('categories')
      .map()
      .once((cat, key) => {
        if (cat?.key === category.key) {
          gun.get('categories').get(key).put(updated);
          toast.success('Category updated');
          onClose();
        }
      });
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow-xl w-[95vw] max-w-md relative">
        <button
          className="absolute top-3 right-4 text-2xl font-bold"
          onClick={onClose}
        >
          ×
        </button>
        <h2 className="text-xl font-bold mb-4">Edit Category</h2>

        <label className="block mb-2 font-medium">Name</label>
        <input
          className="input-box w-full mb-4"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label className="block mb-2 font-medium">Image URL</label>
        <input
          className="input-box w-full mb-4"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
        />

        <button
          className="btn-dark w-full mb-2"
          onClick={() => setEditingPricing(true)}
        >
          Manage Pricing
        </button>

        <button className="btn-dark w-full mt-2" onClick={handleSave}>
          Save Changes
        </button>
      </div>

      {editingPricing && (
        <PricingClassEditor
          categoryKey={category.key}
          onClose={() => setEditingPricing(false)}
        />
      )}
    </div>
  );
};

export default EditCategoryModal;
