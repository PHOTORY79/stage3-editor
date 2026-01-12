import React, { useState, useCallback, useRef } from 'react';
import { Upload, FileJson, X, Plus, FileText } from 'lucide-react';
import { Stage3Root } from '../../types/stage3.types';
import { ParsedFile } from '../../utils/jsonMerger';

interface JsonInputProps {
    onJsonLoad: (input: string | ParsedFile[]) => void;
}

export function JsonInput({ onJsonLoad }: JsonInputProps) {
    const [isDragActive, setIsDragActive] = useState(false);
    const [showPasteModal, setShowPasteModal] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Multi-file state
    const [uploadedFiles, setUploadedFiles] = useState<ParsedFile[]>([]);

    // Tab state for Paste Modal
    const [pasteTabs, setPasteTabs] = useState<{ id: number; content: string }[]>([
        { id: 1, content: '' }
    ]);
    const [activeTabId, setActiveTabId] = useState(1);

    // Helper to process content
    const processFileContent = (name: string, content: string): ParsedFile => {
        try {
            let jsonContent = content;
            try {
                JSON.parse(content);
            } catch {
                const firstBrace = content.indexOf('{');
                const lastBrace = content.lastIndexOf('}');
                if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
                    jsonContent = content.substring(firstBrace, lastBrace + 1);
                }
            }

            const parsed = JSON.parse(jsonContent) as Stage3Root;
            return {
                id: Math.random().toString(36).substr(2, 9),
                name,
                content: jsonContent,
                parsed,
                isValid: true
            };
        } catch (e) {
            // Return Invalid File Object instead of null
            return {
                id: Math.random().toString(36).substr(2, 9),
                name,
                content: content,
                parsed: {} as Stage3Root,
                isValid: false
            };
        }
    };

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragActive(true);
        } else if (e.type === 'dragleave') {
            setIsDragActive(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragActive(false);
        const files = Array.from(e.dataTransfer.files);
        handleFiles(files);
    }, []);

    const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            handleFiles(files);
        }
    }, []);

    const handleFiles = (files: File[]) => {
        const jsonFiles = files.filter(file => file.type === 'application/json' || file.name.endsWith('.json'));
        if (jsonFiles.length === 0) return;

        const newParsedFiles: ParsedFile[] = [];
        let processedCount = 0;

        jsonFiles.forEach(file => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const content = event.target?.result as string;
                const parsed = processFileContent(file.name, content);
                newParsedFiles.push(parsed);
                processedCount++;

                if (processedCount === jsonFiles.length) {
                    const invalidFiles = newParsedFiles.filter(f => !f.isValid);

                    // Case 1: Multiple files - Strict All-Valid Check
                    if (jsonFiles.length > 1) {
                        if (invalidFiles.length > 0) {
                            alert(`[오류] 다음 파일들이 JSON 형식에 맞지 않습니다:\n\n${invalidFiles.map(f => `- ${f.name}`).join('\n')}\n\n병합 시에는 모든 파일이 정상이어야 합니다.`);
                            return;
                        }
                        // All valid -> Merge
                        setUploadedFiles(prev => [...prev, ...newParsedFiles]);
                    }
                    // Case 2: Single file - Allow Invalid (Interactive Fix Mode)
                    else {
                        // Whether valid or invalid, we pass it to App.tsx
                        // App.tsx handles parsing error and shows Editor with Red Banner
                        onJsonLoad([newParsedFiles[0]]);
                    }
                }
            };
            reader.readAsText(file);
        });
    };

    // Tab Management
    const addTab = () => {
        const newId = Math.max(...pasteTabs.map(t => t.id), 0) + 1;
        setPasteTabs([...pasteTabs, { id: newId, content: '' }]);
        setActiveTabId(newId);
    };

    const removeTab = (id: number, e: React.MouseEvent) => {
        e.stopPropagation();
        if (pasteTabs.length === 1) return;
        const newTabs = pasteTabs.filter(t => t.id !== id);
        setPasteTabs(newTabs);
        if (activeTabId === id) setActiveTabId(newTabs[0].id);
    };

    const updateTabContent = (id: number, content: string) => {
        setPasteTabs(pasteTabs.map(t => t.id === id ? { ...t, content } : t));
    };

    const handlePasteSubmit = () => {
        const validInputs = pasteTabs
            .map((tab, idx) => ({ name: `Paste ${idx + 1}`, content: tab.content }))
            .filter(i => i.content.trim() !== '');

        if (validInputs.length === 0) return;

        const newParsedFiles: ParsedFile[] = [];
        validInputs.forEach(input => {
            const parsed = processFileContent(input.name, input.content);
            newParsedFiles.push(parsed);
        });

        const invalidFiles = newParsedFiles.filter(f => !f.isValid);

        // Strict Validation for Pastes
        if (validInputs.length > 1) {
            if (invalidFiles.length > 0) {
                alert(`[오류] 다음 탭의 내용이 JSON 형식에 맞지 않습니다:\n\n${invalidFiles.map(f => `- ${f.name}`).join('\n')}\n\n내용을 수정 후 다시 시도해 주세요.`);
                return; // Abort
            }
            onJsonLoad([...uploadedFiles, ...newParsedFiles]);
            setShowPasteModal(false);
        } else {
            // Single Tab - Allow Invalid
            onJsonLoad([...uploadedFiles, ...newParsedFiles]);
            setShowPasteModal(false);
        }
    };

    const handleMerge = () => {
        onJsonLoad(uploadedFiles);
    };

    const removeFile = (id: string) => {
        setUploadedFiles(prev => prev.filter(f => f.id !== id));
    };

    return (
        <div className="h-full flex flex-col items-center justify-center p-4">
            {/* Upload Zone */}
            <div
                className={`w-full max-w-2xl p-12 rounded-xl border-2 border-dashed transition-all ${isDragActive
                    ? 'border-accent-purple bg-accent-purple/10'
                    : 'border-white/10 hover:border-accent-purple/50 bg-[#1a1b26]'
                    }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <div className="flex flex-col items-center text-center space-y-4">
                    <div className="p-4 rounded-full bg-gray-800 border border-white/10">
                        <Upload className="w-8 h-8 text-accent-purple" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-white mb-2">JSON 파일 업로드</h3>
                        <p className="text-gray-400">
                            드래그 앤 드롭 또는 클릭하여 파일 선택<br />
                            <span className="text-sm text-gray-500">
                                (여러 파일을 동시에 올려서 병합할 수 있습니다)
                            </span>
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="px-6 py-2.5 bg-accent-purple text-white rounded-lg hover:bg-accent-purple/90 transition-colors font-medium"
                        >
                            파일 선택
                        </button>
                        <button
                            onClick={() => setShowPasteModal(true)}
                            className="px-6 py-2.5 bg-gray-800 text-white border border-white/10 rounded-lg hover:bg-white/5 transition-colors font-medium"
                        >
                            직접 입력
                        </button>
                    </div>
                </div>
                <input ref={fileInputRef} type="file" accept=".json" multiple className="hidden" onChange={handleFileInput} />
            </div>

            {/* File List */}
            {uploadedFiles.length > 0 && (
                <div className="w-full max-w-2xl mt-8">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-white">업로드된 파일 ({uploadedFiles.length})</h4>
                        <button
                            onClick={handleMerge}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium flex items-center gap-2"
                        >
                            <FileJson className="w-4 h-4" />
                            병합 및 보기
                        </button>
                    </div>
                    <div className="grid gap-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        {uploadedFiles.map(file => (
                            <div key={file.id} className="flex items-center justify-between p-4 bg-[#1a1b26] border border-white/10 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
                                        <FileText className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <div className="text-white font-medium">{file.name}</div>
                                        <div className="text-xs text-gray-400">ID: {file.id}</div>
                                    </div>
                                </div>
                                <button onClick={() => removeFile(file.id)} className="p-2 hover:bg-red-500/20 text-gray-400 hover:text-red-400 rounded">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Paste Modal with Tabs */}
            {showPasteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="w-full max-w-4xl bg-[#1a1b26] border border-white/10 rounded-xl shadow-2xl flex flex-col h-[85vh]">
                        <div className="flex items-center justify-between p-4 border-b border-white/10">
                            <h3 className="text-lg font-bold text-white">JSON 직접 입력 (탭 추가 가능)</h3>
                            <button onClick={() => setShowPasteModal(false)} className="p-2 text-gray-400 hover:text-white">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Tabs Header */}
                        <div className="flex items-center px-4 pt-4 gap-2 overflow-x-auto border-b border-white/10 bg-[#13131a]">
                            {pasteTabs.map((tab, idx) => (
                                <div
                                    key={tab.id}
                                    onClick={() => setActiveTabId(tab.id)}
                                    className={`
                                    group relative flex items-center gap-2 px-4 py-3 rounded-t-lg cursor-pointer border-t border-x border-transparent min-w-[120px] justify-between
                                    ${activeTabId === tab.id
                                            ? 'bg-[#1a1b26] border-white/10 text-accent-purple font-bold border-b-[#1a1b26]'
                                            : 'bg-white/5 text-gray-400 hover:bg-white/10 border-b-white/10'}
                                `}
                                    style={{ marginBottom: '-1px' }}
                                >
                                    <span className="text-sm">JSON {idx + 1}</span>
                                    {pasteTabs.length > 1 && (
                                        <button onClick={(e) => removeTab(tab.id, e)} className="opacity-0 group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-400 rounded-full p-0.5 transition-all">
                                            <X className="w-3 h-3" />
                                        </button>
                                    )}
                                </div>
                            ))}
                            <button onClick={addTab} className="p-2 text-gray-400 hover:text-green-400 hover:bg-white/5 rounded-lg transition-colors">
                                <Plus className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Editor Area */}
                        <div className="flex-1 p-0 relative">
                            <textarea
                                value={pasteTabs.find(t => t.id === activeTabId)?.content || ''}
                                onChange={(e) => updateTabContent(activeTabId, e.target.value)}
                                placeholder="이곳에 JSON 코드를 붙여넣으세요..."
                                className="w-full h-full bg-[#0D0D0D] text-gray-200 font-mono text-sm resize-none focus:outline-none p-6 leading-relaxed"
                                spellCheck={false}
                            />
                        </div>

                        <div className="flex justify-end gap-3 p-4 border-t border-white/10 bg-[#1a1b26]">
                            <button onClick={() => setShowPasteModal(false)} className="px-5 py-2.5 text-gray-400 hover:text-white rounded-lg">
                                취소
                            </button>
                            <button onClick={handlePasteSubmit} className="px-6 py-2.5 bg-accent-purple text-white font-bold rounded-lg hover:bg-accent-purple-dark transition-colors">
                                입력 완료 ({pasteTabs.filter(t => t.content.trim()).length})
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
