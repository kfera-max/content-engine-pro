// This file acts as a "barrel" to re-export functions from the new modular structure.
// This allows other parts of the application to maintain their existing import paths,
// making the refactoring process much cleaner and less intrusive.

export * from './gemini/contentEngine';
export * from './gemini/aiConsultant';
export * from './gemini/youtubeAnalyzer';
export * from './gemini/apiMonitoring';
export * from './gemini/viralShorts';
export * from './gemini/viralMarketing';
export * from './gemini/image';
export * from './gemini/productManager';