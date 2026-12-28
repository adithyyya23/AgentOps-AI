
import os
import time
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai


# ==========================================
# 1. CONFIGURATION
# ==========================================

load_dotenv()

app = FastAPI(
    title="AgentOps AI",
    description="Autonomous Multi-Agent Research Platform",
    version="1.0.0"
)

# CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

tasks = {}

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

MODEL_NAME = "gemini-3.5-flash-lite"


# ==========================================
# 2. REQUEST MODELS
# ==========================================

class TaskRequest(BaseModel):
    title: str
    description: str


class AIRequest(BaseModel):
    prompt: str


class PlannerRequest(BaseModel):
    title: str
    description: str


class ResearchRequest(BaseModel):
    title: str
    description: str
    plan: str


class AnalystRequest(BaseModel):
    title: str
    research: str


class VerifierRequest(BaseModel):
    title: str
    research: str
    analysis: str


class WriterRequest(BaseModel):
    title: str
    research: str
    analysis: str
    verification: str


# Supports both the frontend's task field
# and the original title/description fields.
class WorkflowRequest(BaseModel):
    task: str | None = None
    title: str | None = None
    description: str | None = None


# ==========================================
# 3. GEMINI AI FUNCTION WITH RETRIES
# ==========================================

def generate_ai(prompt: str):

    if client is None:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key not configured"
        )

    max_retries = 4

    for attempt in range(max_retries):

        try:
            print(
                f"Gemini request attempt "
                f"{attempt + 1}/{max_retries}"
            )

            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=prompt
            )

            return response.text or ""

        except Exception as error:

            error_message = str(error)
            print("Gemini error:", error_message)

            temporary_error = (
                "503" in error_message
                or "429" in error_message
                or "UNAVAILABLE" in error_message
                or "RESOURCE_EXHAUSTED" in error_message
            )

            if temporary_error and attempt < max_retries - 1:

                wait_time = 5 * (2 ** attempt)

                print(
                    f"Gemini temporarily unavailable. "
                    f"Retrying in {wait_time} seconds..."
                )

                time.sleep(wait_time)
                continue

            raise HTTPException(
                status_code=502,
                detail=f"Gemini API request failed: {error_message}"
            )

    raise HTTPException(
        status_code=502,
        detail="Gemini request failed after multiple retries."
    )


# ==========================================
# 4. HOME ENDPOINT
# ==========================================

@app.get("/")
def home():

    return {
        "message": "AgentOps AI Backend is Running!"
    }


# ==========================================
# 5. HEALTH CHECK
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "healthy"
    }


# ==========================================
# 6. TASK MANAGEMENT
# ==========================================

@app.post("/api/tasks")
def create_task(task: TaskRequest):

    task_id = str(uuid4())

    tasks[task_id] = {
        "id": task_id,
        "title": task.title,
        "description": task.description,
        "status": "created"
    }

    return tasks[task_id]


@app.get("/api/tasks")
def get_tasks():

    return list(tasks.values())


# ==========================================
# 7. BASIC AI ENDPOINT
# ==========================================

@app.post("/api/ask")
def ask_gemini(request: AIRequest):

    answer = generate_ai(request.prompt)

    return {
        "response": answer,
        "status": "success"
    }


# ==========================================
# 8. PLANNER AGENT
# ==========================================

@app.post("/api/plan")
def create_plan(request: PlannerRequest):

    prompt = f"""
    You are the Planner Agent.

    Divide this research topic into 5 to 7
    detailed and actionable subtasks.

    Title: {request.title}
    Description: {request.description}

    Explain each task and its expected outcome.
    """

    result = generate_ai(prompt)

    return {
        "agent": "Planner Agent",
        "title": request.title,
        "plan": result,
        "status": "success"
    }


# ==========================================
# 9. RESEARCH AGENT
# ==========================================

@app.post("/api/research")
def conduct_research(request: ResearchRequest):

    prompt = f"""
    You are the Research Agent.

    Research title: {request.title}
    Description: {request.description}

    Research plan:
    {request.plan}

    Produce detailed research for each task.

    Include:
    - Examples
    - Benefits
    - Challenges
    - Important findings

    Distinguish established facts from predictions.
    Do not invent statistics or sources.
    """

    result = generate_ai(prompt)

    return {
        "agent": "Research Agent",
        "title": request.title,
        "research": result,
        "status": "success"
    }


# ==========================================
# 10. ANALYST AGENT
# ==========================================

@app.post("/api/analyze")
def analyze_research(request: AnalystRequest):

    prompt = f"""
    You are the Analyst Agent.

    Research title: {request.title}

    Research material:
    {request.research}

    Provide:

    1. Executive summary
    2. Five important findings
    3. Comparison of trends
    4. Benefits and opportunities
    5. Challenges and risks
    6. Missing information
    7. Conclusion

    Do not invent facts or statistics.
    Base your analysis on supplied research.
    """

    result = generate_ai(prompt)

    return {
        "agent": "Analyst Agent",
        "title": request.title,
        "analysis": result,
        "status": "success"
    }


# ==========================================
# 11. VERIFIER AGENT
# ==========================================

@app.post("/api/verify")
def verify_research(request: VerifierRequest):

    prompt = f"""
    You are the Verifier Agent.

    Research title:
    {request.title}

    Research:
    {request.research}

    Analysis:
    {request.analysis}

    Review the material for:

    - Unsupported claims
    - Contradictions
    - Missing information
    - Claims needing reliable external sources
    - Suggested corrections

    Give a final status:
    PASS, NEEDS REVIEW, or FAIL.

    Do not invent evidence or sources.

    Do not claim external verification unless
    supporting evidence was supplied.
    """

    result = generate_ai(prompt)

    return {
        "agent": "Verifier Agent",
        "title": request.title,
        "verification": result,
        "status": "success"
    }


# ==========================================
# 12. WRITER AGENT
# ==========================================

@app.post("/api/write")
def write_report(request: WriterRequest):

    prompt = f"""
    You are the Writer Agent of AgentOps AI.

    Create a professional research report.

    Research title:
    {request.title}

    Research:
    {request.research}

    Analysis:
    {request.analysis}

    Verification:
    {request.verification}

    Include:

    1. Report Title
    2. Executive Summary
    3. Introduction
    4. Research Scope and Methodology
    5. Key Findings
    6. Detailed Analysis
    7. Benefits and Opportunities
    8. Challenges and Risks
    9. Verification Notes
    10. Recommendations
    11. Conclusion

    Important instructions:

    - Use professional language.
    - Use clear headings.
    - Avoid unnecessary repetition.
    - Do not invent facts or statistics.
    - Do not create fake references.
    - Clearly identify information needing
      further verification.
    - Do not claim live web research was performed.

    Return the complete report.
    """

    result = generate_ai(prompt)

    return {
        "agent": "Writer Agent",
        "title": request.title,
        "report": result,
        "status": "success"
    }


# ==========================================
# 13. AUTOMATED MULTI-AGENT WORKFLOW
# ==========================================

@app.post("/api/workflow")
def run_workflow(request: WorkflowRequest):

    title = request.title or (
        request.task[:80] if request.task else "Research Task"
    )

    description = request.description or request.task or ""

    if not description.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide a research task."
        )

    print("\nStarting AgentOps AI workflow...")

    # STEP 1: PLANNER AGENT

    print("Step 1: Planner Agent")

    plan = generate_ai(f"""
    You are the Planner Agent.

    Create a detailed research plan with 5 to 7 tasks.

    Title: {title}
    Description: {description}

    Explain the expected outcome of each task.
    """)

    # STEP 2: RESEARCH AGENT

    print("Step 2: Research Agent")

    research = generate_ai(f"""
    You are the Research Agent.

    Research the topic using this plan.

    Title: {title}
    Description: {description}

    Plan:
    {plan}

    Include findings, examples, benefits and challenges.

    Do not invent statistics or sources.
    """)

    # STEP 3: ANALYST AGENT

    print("Step 3: Analyst Agent")

    analysis = generate_ai(f"""
    You are the Analyst Agent.

    Analyze the following research.

    Title: {title}

    Research:
    {research}

    Provide key findings, opportunities, risks,
    missing information and a conclusion.

    Do not invent facts or statistics.
    """)

    # STEP 4: VERIFIER AGENT

    print("Step 4: Verifier Agent")

    verification = generate_ai(f"""
    You are the Verifier Agent.

    Review the research and analysis.

    Research:
    {research}

    Analysis:
    {analysis}

    Identify unsupported claims, contradictions,
    missing information and claims needing sources.

    Give a final status:
    PASS, NEEDS REVIEW, or FAIL.

    Do not claim external verification.
    """)

    # STEP 5: WRITER AGENT

    print("Step 5: Writer Agent")

    report = generate_ai(f"""
    You are the Writer Agent.

    Create a professional research report.

    Title: {title}

    Research:
    {research}

    Analysis:
    {analysis}

    Verification:
    {verification}

    Include:

    1. Executive Summary
    2. Introduction
    3. Research Findings
    4. Analysis
    5. Benefits and Challenges
    6. Verification Notes
    7. Recommendations
    8. Conclusion

    Do not invent facts, statistics or references.
    """)

    print("AgentOps AI workflow completed!")

    return {
        "workflow": "completed",
        "title": title,

        "agents_completed": [
            "Planner Agent",
            "Research Agent",
            "Analyst Agent",
            "Verifier Agent",
            "Writer Agent"
        ],

        "plan": plan,
        "research": research,
        "analysis": analysis,
        "verification": verification,
        "final_report": report,

        "status": "success"
    }


# ==========================================
# 14. PROJECT INFORMATION
# ==========================================

@app.get("/api/info")
def project_info():

    return {
        "project": "AgentOps AI",
        "version": "1.0.0",

        "agents": [
            "Planner Agent",
            "Research Agent",
            "Analyst Agent",
            "Verifier Agent",
            "Writer Agent"
        ],

        "workflow": "Automated Multi-Agent Workflow",
        "status": "running"
    }
