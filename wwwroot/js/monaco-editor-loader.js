// Monaco Editor Loader for Blazor
// Loads Monaco Editor dynamically

window.monacoEditor = {
    editor: null,
    initialized: false,

    init: async function (containerId, initialValue) {
        if (this.initialized) {
            return;
        }

        // Load Monaco Editor
        const loader = require.config({
            paths: {
                'vs': 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs'
            }
        });

        loader(['vs/editor/editor.main'], () => {
            require(['vs/editor/editor.main'], () => {
                // Define TradingScript XML schema for autocomplete
                monaco.languages.xml.xmlDefaults.setModeConfiguration({
                    completionItems: true,
                    hovers: true,
                    diagnostics: true
                });

                // Register custom XML language support
                monaco.languages.register({ id: 'tradingscript' });

                // Create editor
                this.editor = monaco.editor.create(document.getElementById(containerId), {
                    value: initialValue || '',
                    language: 'xml',
                    theme: 'vs-dark',
                    automaticLayout: true,
                    minimap: { enabled: true },
                    scrollBeyondLastLine: false,
                    fontSize: 14,
                    lineNumbers: 'on',
                    roundedSelection: false,
                    scrollbar: {
                        vertical: 'auto',
                        horizontal: 'auto'
                    },
                    wordWrap: 'on',
                    formatOnPaste: true,
                    formatOnType: true
                });

                // Add TradingScript tag autocomplete
                this.setupAutocomplete();

                this.initialized = true;
            });
        });
    },

    setupAutocomplete: function () {
        // Register completion provider for TradingScript tags
        monaco.languages.registerCompletionItemProvider('xml', {
            provideCompletionItems: function (model, position) {
                const textUntilPosition = model.getValueInRange({
                    startLineNumber: 1,
                    startColumn: 1,
                    endLineNumber: position.lineNumber,
                    endColumn: position.column
                });

                const suggestions = [];

                // Tag suggestions
                const tags = [
                    { name: 'TradingScript', description: 'Root tag for trading strategy' },
                    { name: 'Authentication', description: 'Connect to broker API' },
                    { name: 'Market', description: 'Define trading universe' },
                    { name: 'Data', description: 'Configure market data sources' },
                    { name: 'Indicators', description: 'Calculate technical indicators' },
                    { name: 'OptionChain', description: 'Option chain configuration' },
                    { name: 'Conditions', description: 'Define trading conditions' },
                    { name: 'Signals', description: 'Generate trading signals' },
                    { name: 'Risk', description: 'Risk management settings' },
                    { name: 'Execution', description: 'Order execution configuration' }
                ];

                // Check if we're inside a tag
                const isInTag = textUntilPosition.match(/<[^>]*$/);
                const isInAttribute = textUntilPosition.match(/<[^>]*\s+\w+="[^"]*$/);

                if (isInTag && !isInAttribute) {
                    // Suggest tags
                    tags.forEach(tag => {
                        suggestions.push({
                            label: tag.name,
                            kind: monaco.languages.CompletionItemKind.Class,
                            documentation: tag.description,
                            insertText: this.getTagSnippet(tag.name),
                            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
                        });
                    });
                }

                // Attribute suggestions
                if (isInAttribute) {
                    const currentTag = this.getCurrentTag(textUntilPosition);
                    if (currentTag) {
                        const attributes = this.getTagAttributes(currentTag);
                        attributes.forEach(attr => {
                            suggestions.push({
                                label: attr.name,
                                kind: monaco.languages.CompletionItemKind.Property,
                                documentation: attr.description,
                                insertText: `${attr.name}="${attr.default || ''}"`
                            });
                        });
                    }
                }

                return { suggestions: suggestions };
            }.bind(this),

            getTagSnippet: function (tagName) {
                const snippets = {
                    'TradingScript': '<TradingScript version="1.0">\n\t$0\n</TradingScript>',
                    'Authentication': '<Authentication\n\tbroker="Zerodha"\n\tapiKey="$1"\n\taccessToken="$2"\n\tenvironment="PAPER"\n/>',
                    'Market': '<Market\n\texchange="NSE"\n\tsymbol="NIFTY"\n\texpiry="CURRENT"\n\ttimeframe="5m"\n/>',
                    'Data': '<Data>\n\t<OHLC source="KITE" />\n\t<LTP source="KITE" />\n</Data>',
                    'Indicators': '<Indicators>\n\t<MAvg id="ma20" period="20" type="SMA" />\n</Indicators>',
                    'Conditions': '<Conditions>\n\t<Condition id="condition1">\n\t\t$0\n\t</Condition>\n</Conditions>',
                    'Signals': '<Signals>\n\t<EntrySignal\n\t\tid="signal1"\n\t\twhen="condition1"\n\t\tinstrument="CE"\n\t\tstrike="ATM"\n\t/>\n</Signals>',
                    'Risk': '<Risk\n\tcapital="100000"\n\tmaxRiskPerTrade="2%"\n\tmaxTradesPerDay="5"\n>\n\t<StopLoss type="POINTS" value="50" />\n\t<Target type="POINTS" value="100" />\n</Risk>',
                    'Execution': '<Execution\n\tmode="PAPER"\n\torderType="MARKET"\n\tproduct="MIS"\n/>'
                };
                return snippets[tagName] || `<${tagName}>\n\t$0\n</${tagName}>`;
            },

            getCurrentTag: function (text) {
                const match = text.match(/<(\w+)[^>]*$/);
                return match ? match[1] : null;
            },

            getTagAttributes: function (tagName) {
                const attributes = {
                    'Authentication': [
                        { name: 'broker', description: 'Broker name: Zerodha, Upstox, etc.', default: 'Zerodha' },
                        { name: 'apiKey', description: 'Broker API key', default: '' },
                        { name: 'accessToken', description: 'Access token from broker', default: '' },
                        { name: 'environment', description: 'LIVE or PAPER', default: 'PAPER' }
                    ],
                    'Market': [
                        { name: 'exchange', description: 'NSE or BSE', default: 'NSE' },
                        { name: 'symbol', description: 'NIFTY, BANKNIFTY, etc.', default: 'NIFTY' },
                        { name: 'expiry', description: 'CURRENT, NEXT, or date', default: 'CURRENT' },
                        { name: 'timeframe', description: '1m, 5m, 15m, DAY', default: '5m' }
                    ],
                    'Execution': [
                        { name: 'mode', description: 'ANALYSIS, PAPER, or LIVE', default: 'PAPER' },
                        { name: 'orderType', description: 'MARKET, LIMIT, SL, SL-M', default: 'MARKET' },
                        { name: 'product', description: 'MIS, NRML, CNC', default: 'MIS' },
                        { name: 'validity', description: 'DAY or IOC', default: 'DAY' }
                    ]
                };
                return attributes[tagName] || [];
            }
        });
    },

    getValue: function () {
        return this.editor ? this.editor.getValue() : '';
    },

    setValue: function (value) {
        if (this.editor) {
            this.editor.setValue(value);
        }
    },

    format: function () {
        if (this.editor) {
            this.editor.getAction('editor.action.formatDocument').run();
        }
    },

    dispose: function () {
        if (this.editor) {
            this.editor.dispose();
            this.editor = null;
            this.initialized = false;
        }
    }
};

