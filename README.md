AgentOps AI – Multi-Agent Research Platform

ABOUT THE PROJECT

AgentOps AI is a full-stack project I developed to explore how multiple AI agents can work together to complete a research task.

Instead of asking one AI model to handle everything, I divided the research process into five different agents. Each agent has its own responsibility, and they work one after another to generate a final research report.

HOW IT WORKS

1. Planner Agent – Creates a research plan and breaks the topic into smaller tasks.

2. Research Agent – Works on the research tasks and gathers relevant information.

3. Analyst Agent – Studies the research output and identifies important points.

4. Verifier Agent – Checks the generated content for consistency.

5. Writer Agent – Combines the results into a final research report.

The completed report is displayed on the dashboard.

TECHNOLOGIES USED

Frontend: React.js, Vite, CSS

Backend: Python, FastAPI

AI Model: Google Gemini API

Version Control: Git and GitHub

PROJECT STRUCTURE

AgentOps-AI/
    backend/
    frontend/
    docs/
        images/
    README.md

SCREENSHOTS

Dashboard:
docs/images/dashboard.png

Research Workflow:
docs/images/workflow.png

RUNNING THE PROJECT LOCALLY

Backend Setup:

1. Open the backend folder.
2. Create a virtual environment using:

python -m venv venv

3. Activate it:

.\venv\Scripts\Activate.ps1

4. Install dependencies:

pip install -r requirements.txt

5. Create a .env file and add your Gemini API key:

GEMINI_API_KEY=your_api_key

6. Start the backend:

python -m uvicorn main:app --reload

Backend URL: http://127.0.0.1:8000

Frontend Setup:

1. Open another terminal.
2. Navigate to the frontend folder.
3. Install dependencies:

npm install

4. Start the frontend:

npm run dev

Frontend URL: http://localhost:5173

WHAT I LEARNED

While building this project, I got practical experience with:

- Building a full-stack application using React and FastAPI.
- Integrating the Gemini API into a Python application.
- Designing a workflow involving multiple AI agents.
- Connecting frontend components with backend APIs.
- Managing project versions using Git and GitHub.

FUTURE IMPROVEMENTS

- Adding parallel agent execution.
- Improving the verification process.
- Connecting external research sources.
- Deploying the application online.

AUTHOR

Adithya

GitHub: https://github.com/adithyyya23

This project is a practical exploration of multi-agent AI systems and workflow automation.
