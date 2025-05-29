import React, { useEffect, useState } from 'react';
import { gun } from '../common/gun';
import { toast } from 'react-hot-toast';
import { nanoid } from 'nanoid';

const PricingClassEditor = ({ categoryKey, onClose }) => {
  const [tiers, setTiers] = useState([]);

  useEffect(() => {
    const fetchTiers = () => {
      gun
        .get(`pricing/${categoryKey}`)
        .map()
        .once((tier, key) => {
          if (tier && typeof tier === 'object') {
            setTiers((prev) => {
              const exists = prev.find((t) => t.id === tier.id);
              if (exists) return prev;
              return [...prev, tier];
            });
          }
        });
    };

    fetchTiers();
  }, [categoryKey]);

  const addTier = () => {
    setTiers([...tiers, { id: nanoid(), min: '', max: '', price: '' }]);
  };

  const updateTier = (id, field, value) => {
    setTiers((prev) =>
      prev.map((tier) => (tier.id === id ? { ...tier, [field]: value } : tier))
    );
  };

  const removeTier = (id) => {
    setTiers((prev) => prev.filter((tier) => tier.id !== id));
    gun
      .get(`pricing/${categoryKey}`)
      .map()
      .once((tier, key) => {
        if (tier?.id === id) {
          gun.get(`pricing/${categoryKey}`).get(key).put(null);
        }
      });
  };

  const saveTiers = () => {
    if (tiers.some((t) => !t.min || !t.max || !t.price)) {
      toast.error('All fields are required in each tier.');
      return;
    }

    tiers.forEach((tier) => {
      gun.get(`pricing/${categoryKey}`).get(tier.id).put(tier);
    });

    toast.success('Pricing saved!');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow-xl w-[95vw] max-w-lg relative">
        <button
          className="absolute top-3 right-4 text-2xl font-bold"
          onClick={onClose}
        >
          ×
        </button>

        <h2 className="text-xl font-bold mb-4">Pricing Tiers</h2>

        {tiers.map((tier, index) => (
          <div
            key={tier.id}
            className="mb-4 border p-3 rounded flex items-center gap-3"
          >
            <input
              type="number"
              placeholder="Min"
              value={tier.min}
              onChange={(e) => updateTier(tier.id, 'min', e.target.value)}
              className="input-box w-20"
            />
            <span>–</span>
            <input
              type="number"
              placeholder="Max"
              value={tier.max}
              onChange={(e) => updateTier(tier.id, 'max', e.target.value)}
              className="input-box w-20"
            />
            <input
              type="number"
              placeholder="₪ Price"
              value={tier.price}
              onChange={(e) => updateTier(tier.id, 'price', e.target.value)}
              className="input-box w-24"
            />
            <button
              onClick={() => removeTier(tier.id)}
              className="text-red-600 font-bold"
            >
              ×
            </button>
          </div>
        ))}

        <button onClick={addTier} className="btn-dark w-full mt-2">
          + Add Tier
        </button>

        <button onClick={saveTiers} className="btn-dark w-full mt-4">
          Save Pricing
        </button>
      </div>
    </div>
  );
};

export default PricingClassEditor;
