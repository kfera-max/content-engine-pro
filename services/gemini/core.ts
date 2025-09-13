import { GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse, type GenerateImagesParameters, type GenerateImagesResponse } from "@google/genai";
import { LogLevel } from '../../types';
import { logService } from '../logService';

// --- Throttling Mechanism to prevent Rate Limit Errors ---
// The application can send a burst of requests on load, which can exceed the
// free tier API rate limits. This queue ensures that API calls are spaced out
// to prevent 429 "Resource Exhausted" errors. Tool-enabled calls often have
// stricter limits (e.g., 15 RPM), so a conservative delay is used.
const API_CALL_DELAY_MS = 4100; // Corresponds to ~15 Requests Per Minute, a safe limit for tool usage.

const requestQueue: (() => void)[] = [];
let isProcessing = false;

function processQueue() {
    if (requestQueue.length === 0) {
        isProcessing = false;
        return;
    }
    
    isProcessing = true;
    const nextRequest = requestQueue.shift();
    if (nextRequest) {
        nextRequest(); // Resolve the promise for the waiting caller, allowing it to proceed.
    }
    
    // Set a timeout to process the next item in the queue.
    setTimeout(processQueue, API_CALL_DELAY_MS);
}

async function throttle() {
    return new Promise<void>((resolve) => {
        requestQueue.push(resolve);
        if (!isProcessing) {
            processQueue();
        }
    });
}

// --- AI Service Initialization ---

let aiInstance: GoogleGenAI | null = null;
let initError: Error | null = null;

try {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Gemini API key is missing. Please ensure the VITE_GEMINI_API_KEY environment variable is set.");
  }
  aiInstance = new GoogleGenAI({ apiKey });
} catch (e) {
  initError = e instanceof Error ? e : new Error(String(e));
  console.error("Fatal Error: Could not initialize Gemini Service. AI features will be disabled.", initError);
  logService.log(LogLevel.ERROR, `Gemini Service initialization failed: ${initError.message}`);
}

function getAiInstance(): GoogleGenAI {
  if (initError) {
    throw initError;
  }
  if (!aiInstance) {
    // This should not happen if the logic above is correct, but it's a safeguard.
    throw new Error("Gemini AI Service is not available. The API key might be missing or invalid.");
  }
  return aiInstance;
}

// --- Centralized API Callers with Fallback Logic ---

// Define prioritized model lists. Add new/alternative models here for fallback.
const TEXT_GENERATION_MODELS = ['gemini-2.5-flash'];
const IMAGE_GENERATION_MODELS = ['imagen-3.0-generate-002'];

/**
 * A robust wrapper for the generateContent API call that includes throttling and model fallback.
 * It iterates through TEXT_GENERATION_MODELS on quota errors.
 */
export async function generateContentWithFallback(params: Omit<GenerateContentParameters, 'model'>): Promise<GenerateContentResponse> {
    const ai = getAiInstance();
    let lastError: Error | null = null;

    for (const modelName of TEXT_GENERATION_MODELS) {
        try {
            logService.log(LogLevel.INFO, `Attempting API call with model: ${modelName}`);
            await throttle();
            const response = await ai.models.generateContent({
                ...params,
                model: modelName,
            });
            logService.log(LogLevel.INFO, `Successfully received response from model: ${modelName}`);
            return response;
        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            let isQuotaError = false;
            try {
                // Error messages from the API are often JSON strings
                const errorJson = JSON.parse(err.message);
                if (errorJson?.error?.status === 'RESOURCE_EXHAUSTED' || errorJson?.error?.code === 429) {
                    isQuotaError = true;
                }
            } catch (e) {
                // Fallback to string checking if message is not JSON
                if (err.message.includes('429') || err.message.toUpperCase().includes('RESOURCE_EXHAUSTED')) {
                    isQuotaError = true;
                }
            }

            if (isQuotaError) {
                logService.log(LogLevel.WARN, `Model [${modelName}] failed due to quota exhaustion. Trying next model...`);
                lastError = err;
                continue; // Try the next model
            } else {
                // For non-quota errors, fail fast
                logService.log(LogLevel.ERROR, `API call with model [${modelName}] failed with a non-retriable error: ${err.message}`);
                throw err;
            }
        }
    }
    
    throw new Error(`All API models failed. Last error: ${lastError?.message || 'Unknown failure'}`);
}


/**
 * A robust wrapper for the generateImages API call that includes throttling and model fallback.
 */
export async function generateImagesWithFallback(params: Omit<GenerateImagesParameters, 'model'>): Promise<GenerateImagesResponse> {
    const ai = getAiInstance();
    let lastError: Error | null = null;

    for (const modelName of IMAGE_GENERATION_MODELS) {
        try {
            logService.log(LogLevel.INFO, `Attempting image generation with model: ${modelName}`);
            await throttle();
            const response = await ai.models.generateImages({
                ...params,
                model: modelName,
            });
            logService.log(LogLevel.INFO, `Successfully generated image with model: ${modelName}`);
            return response;
        } catch (error) {
             const err = error instanceof Error ? error : new Error(String(error));
            let isQuotaError = false;
            try {
                const errorJson = JSON.parse(err.message);
                if (errorJson?.error?.status === 'RESOURCE_EXHAUSTED' || errorJson?.error?.code === 429) {
                    isQuotaError = true;
                }
            } catch (e) {
                if (err.message.includes('429') || err.message.toUpperCase().includes('RESOURCE_EXHAUSTED')) {
                    isQuotaError = true;
                }
            }

            if (isQuotaError) {
                logService.log(LogLevel.WARN, `Image model [${modelName}] failed due to quota exhaustion. Trying next model...`);
                lastError = err;
                continue;
            } else {
                logService.log(LogLevel.ERROR, `Image generation with model [${modelName}] failed with a non-retriable error: ${err.message}`);
                throw err;
            }
        }
    }
    throw new Error(`All image generation models failed. Last error: ${lastError?.message || 'Unknown failure'}`);
}