# AI-First CRM: HCP Module

This project is an AI-augmented CRM module designed for life sciences field representatives. It utilizes an agentic AI workflow to automate the logging of healthcare professional (HCP) interactions, significantly reducing manual data entry time.

## 🚀 Key Features
*   **Agentic Orchestration:** Uses LangGraph to manage a stateful 5-tool AI agent.
*   **Fluid Frontend:** Built with React and Redux Toolkit for real-time state synchronization.
*   **Intelligent Parsing:** Automatically extracts structured entities (attendees, topics, materials) from unstructured clinical notes.
*   **Human-in-the-Loop:** AI provides suggestions that reps review and validate before final submission.
*   **Compliance-First:** Uses Pydantic for strict data validation before database commitment.

## 🛠 Tech Stack
*   **Frontend:** React, Redux Toolkit, Tailwind CSS (or your CSS framework).
*   **Backend:** FastAPI (Python).
*   **AI Framework:** LangGraph, Groq API (or your chosen LLM).
*   **Database:** [Insert your DB, e.g., PostgreSQL/MySQL/SQLite].

## 📋 The 5 LangGraph Tools
1.  **`log_interaction`**: Parses natural language into structured CRM entities.
2.  **`edit_interaction`**: Performs intelligent state-merges for corrections.
3.  **`check_material_inventory`**: Validates availability of clinical materials.
4.  **`hcp_profile_lookup`**: Fetches historical interaction data for personalized prep.
5.  **`submit_to_crm`**: Final validation and database commitment.

## ⚙️ How to Run

### 1. Backend Setup
1. Navigate to the backend directory: `cd backend`
2. Install dependencies: `pip install -r requirements.txt`
3. Run the server: `uvicorn main:app --reload`

### 2. Frontend Setup
1. Navigate to the frontend directory: `cd frontend`
2. Install dependencies: `npm install`
3. Run the development server: `npm start`

### 3. Environment Variables
Ensure you have a `.env` file in the backend directory with the following keys:
* `GROQ_API_KEY=your_key_here`
* `DATABASE_URL=your_db_connection_string`