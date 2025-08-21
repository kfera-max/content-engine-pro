
import React, { useState } from 'react';
import { FileUploadIcon, XCircleIcon } from './icons';

type AnalysisInput = string | { data: string; mimeType: string };

// Dynamically import parsers to avoid loading them all at once.
const extractTextFromFile = async (file: File): Promise<string> => {
    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    const reader = new FileReader();

    const readAsArrayBuffer = () => new Promise<ArrayBuffer>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });

    const readAsText = () => new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsText(file);
    });

    switch (extension) {
        case 'txt':
        case 'md':
        case 'csv':
            return readAsText();

        case 'docx': {
            const mammoth = await import('mammoth');
            const arrayBuffer = await readAsArrayBuffer();
            const result = await mammoth.extractRawText({ arrayBuffer });
            return result.value;
        }

        case 'xlsx':
        case 'xls': {
            const XLSX = await import('xlsx');
            const arrayBuffer = await readAsArrayBuffer();
            const workbook = XLSX.read(arrayBuffer, { type: 'array' });
            let fullText = '';
            workbook.SheetNames.forEach(sheetName => {
                const worksheet = workbook.Sheets[sheetName];
                const text = XLSX.utils.sheet_to_csv(worksheet);
                fullText += `--- ${sheetName} ---\n${text}\n\n`;
            });
            return fullText;
        }

        case 'pdf': {
            const pdfjs = await import('pdfjs-dist');
            pdfjs.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@4.4.178/build/pdf.worker.mjs`;
            const arrayBuffer = await readAsArrayBuffer();
            const pdf = await pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map(item => ('str' in item ? item.str : '')).join(' ');
                fullText += pageText + '\n\n';
            }
            return fullText;
        }

        case 'hwp':
        case 'hwpx': {
            // HWP files are complex binary format. For now, we'll inform the user
            // that HWP files should be converted to DOCX or PDF for processing
            throw new Error('HWP files are not directly supported. Please convert to DOCX or PDF format.');
        }

        default:
            throw new Error(`Unsupported file type: ${extension}`);
    }
};


interface ConsultationInputProps {
    onSubmit: (input: AnalysisInput) => void;
    isLoading: boolean;
}

const initialText = "상담 내용인 통화내용 전사, 요약, 분석 등을 통해 대화내용에서 아쉬웠던 부분을 정리하고 개선점을 확인하는 프로그램을 원합니다. 저는 피부미용 파트에서 상당한 실력을 갖춘 상담실장입니다.";
const allowedExtensions = ['.txt', '.md', '.csv', '.pdf', '.docx', '.xls', '.xlsx', '.hwp', '.hwpx'];
const acceptString = "audio/*,.txt,.md,.csv,.pdf,.docx,.xls,.xlsx,.hwp,.hwpx";

const ConsultationInput: React.FC<ConsultationInputProps> = ({ onSubmit, isLoading }) => {
    const [activeTab, setActiveTab] = useState<'text' | 'file'>('text');
    const [text, setText] = useState<string>(initialText);
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessingFile, setIsProcessingFile] = useState(false);

    const handleFileChange = (selectedFile: File | null) => {
        if (!selectedFile) return;

        const extension = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
        const isAudio = selectedFile.type.startsWith('audio/');

        if (isAudio || allowedExtensions.includes(extension)) {
            setFile(selectedFile);
            setError(null);
        } else {
            setFile(null);
            setError('지원하지 않는 파일 형식입니다.');
        }
    };
    
    const effectiveIsLoading = isLoading || isProcessingFile;

    const handleDragEvents = (e: React.DragEvent<HTMLDivElement>, dragging: boolean) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(dragging);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        handleDragEvents(e, false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileChange(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (effectiveIsLoading) return;

        if (activeTab === 'text') {
            if (text.trim()) onSubmit(text.trim());
            return;
        }
        
        if (file) {
            setIsProcessingFile(true);
            setError(null);
            try {
                if (file.type.startsWith('audio/')) {
                    const base64Data = await new Promise<string>((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve((reader.result as string).split(',')[1]);
                        reader.onerror = (error) => reject(error);
                        reader.readAsDataURL(file);
                    });
                    onSubmit({ data: base64Data, mimeType: file.type });
                } else {
                    const textContent = await extractTextFromFile(file);
                    onSubmit(textContent);
                }
            } catch (err) {
                console.error("File processing error:", err);
                setError("파일 처리 중 오류가 발생했습니다. 지원되는 파일 형식인지 확인해주세요.");
            } finally {
                setIsProcessingFile(false);
            }
        }
    };

    const isReadyToAnalyze = (activeTab === 'text' && !!text.trim()) || (activeTab === 'file' && !!file);

    return (
        <div className="max-w-4xl mx-auto bg-card p-8 rounded-xl shadow-lg border border-border">
            <h2 className="text-3xl font-bold text-foreground mb-2">비즈니스 솔루션 분석</h2>
            <p className="text-muted-foreground mb-6">상담 내용이나 비즈니스 문제점을 입력하거나 파일을 업로드하시면, AI 컨설턴트가 종합적인 솔루션을 제공해 드립니다.</p>
            
            <div className="border-b border-border mb-6">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    <button onClick={() => setActiveTab('text')} className={`${activeTab === 'text' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}>
                        직접 입력
                    </button>
                    <button onClick={() => setActiveTab('file')} className={`${activeTab === 'file' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}>
                        파일 업로드
                    </button>
                </nav>
            </div>

            <form onSubmit={handleSubmit}>
                {activeTab === 'text' ? (
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        className="w-full h-48 p-4 border border-border bg-background text-foreground rounded-lg focus:ring-2 focus:ring-primary focus:border-primary transition duration-200 resize-none"
                        placeholder="여기에 상담 내용을 입력하세요..."
                    />
                ) : (
                    <div className="space-y-4">
                        <div
                            onDragEnter={(e) => handleDragEvents(e, true)}
                            onDragLeave={(e) => handleDragEvents(e, false)}
                            onDragOver={(e) => handleDragEvents(e, true)}
                            onDrop={handleDrop}
                            className={`relative flex flex-col items-center justify-center w-full p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragging ? 'border-primary bg-primary/10' : 'border-border bg-secondary hover:bg-secondary/80'}`}
                        >
                            <input type="file" id="file-upload" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={(e) => handleFileChange(e.target.files ? e.target.files[0] : null)} accept={acceptString} />
                            <FileUploadIcon className="w-12 h-12 text-muted-foreground mb-3" />
                            <p className="text-foreground font-semibold">파일을 드래그 앤 드롭하거나 클릭하여 업로드하세요</p>
                            <p className="text-sm text-muted-foreground">지원 파일: 오디오, 텍스트, PDF, Word, Excel, CSV, HWP*</p>
                            <p className="text-xs text-muted-foreground/60 mt-1">* HWP 파일은 DOCX 또는 PDF로 변환 후 업로드해주세요</p>
                        </div>
                        {error && <p className="text-sm text-destructive">{error}</p>}
                        {file && (
                            <div className="flex items-center justify-between p-3 bg-secondary rounded-lg border border-border">
                                <span className="text-sm font-medium text-foreground truncate">{file.name}</span>
                                <button type="button" onClick={() => {setFile(null); setError(null);}} className="ml-4 text-muted-foreground hover:text-foreground">
                                    <XCircleIcon className="w-5 h-5" />
                                </button>
                            </div>
                        )}
                    </div>
                )}
                <div className="mt-6 text-right">
                    <button
                        type="submit"
                        disabled={!isReadyToAnalyze || effectiveIsLoading}
                        className="px-8 py-3 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center min-w-[120px]"
                    >
                        {effectiveIsLoading ? (
                            <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div>
                        ) : '분석 시작'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ConsultationInput;