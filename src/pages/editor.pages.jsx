// ✅ Editor.jsx — Fixed userAuth null check and added fallback for safer initial state
import { useContext, useState, createContext } from 'react';
import { UserContext } from '../App';
import { Navigate } from 'react-router-dom';
import BlogEditor from '../components/blog-editor.component';
import PublishForm from '../components/publish-form.component';

export const EditorContext = createContext({});

const Editor = () => {
  const { userAuth } = useContext(UserContext) || {};
  const username = userAuth?.username || null;

  const blogStructure = {
    blog_id: '',
    title: '',
    banner: '',
    content: { blocks: [] },
    tags: [],
    des: '',
    author: { username: username || '' },
  };

  const [blog, setBlog] = useState(blogStructure);
  const [editorState, setEditorState] = useState('editor');
  const [textEditor, setTextEditor] = useState({ isReady: false });
  const [contentCache, setContentCache] = useState(null);

  if (!username) return <Navigate to="/signin" />;

  return (
    <EditorContext.Provider
      value={{
        blog,
        setBlog,
        editorState,
        setEditorState,
        textEditor,
        setTextEditor,
        contentCache,
        setContentCache,
      }}
    >
      {editorState === 'editor' ? <BlogEditor /> : <PublishForm />}
    </EditorContext.Provider>
  );
};

export default Editor;
