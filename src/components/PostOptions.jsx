// src/components/PostOptions.jsx
import React from 'react';
import { Menu } from '@headlessui/react';

export default function PostOptions({ onEdit, onDelete }) {
  return (
    <Menu as="div" className="ml-auto relative inline-block text-left">
      <Menu.Button className="text-gray-500 hover:text-black">
        <i className="fi fi-rr-menu-dots text-xl" />
      </Menu.Button>
      <Menu.Items className="absolute right-0 mt-2 w-28 bg-white border rounded shadow-lg divide-y">
        <div className="px-1 py-1">
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={onEdit}
                className={`${
                  active ? 'bg-gray-100' : ''
                } w-full px-3 py-2 text-left text-sm`}
              >
                ✏️ Edit
              </button>
            )}
          </Menu.Item>
          <Menu.Item>
            {({ active }) => (
              <button
                onClick={onDelete}
                className={`${
                  active ? 'bg-red-100 text-red-600' : 'text-red-500'
                } w-full px-3 py-2 text-left text-sm`}
              >
                ❌ Delete
              </button>
            )}
          </Menu.Item>
        </div>
      </Menu.Items>
    </Menu>
  );
}
