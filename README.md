# 🧠 Intelligent File Organizer

An AI-powered, web-based file manager designed to bring intelligence and intuition to local file organization. This application provides a modern, clean interface to manage your files and leverages a local Large Language Model (LLM) for smart suggestions and actions.

## ✨ Key Features

- **Modern, Responsive UI:** Built with React and Material-UI, featuring a dark mode theme and an intuitive dashboard layout.
- **Full File & Folder Management (CRUD):** Create, Rename, Move, and Delete files and folders directly from the web interface.
- **Dynamic Organized Folder Management:** Add, remove, and rename custom organized folder categories (with emojis!) directly from the UI, and manage their corresponding physical folders.
- **Real-Time Updates:** The UI instantly reflects changes made to the filesystem.
- **Test-Driven Backend:** The Node.js/Express backend has a full test suite using Jest and Supertest, ensuring all file operations are reliable.
- **AI-Powered Intelligence (High Priority: File Context Awareness):**
    - Content-based summarization.
    - Intelligent file renaming.
    - File placement strategy recommendations.
    - Automatic categorization/tagging based on content.
    - Semantic search capabilities.

## 🛠️ Tech Stack

*   **Frontend:**
    *   React (with Vite)
    *   TypeScript
    *   Material-UI (MUI) for components
    *   Axios for API calls
*   **Backend:**
    *   Node.js
    *   Express.js
    *   TypeScript
*   **Testing:**
    *   Jest
    *   Supertest

## 🚀 Getting Started

This project consists of two parts: a backend server and a frontend client. You will need to run both simultaneously.

### Prerequisites

- Node.js (v18 or later recommended)
- npm

### Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd intelligent-file-organizer
    ```

2.  **Install Frontend Dependencies:**
    ```bash
    npm install
    ```

3.  **Install Backend Dependencies:**
    ```bash
    cd server
    npm install
    cd ..
    ``````

### Running the Application

1.  **Start the Backend Server:**
    Open a terminal and run:
    ```bash
    cd server
    npm start
    ```
    The server will start on `http://localhost:3001`.

2.  **Start the Frontend Client:**
    Open a *second* terminal and run:
    ```bash
    npm run dev
    ```
    The application will be available at `http://localhost:5173`.

**Note:** Recent startup issues related to missing React hooks and Material-UI component imports have been resolved. The application should now load and function correctly.