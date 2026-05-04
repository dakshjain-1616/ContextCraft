import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { markdown } from '@codemirror/lang-markdown';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { json } from '@codemirror/lang-json';

const EXTENSIONS = {
  markdown: markdown(),
  javascript: javascript(),
  python: python(),
  json: json(),
  text: []
};

function BlockEditor({ content, onChange, type, placeholder = '' }) {
  // Determine language based on block type
  const getLanguage = () => {
    switch (type) {
      case 'code':
        return 'javascript';
      case 'system':
      case 'instruction':
        return 'markdown';
      default:
        return 'text';
    }
  };

  return (
    <div className="relative">
      <CodeMirror
        value={content}
        height="auto"
        minHeight="80px"
        maxHeight="400px"
        theme={vscodeDark}
        extensions={[EXTENSIONS[getLanguage()]]}
        onChange={(value) => onChange(value)}
        placeholder={placeholder}
        className="rounded-md overflow-hidden text-sm"
        basicSetup={{
          lineNumbers: false,
          highlightActiveLineGutter: false,
          highlightActiveLine: false,
          foldGutter: false,
          dropCursor: false,
          allowMultipleSelections: false,
          indentOnInput: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: false,
          highlightSelectionMatches: false,
          closeBracketsKeymap: true,
          defaultKeymap: true,
          searchKeymap: false,
          historyKeymap: true,
          foldKeymap: false,
          completionKeymap: false,
          lintKeymap: false
        }}
      />
      
      {/* Character count */}
      <div className="absolute bottom-1 right-2 text-xs text-gray-400 pointer-events-none">
        {content.length} chars
      </div>
    </div>
  );
}

export default BlockEditor;
