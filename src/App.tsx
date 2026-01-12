import React, { useState, useCallback } from 'react';
import { JsonInput } from './components/JsonInput/JsonInput';
import { JsonEditor } from './components/JsonInput/JsonEditor';
import { ValidationPanel } from './components/Validation/ValidationPanel';
import { validateStage3Json, ValidationResult } from './utils/jsonValidator';
import { Stage3Root } from './types/stage3.types';
import { ParsedFile, mergeStage3Files } from './utils/jsonMerger';

function App() {
    const [currentView, setCurrentView] = useState<'upload' | 'editor'>('upload');
    const [jsonInput, setJsonInput] = useState<string>('');
    const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);

    const handleJsonLoad = useCallback((input: string | ParsedFile[]) => {
        let content = '';

        // Handle Multiple Files (Merge)
        if (Array.isArray(input)) {
            // Check for Single Invalid File (Interactive Fix Mode)
            if (input.length === 1 && !input[0].isValid) {
                content = input[0].content; // Use raw content to trigger parse error below
            } else {
                const { mergedJson, warnings } = mergeStage3Files(input);
                if (mergedJson) {
                    content = JSON.stringify(mergedJson, null, 2);
                    if (warnings.length > 0) {
                        console.warn("Merge Warnings:", warnings);
                    }
                } else {
                    return;
                }
            }
        } else {
            content = input;
        }

        setJsonInput(content);

        // Validate
        try {
            const parsed = JSON.parse(content) as Stage3Root;
            const errors = validateStage3Json(parsed);
            setValidationResult({
                isValid: errors.length === 0,
                errors,
                autoFixed: false
            });
            setCurrentView('editor');
        } catch (e) {
            setValidationResult({
                isValid: false,
                errors: [{
                    type: 'syntax',
                    severity: 'error',
                    category: 'schema',
                    path: 'Root',
                    message: e instanceof Error ? e.message : 'Unknown Syntax Error'
                }],
                autoFixed: false
            });
            setCurrentView('editor');
        }
    }, []);

    const handleJsonUpdate = (newJson: string) => {
        setJsonInput(newJson);
    };

    const handleValidate = (json: string) => {
        try {
            const parsed = JSON.parse(json) as Stage3Root;
            const errors = validateStage3Json(parsed);
            setValidationResult({
                isValid: errors.length === 0,
                errors,
                autoFixed: false
            });
        } catch (e) {
            setValidationResult({
                isValid: false,
                errors: [{
                    type: 'syntax',
                    severity: 'error',
                    category: 'schema',
                    path: 'Root',
                    message: 'JSON 문법 오류가 해결되지 않았습니다.'
                }],
                autoFixed: false
            });
        }
    };

    const handleReset = () => {
        if (confirm("정말 처음으로 돌아가시겠습니까?")) {
            setJsonInput('');
            setValidationResult(null);
            setCurrentView('upload');
        }
    };

    return (
        <div className="h-screen w-screen flex flex-col bg-[#0D0D0D] text-white">
            {/* Header */}
            <header className="h-16 border-b border-gray-800 bg-[#1a1b26] flex items-center justify-between px-8 flex-shrink-0 shadow-md z-10">
                <div className="flex items-center gap-4">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-accent-purple to-cyan-400 bg-clip-text text-transparent">
                        Stage 3 Editor (v2)
                    </h1>
                    <span className="px-3 py-1 rounded bg-gray-800 text-xs text-gray-400 border border-gray-700">Schema v1.3</span>
                </div>
                {currentView === 'editor' && (
                    <button onClick={handleReset} className="text-gray-400 hover:text-white px-4 py-2 hover:bg-white/5 rounded transition-colors text-sm">
                        처음으로
                    </button>
                )}
            </header>

            {/* Body */}
            <main className="flex-1 relative overflow-hidden">
                {currentView === 'upload' ? (
                    <JsonInput onJsonLoad={handleJsonLoad} />
                ) : (
                    <div className="absolute inset-0 flex bg-[#0D0D0D]">
                        {/* Editor Container */}
                        <div className={`flex-1 h-full relative ${validationResult?.errors.some(e => e.type === 'syntax') ? 'flex justify-center' : ''}`}>
                            <JsonEditor
                                jsonInput={jsonInput}
                                errors={validationResult?.errors || []}
                                onJsonUpdate={handleJsonUpdate}
                                onValidate={handleValidate}
                            />
                        </div>

                        {/* Validation Panel - Only show if NO syntax error */}
                        {!validationResult?.errors.some(e => e.type === 'syntax') && (
                            <div className="flex-shrink-0 h-full shadow-2xl z-20">
                                <ValidationPanel
                                    result={validationResult || { isValid: false, errors: [], autoFixed: false }}
                                    currentJson={jsonInput}
                                />
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}

export default App;
