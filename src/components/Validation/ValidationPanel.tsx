import React, { useState } from 'react';
import { AlertCircle, CheckCircle, AlertTriangle, Download } from 'lucide-react';
import { ValidationResult } from '../../utils/jsonValidator';

interface ValidationPanelProps {
    result: ValidationResult;
    currentJson: string; // Passed for download
}

export function ValidationPanel({ result, currentJson }: ValidationPanelProps) {
    const { errors, isValid } = result;

    const handleDownload = () => {
        const blob = new Blob([currentJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Stage3_Export_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="h-full flex flex-col bg-[#13131a] border-l border-gray-800 w-[400px]">
            {/* Header */}
            <div className="p-6 border-b border-gray-800">
                <h2 className="text-xl font-bold text-white mb-4">검증 대시보드</h2>

                {/* Status Card */}
                <div className={`p-4 rounded-xl border transition-all ${isValid ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                    <div className="flex items-start gap-4">
                        {isValid ? (
                            <CheckCircle className="w-8 h-8 text-green-500" />
                        ) : (
                            <AlertTriangle className="w-8 h-8 text-red-500" />
                        )}
                        <div>
                            <h3 className={`font-bold text-lg ${isValid ? 'text-green-500' : 'text-red-500'}`}>
                                {isValid ? '검증 통과 (Valid)' : '검증 실패 (Issues Found)'}
                            </h3>
                            <p className="text-gray-400 mt-1 text-sm">
                                {isValid ? '데이터가 스키마와 일치합니다.' : `총 ${errors.length}개의 문제가 발견되었습니다.`}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Download Button (Active if Valid, or Force Download) */}
                <button
                    onClick={handleDownload}
                    className="mt-4 w-full py-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all bg-gray-800 hover:bg-gray-700 text-white border border-gray-700"
                >
                    <Download className="w-4 h-4" />
                    JSON 파일 다운로드
                </button>
            </div>

            {/* Error List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
                {errors.map((error, idx) => (
                    <div key={idx} className="p-4 rounded-lg bg-[#1a1b26] border border-gray-700 hover:border-gray-500 transition-colors group">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-red-500/20 text-red-400 border border-red-500/20">
                                        {error.category}
                                    </span>
                                    <span className="text-xs text-gray-500 font-mono">
                                        {error.path}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-300 font-medium leading-relaxed">
                                    {error.message}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
                {errors.length === 0 && isValid && (
                    <div className="h-full flex flex-col items-center justify-center text-gray-600 space-y-2 opacity-50">
                        <CheckCircle className="w-12 h-12" />
                        <p>오류가 없습니다.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
