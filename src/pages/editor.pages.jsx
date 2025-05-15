import { useContext, useState, createContext } from 'react';
import { UserContext } from '../App';
import { Navigate } from 'react-router-dom';
import BlogEditor from '../components/blog-editor.component';
import PublishForm from '../components/publish-form.component';

export const EditorContext = createContext({});

const Editor = () => {
  const {
    userAuth: { username },
  } = useContext(UserContext);

  const blogStructure = {
    title: '',
    banner: '',
    content: [],
    tags: [],
    des: '',
    author: { username: username || '' },
  };

  const [blog, setBlog] = useState(blogStructure);
  const [editorState, setEditorState] = useState('editor');
  const [textEditor, setTextEditor] = useState({ isReady: false });

  const [contentCache, setContentCache] = useState(null);
  if (username === undefined) return <Navigate to="/signin" />;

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
        setContentCache, // <---
      }}
    >
      {editorState === 'editor' ? <BlogEditor /> : <PublishForm />}
    </EditorContext.Provider>
  );
};

export default Editor;
