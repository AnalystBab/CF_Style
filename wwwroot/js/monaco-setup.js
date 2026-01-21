// Simplified Monaco Editor Setup for Blazor
// This uses a CDN-based approach for easier integration

window.initMonacoEditor = async function(containerId, initialValue) {
    return new Promise((resolve, reject) => {
        // Check if Monaco is already loaded
        if (window.monaco) {
            createEditor();
            return;
        }

        // Load Monaco Editor from CDN
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/loader.min.js';
        script.onload = function() {
            require.config({ paths: { 'vs': 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } });
            require(['vs/editor/editor.main'], function() {
                createEditor();
            });
        };
        script.onerror = reject;
        document.head.appendChild(script);

        function createEditor() {
            try {
                const editor = monaco.editor.create(document.getElementById(containerId), {
                    value: initialValue || '',
                    language: 'xml',
                    theme: 'vs-dark',
                    automaticLayout: true,
                    minimap: { enabled: true },
                    fontSize: 14,
                    lineNumbers: 'on',
                    wordWrap: 'on',
                    formatOnPaste: true,
                    formatOnType: true,
                    tabSize: 4
                });

                // Store editor globally for access
                window.monacoEditorInstance = editor;
                resolve(editor);
            } catch (error) {
                reject(error);
            }
        }
    });
};

window.getMonacoEditorValue = function() {
    return window.monacoEditorInstance ? window.monacoEditorInstance.getValue() : '';
};

window.setMonacoEditorValue = function(value) {
    if (window.monacoEditorInstance) {
        window.monacoEditorInstance.setValue(value);
    }
};

window.formatMonacoEditor = function() {
    if (window.monacoEditorInstance) {
        window.monacoEditorInstance.getAction('editor.action.formatDocument').run();
    }
};

window.disposeMonacoEditor = function() {
    if (window.monacoEditorInstance) {
        window.monacoEditorInstance.dispose();
        window.monacoEditorInstance = null;
    }
};

