# Project: Content Engine Pro

## Project Overview

Content Engine Pro is a powerful, AI-driven content creation platform designed to streamline the entire content lifecycle, from idea generation to publication. It leverages the Gemini API for advanced content generation and integrates seamlessly with Notion for content management and WordPress for publishing. The platform is built as a modern, single-page web application using React, TypeScript, and Tailwind CSS, with a Node.js (Express) backend server that acts as a proxy to handle API communications securely.

### Key Technologies

*   **Frontend:** React, TypeScript, Tailwind CSS, Vite
*   **Backend:** Node.js, Express.js
*   **API Integration:** Gemini, Notion, WordPress
*   **Dependencies:** `@google/genai`, `express`, `react`, `tailwindcss`, `vite`

### Architecture

The application is composed of a React-based frontend and a Node.js backend.

*   **Frontend:** The frontend is a single-page application built with React and Vite. It features a modular architecture with different "apps" for various functionalities, such as a content engine, an AI business consultant, a YouTube analyzer, and more. The UI is built with Tailwind CSS and includes a collapsible sidebar for navigation. State management is handled through React context, with separate providers for authentication, settings, logging, and the content engine.

*   **Backend:** The backend is an Express.js server that acts as a proxy to the Notion and WordPress APIs. This approach is used to securely handle API keys and to bypass CORS restrictions that would otherwise prevent direct client-side API calls. The server exposes several endpoints for interacting with these external services.

## Building and Running

### Prerequisites

*   Node.js

### Quick Start (Recommended)

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Set environment variables:** Create a `.env.local` file in the root directory and add the following:
    ```env
    VITE_GEMINI_API_KEY=your_gemini_api_key_here
    PROXY_PORT=3001
    ```

3.  **Run the application:**
    ```bash
    npm run dev:all
    ```
    This command starts both the frontend development server (on http://localhost:5173) and the backend proxy server (on http://localhost:3001).

### Manual Start (Alternative)

You can also run the frontend and backend servers in separate terminals:

*   **Terminal 1: Start proxy server**
    ```bash
    npm run server
    ```

*   **Terminal 2: Start frontend dev server**
    ```bash
    npm run dev
    ```

### Building for Production

To create a production build of the application, run the following command:

```bash
npm run build
```

This will generate a `dist` directory with the optimized and minified application files.

## Development Conventions

*   **Coding Style:** The project follows standard TypeScript and React conventions. Code is formatted using Prettier (inferred from the presence of `.prettierrc`).
*   **Testing:** (TODO: Add information about testing practices once tests are implemented).
*   **Contribution Guidelines:** (TODO: Add contribution guidelines).
*   **State Management:** Global state is managed using React's Context API. Look in the `contexts` directory for the various providers.
*   **Component-Based Architecture:** The UI is built with a component-based architecture. Reusable components are located in the `components` directory.
*   **Modular Design:** The application is divided into modules, each with a specific functionality. These modules can be found in the `modules` directory.
