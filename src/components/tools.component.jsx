// importing tools

import Embed from '@editorjs/embed';
import List from '@editorjs/list';
import Image from '@editorjs/image';
import Header from '@editorjs/header';
import Quote from '@editorjs/quote';
import Marker from '@editorjs/marker';
import Link from '@editorjs/link';
import InlineCode from '@editorjs/code';
import { uploadImageToPinata } from '../common/pinata';

const uploadImageByURL = (e) => {
  let link = new Promise((resolve, reject) => {
    try {
      resolve(e);
    } catch (err) {
      reject(err);
    }
  });

  return link.then((url) => {
    return {
      success: 1,
      file: { url },
    };
  });
};
const uploadImageByFile = (e) => {
  return uploadImageToPinata(e).then((url) => {
    if (url) {
      return {
        success: 1,
        file: { url },
      };
    }
  });
};

export const tools = {
  embed: Embed,
  header: {
    class: Header,
    config: {
      placeholder: 'Type Heading...',
      levels: [2, 3],
      defaultLevel: 2,
    },
    inlineToolbar: true,
  },

  link: Link,
  list: {
    class: List,
    inlineToolbar: true,
  },
  image: {
    class: Image,
    config: {
      uploader: {
        uploadByUrl: uploadImageByURL,
        uploadByFile: uploadImageByFile,
      },
    },
  },
  quote: {
    class: Quote,
    inlineToolbar: true,
  },
  marker: Marker,
  inlinecode: InlineCode,
};
