import Embed from '@editorjs/embed';
import List from '@editorjs/list';
import ImageTool from '@editorjs/image';
import Header from '@editorjs/header';
import Quote from '@editorjs/quote';
import Marker from '@editorjs/marker';
import InlineCode from '@editorjs/code';

import { uploadImageToPinata } from '../common/pinata';

const uploadImageByURL = (url) => {
  return Promise.resolve({
    success: 1,
    file: { url },
  });
};

const uploadImageByFile = async (file) => {
  try {
    const url = await uploadImageToPinata(file);
    if (!url) {
      return {
        success: 0,
        message: 'Image upload failed',
      };
    }

    return {
      success: 1,
      file: { url }, // ✅ return direct usable URL to Editor.js
    };
  } catch (err) {
    console.error('[Editor.js] Upload exception:', err.message);
    return {
      success: 0,
      message: 'Unexpected error during upload',
    };
  }
};

export const tools = {
  embed: Embed,
  image: {
    class: ImageTool,
    config: {
      uploader: {
        uploadByFile: uploadImageByFile,
        uploadByUrl: uploadImageByURL,
      },
    },
  },
  header: {
    class: Header,
    config: {
      placeholder: 'Type Heading...',
      levels: [2, 3],
      defaultLevel: 2,
    },
    inlineToolbar: true,
  },
  list: {
    class: List,
    inlineToolbar: true,
  },
  quote: {
    class: Quote,
    inlineToolbar: true,
  },
  marker: Marker,
  inlinecode: InlineCode,
};
