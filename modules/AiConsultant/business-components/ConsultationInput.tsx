import React, { useState } from 'react';

interface ConsultationInputProps {
  onSubmit: (inputText: string) => void;
  isLoading: boolean;
}

const ConsultationInput: React.FC<ConsultationInputProps> = ({ onSubmit, isLoading }) => {
    const [inputText, setInputText] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputText.trim() || isLoading) return;
        onSubmit(inputText);
    };

    return (
        <div className="p-6 bg-card border border-border rounded-xl shadow-lg">
            <form onSubmit={handleSubmit}>
                <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Describe your business idea or the problem you're trying to solve..."
                    className="w-full h-40 bg-background border border-border rounded-md p-4 text-sm text-foreground focus:ring-2 focus:ring-primary disabled:opacity-50"
                    disabled={isLoading}
                    required
                />
                <button
                    type="submit"
                    disabled={isLoading || !inputText.trim()}
                    className="mt-4 w-full px-6 py-3 bg-primary text-primary-foreground rounded-md font-semibold hover:bg-primary/90 disabled:bg-muted disabled:cursor-not-allowed flex items-center justify-center transition"
                >
                    {isLoading ? 'Analyzing...' : 'Get Business Analysis'}
                </button>
            </form>
        </div>
    );
};

export default ConsultationInput;
