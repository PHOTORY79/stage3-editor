import React, { useState, useEffect, useRef } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import { AlertCircle, Copy, Check, RefreshCw, Sparkles, AlertTriangle } from 'lucide-react';
import { ValidationError } from '../../utils/jsonValidator';
import { generateErrorPrompt, autoFixJson } from '../../utils/jsonParser';

interface JsonEditorProps {
    jsonInput: string;
    errors: ValidationError[];
    onJsonUpdate: (json: string) => void;
    onValidate: (json: string) => void;
}

export function JsonEditor({ jsonInput, errors, onJsonUpdate, onValidate }: JsonEditorProps) {
    const [editedJson, setEditedJson] = useState(jsonInput);
    const [copied, setCopied] = useState(false);
    const [toast, setToast] = useState<{ msg: string, type: 'success' | 'error' } | null>(null);
    const editorRef = useRef<any>(null);
    const monacoRef = useRef<any>(null);

    // Identify Syntax Errors (Critical)
    const syntaxError = errors.find(e => e.type === 'syntax');
    const errorCount = errors.length;

    // Helper: Extract Error Position and Context
    const getErrorContext = () => {
        if (!syntaxError) return null;
        // Try to find "at position X" or "line Y"
        const posMatch = syntaxError.message.match(/position (\d+)/);
        const lineMatch = syntaxError.message.match(/line (\d+)/);

        let contextLines: string[] = [];
        let startLine = 0;

        if (lineMatch) {
            const line = parseInt(lineMatch[1], 10);
            const allLines = editedJson.split('\n');
            startLine = Math.max(0, line - 2);
            contextLines = allLines.slice(startLine, Math.min(allLines.length, line + 1));
        } else if (posMatch) {
            const pos = parseInt(posMatch[1], 10);
            const allLines = editedJson.split('\n');

            // Simple position finding
            let charCount = 0;
            let lineIdx = 0;
            for (let i = 0; i < allLines.length; i++) {
                const len = allLines[i].length + 1; // +1 for newline check
                if (charCount + len >= pos) {
                    lineIdx = i;
                    break;
                }
                charCount += len;
            }
            startLine = Math.max(0, lineIdx - 2);
            contextLines = allLines.slice(startLine, Math.min(allLines.length, lineIdx + 1));
        }

        return {
            lines: contextLines,
            startLine: startLine + 1
        };
    };

    const errorContext = getErrorContext();

    useEffect(() => {
        setEditedJson(jsonInput);
    }, [jsonInput]);

    // Update Monaco Markers
    useEffect(() => {
        if (monacoRef.current && editorRef.current) {
            const model = editorRef.current.getModel();
            if (model) {
                const markers = errors.map(err => {
                    return {
                        startLineNumber: 1, // Improvement: Use real line number if available
                        startColumn: 1,
                        endLineNumber: 1,
                        endColumn: 1,
                        message: `[${err.category}] ${err.message}`,
                        severity: monacoRef.current.MarkerSeverity.Error
                    };
                });
                monacoRef.current.editor.setModelMarkers(model, 'owner', markers);
            }
        }
    }, [errors]);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    const handleEditorDidMount: OnMount = (editor, monaco) => {
        editorRef.current = editor;
        monacoRef.current = monaco;
    };

    const handleAutoFix = () => {
        const result = autoFixJson(editedJson);
        if (result.fixed) {
            setEditedJson(result.json);
            onJsonUpdate(result.json);
            // Try validating immediately
            onValidate(result.json);
            setToast({ msg: `자동 수정 성공: ${result.fixes.length}건`, type: 'success' });
        } else {
            setToast({ msg: '자동 수정할 내역이 없습니다.', type: 'error' });
        }
    };

    const handleCopyCode = async () => {
        try {
            await navigator.clipboard.writeText(editedJson);
            setToast({ msg: '전체 코드가 복사되었습니다.', type: 'success' });
        } catch {
            setToast({ msg: '복사 실패', type: 'error' });
        }
    };

    const handleCopyPrompt = async () => {
        try {
            const prompt = generateErrorPrompt(errors, editedJson);
            await navigator.clipboard.writeText(prompt);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            setToast({ msg: '오류 수정 프롬프트 복사 완료', type: 'success' });
        } catch {
            setToast({ msg: '복사 실패', type: 'error' });
        }
    };

    // If Syntax Error -> Render Narrow Layout with Red Banner
    if (syntaxError) {
        return (
            <div className="flex flex-col h-full bg-[#0D0D0D] w-full max-w-5xl mx-auto border-x border-white/5 relative shadow-2xl">
                {toast && (
                    <div className={`absolute top-4 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-lg shadow-2xl z-[100] text-white font-bold flex items-center gap-2 ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
                        {toast.type === 'success' ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                        {toast.msg}
                    </div>
                )}

                {/* Stage 1 Style Error Banner */}
                <div className="bg-[#1a0505] border-b border-red-900/50 p-6 flex flex-col gap-6">

                    {/* Main Error Box */}
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-5 flex items-start gap-4">
                        <div className="p-3 bg-red-500/20 rounded-lg flex-shrink-0">
                            <AlertTriangle className="w-8 h-8 text-red-500" />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-red-500 font-bold text-xl mb-2">
                                JSON 파싱 오류 1건
                            </h3>
                            <p className="text-red-300 font-mono text-sm leading-relaxed break-all">
                                {syntaxError.message}
                            </p>
                        </div>
                    </div>

                    {/* Context Box */}
                    {errorContext && errorContext.lines.length > 0 && (
                        <div className="bg-[#111] border border-white/10 rounded-xl p-5">
                            <h4 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
                                <AlertCircle className="w-3 h-3" /> 오류 위치 참고
                            </h4>
                            <div className="font-mono text-sm text-gray-300 space-y-1 bg-black/50 p-4 rounded-lg border border-white/5">
                                {errorContext.lines.map((line, idx) => (
                                    <div key={idx} className="flex">
                                        <span className="w-12 text-gray-600 text-right mr-4 select-none border-r border-white/5 pr-2">
                                            {errorContext.startLine + idx}
                                        </span>
                                        <span className="flex-1 opacity-90 text-white break-all">
                                            {line}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Tools Toolbar */}
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={handleAutoFix}
                                className="flex items-center gap-2 px-5 py-2.5 bg-[#5e3aee]/20 text-[#9f85ff] border border-[#5e3aee]/50 rounded-lg hover:bg-[#5e3aee]/30 transition-all font-bold text-sm"
                            >
                                <Sparkles className="w-4 h-4" />
                                자동 수정 시도
                            </button>
                            <button
                                onClick={handleCopyPrompt}
                                className="flex items-center gap-2 px-5 py-2.5 bg-gray-800 text-gray-300 border border-gray-700 rounded-lg hover:bg-gray-700 transition-all font-medium text-sm"
                            >
                                <Copy className="w-4 h-4" />
                                오류 프롬프트 복사
                            </button>
                        </div>
                    </div>
                </div>

                {/* Editor Area with Re-verify Header */}
                <div className="flex-1 flex flex-col min-h-0 bg-[#1a1b26]">
                    <div className="h-12 flex items-center justify-between px-6 bg-[#13131a] border-b border-white/5">
                        <span className="text-gray-400 text-xs font-bold">JSON 직접 수정 ({editedJson.length.toLocaleString()} characters)</span>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleCopyCode}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 text-gray-300 text-sm font-medium hover:bg-gray-700 border border-gray-700 transition-all"
                            >
                                <Copy className="w-4 h-4" />
                                코드 복사
                            </button>
                            <button
                                onClick={() => onValidate(editedJson)}
                                className="flex items-center gap-2 px-6 py-2 rounded-full bg-accent-purple text-white text-sm font-bold hover:bg-accent-purple-dark hover:scale-105 transition-all shadow-lg shadow-accent-purple/20"
                            >
                                <RefreshCw className="w-4 h-4" />
                                다시 검증
                            </button>
                        </div>
                    </div>

                    <div className="flex-1">
                        <Editor
                            height="100%"
                            defaultLanguage="json"
                            theme="vs-dark"
                            value={editedJson}
                            onChange={(value) => {
                                if (value) {
                                    setEditedJson(value);
                                    onJsonUpdate(value);
                                }
                            }}
                            onMount={handleEditorDidMount}
                            options={{
                                minimap: { enabled: true },
                                fontSize: 14,
                                lineNumbers: 'on',
                                wordWrap: 'on',
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                formatOnPaste: true,
                                formatOnType: true,
                                padding: { top: 20, bottom: 20 }
                            }}
                        />
                    </div>
                </div>
            </div>
        );
    }

    // Normal Mode (Full Width, standard header)
    return (
        <div className="flex flex-col h-full bg-[#13131a] relative w-full">
            {toast && (
                <div className={`absolute top-16 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded shadow-lg z-50 text-white font-medium ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
                    {toast.msg}
                </div>
            )}

            {/* Standard Header */}
            <div className="h-12 border-b border-gray-800 bg-[#1a1b26] flex items-center justify-between px-4">
                <div className="flex items-center gap-4">
                    <span className="text-sm font-medium text-gray-400">JSON Editor</span>
                    {errors.length > 0 && (
                        <div className="flex items-center gap-2 px-3 py-1 rounded bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-xs font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            {errors.length} Schema Issues
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={handleCopyCode} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-gray-700 text-white text-xs font-medium border border-gray-600 hover:bg-gray-600">
                        <Copy className="w-3 h-3" /> Copy JSON
                    </button>
                    <button onClick={handleAutoFix} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-accent-purple/10 text-accent-purple text-xs font-bold border border-accent-purple/30">
                        <Sparkles className="w-3 h-3" /> Auto Fix
                    </button>
                    <button onClick={() => onValidate(editedJson)} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-gray-700 text-white text-xs font-medium border border-gray-600">
                        <RefreshCw className="w-3 h-3" /> Validate
                    </button>
                    <button onClick={handleCopyPrompt} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-gray-700 text-white text-xs font-medium border border-gray-600">
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copied ? 'Copied' : 'Prompt'}
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-hidden">
                <Editor
                    height="100%"
                    defaultLanguage="json"
                    theme="vs-dark"
                    value={editedJson}
                    onChange={(value) => {
                        if (value) {
                            setEditedJson(value);
                            onJsonUpdate(value);
                        }
                    }}
                    onMount={handleEditorDidMount}
                    options={{
                        minimap: { enabled: true },
                        fontSize: 14,
                        lineNumbers: 'on',
                        wordWrap: 'on',
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        formatOnPaste: true,
                        formatOnType: true,
                        padding: { top: 16, bottom: 16 }
                    }}
                />
            </div>
        </div>
    );
}
