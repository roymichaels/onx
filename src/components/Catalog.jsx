// ✅ Catalog.jsx (Netflix style with persistent category rows and WhatsApp-style filters)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { gun } from '../common/gun';
import { fetchAllCategories } from '../common/catalog';
import UnfoldingCategoryList from './UnfoldingCategoryList';
import { toast } from 'react-hot-toast';

const Catalog = ({ isAdmin }) => {
  const [categoryKeys, setCategoryKeys] = useState(() => {
    const saved = localStorage.getItem('catalogCategories');
    return saved ? JSON.parse(saved) : [];
  });

  const [allCategories, setAllCategories] = useState([]);

  useEffect(() => {
    fetchAllCategories().then(setAllCategories);
  }, []);

  const handleAddCategory = (key) => {
    if (!key || categoryKeys.includes(key)) {
      toast.error('Category already added');
      return;
    }
    const updated = [...categoryKeys, key];
    setCategoryKeys(updated);
    localStorage.setItem('catalogCategories', JSON.stringify(updated));
    toast.success('Category added to homepage');
  };

  const handleRemoveCategory = (key) => {
    const updated = categoryKeys.filter((k) => k !== key);
    setCategoryKeys(updated);
    localStorage.setItem('catalogCategories', JSON.stringify(updated));
  };

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="mb-2">
          <UnfoldingCategoryList
            categories={allCategories}
            onSelect={handleAddCategory}
            selectedKeys={categoryKeys}
          />
        </div>
      )}

      {categoryKeys.map((catKey) => {
        const category = allCategories.find((c) => c.key === catKey);
        if (!category) return null;

        return (
          <CategoryRow
            key={catKey}
            category={category}
            isAdmin={isAdmin}
            onRemove={handleRemoveCategory}
          />
        );
      })}
    </div>
  );
};

const CategoryRow = ({ category, isAdmin, onRemove }) => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const collected = [];
    gun
      .get('feedposts')
      .map()
      .once((data) => {
        if (!data?.post_id) return;
        gun.get(`post/${data.post_id}`).once((post) => {
          if (
            post &&
            !post.deleted &&
            post.category === category.key &&
            !collected.find((p) => p.post_id === post.post_id)
          ) {
            collected.push(post);
            setPosts([...collected]);
          }
        });
      });
  }, [category.key]);

  return (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-2 px-2">
        <h3 className="text-lg font-semibold">{category.name}</h3>
        {isAdmin && (
          <button
            className="text-sm text-red-500 underline"
            onClick={() => onRemove(category.key)}
          >
            Remove
          </button>
        )}
      </div>
      <div className="flex gap-4 overflow-x-auto px-2">
        {posts.map((post) => (
          <Link
            key={post.post_id}
            to={`/post/${post.post_id}`}
            className="min-w-[140px] max-w-[140px] border rounded-lg shadow-sm overflow-hidden"
          >
            <img
              src={
                Array.isArray(post.banner)
                  ? post.banner[0]?.url || ''
                  : post.banner?.url || post.banner || ''
              }
              alt={post.title}
              className="w-full h-24 object-cover"
            />
            <div className="p-2 text-sm line-clamp-2">{post.title}</div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Catalog;
