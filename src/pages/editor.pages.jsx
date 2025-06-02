// ✅ Editor.jsx — Fixed userAuth null check and added fallback for safer initial state
import { useContext, useState, createContext } from 'react';
import { UserContext } from '../App';
import { Navigate } from 'react-router-dom';

export const EditorContext = createContext({});

const Editor = () => {
  const { userAuth } = useContext(UserContext) || {};
  const username = userAuth?.username || null;

  const postStructure = {
    post_id: '',
    title: '',
    banner: '',
    content: { blocks: [] },
    tags: [],
    des: '',
    author: { username: username || '' },
  };

  const [post, setpost] = useState(postStructure);
  const [editorState, setEditorState] = useState('editor');
  const [textEditor, setTextEditor] = useState({ isReady: false });
  const [contentCache, setContentCache] = useState(null);

  if (!username) return <Navigate to="/signin" />;

  return (
    <EditorContext.Provider
      value={{
        post,
        setpost,
        editorState,
        setEditorState,
        textEditor,
        setTextEditor,
        contentCache,
        setContentCache,
      }}
    >
      <PostEditModal />
    </EditorContext.Provider>
  );
};

export default Editor;
