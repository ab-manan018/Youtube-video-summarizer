# YouTube Video Summarizer

An automated, full-stack video summarization platform that extracts transcripts from YouTube videos, processes them using Large Language Models (LLMs), and delivers structured technical analysis through a custom web dashboard. Powered by an **n8n** automation pipeline, the system incorporates persistent caching to minimize API consumption and execution latency.

---

## Technical Overview

The application enables users to submit YouTube URLs and select between concise key takeaways or comprehensive section-by-section breakdowns. The underlying n8n backend handles transcript retrieval, performs data sanitization, and applies prompt-engineering constraints to enforce multi-language translation before streaming data to the LLM inference engine.

---

## Key Features

* **Custom Web Interface:** A lightweight frontend (`HTML5`, `CSS3`, `JavaScript`) providing an intuitive dashboard for URL submissions and parameter selection.
* **Persistent SQLite Caching:** Uses n8n Native Static Data storage (`SQLite`) to index generated summaries by video ID and request format. Duplicate URL requests return instant responses without re-executing downstream API calls.
* **Multi-Language Normalization:** Automatically processes foreign-language transcript sources (e.g., Arabic, Hindi) and outputs fully formatted English summaries.
* **Dual Output Modes:**
  * **Bullet Points:** Extracts core topics, primary concepts, and practical takeaways into a clear, bulleted format.
  * **Detailed Analysis:** Generates step-by-step structural breakdowns designed for technical, academic, or mathematical content.
* **Payload Sanitization:** Pre-processes transcript streams via custom JavaScript nodes to clean corrupted text blocks, preventing LLM moderation filters from triggering false positives.

---

## System Architecture

1. **Client Request:** User submits a YouTube URL and selects output style (`bullet` or `detailed`) via the Web UI.
2. **Webhook Ingestion:** Frontend sends an HTTP `POST` request to the n8n Webhook endpoint.
3. **Cache Validation:** The `Check Cache` JavaScript node inspects static memory for an existing `videoId_style` key.
4. **Data Extraction:** If uncached, the `Fetch Transcript` node queries the SupaData API to retrieve raw captions.
5. **Prompt Engineering:** Custom JavaScript normalizes transcript text, injects structural formatting rules, and enforces English output constraints.
6. **Inference Execution:** Transmits formatted prompts to the OpenRouter / Groq API endpoints for LLM processing.
7. **Cache & Respond:** Stores the final summary in persistent memory and returns the payload to the frontend.

---

## Technology Stack

* **Frontend:** HTML5, CSS3, JavaScript (Fetch API)
* **Workflow Automation:** n8n (Dockerized)
* **LLM Engines:** Groq API / OpenRouter
* **Transcript Service:** SupaData YouTube API
* **Cache Management:** n8n Native Static Data Storage (SQLite)

---

## Setup & Deployment

### 1. Backend Configuration (n8n)
1. Import `My workflow 4.json` into your local or cloud n8n instance.
2. Configure credentials:
   * Insert your **SupaData API Key** in the `Fetch Transcript` HTTP node parameters.
   * Add your **Groq/OpenRouter API Keys** within the `Groq Summarizer` HTTP request credentials.
3. Activate the workflow and copy your **Production Webhook URL**.

### 2. Frontend Setup
1. Open `app.js` and update `N8N_WEBHOOK_URL` to point to your n8n instance:
   * **Local Setup:** Keep `http://localhost:5678/webhook/summarize-yt`
   * **Hosted/Tunnel Setup:** Replace with your public n8n endpoint URL.
2. Open `index.html` in your browser or serve it via Live Server.
