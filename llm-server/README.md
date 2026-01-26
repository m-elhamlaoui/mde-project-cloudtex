# CloudInfraGen LLM Server

FastAPI server that uses Ollama to generate infrastructure JSON from natural language descriptions.

## Overview

The LLM server acts as a bridge between natural language descriptions and structured JSON that the CloudInfraGen Java backend can process. It uses Ollama (a local LLM runtime) to convert `.nlp` files into valid infrastructure JSON.

## Flow

```
.nlp file → VS Code Extension → POST /generate-json → Ollama LLM → JSON → Java Backend → Terraform
```

## Prerequisites

1. **Python 3.11+** installed
2. **Ollama** installed and running
3. **Ollama model** pulled (recommended: `llama3`)

## Installation

### 1. Install Ollama

**Windows:**
- Download from https://ollama.ai/download
- Run installer and follow instructions

**Linux/Mac:**
```bash
curl -fsSL https://ollama.ai/install.sh | sh
```

### 2. Start Ollama Service

```bash
ollama serve
```

Keep this running in a terminal. By default, Ollama runs on `http://127.0.0.1:11434`.

### 3. Pull a Model

```bash
ollama pull llama3
```

Other options: `llama3.1`, `mistral`, `codellama` (use `llama3` for best compatibility).

### 4. Install Python Dependencies

```bash
cd llm-server

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

## Running the Server

### Option 1: Using Python (Recommended)

```bash
python server.py
```

### Option 2: Using uvicorn directly

```bash
uvicorn server:app --host 127.0.0.1 --port 8000
```

The server will start on `http://127.0.0.1:8000`.

## Configuration

### Environment Variables (Optional)

Create a `.env` file in `llm-server/`:

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3
OLLAMA_TIMEOUT=300
```

Or modify `server.py` directly to change defaults.

### VS Code Extension Settings

Add to your VS Code `settings.json`:

```json
{
  "cloudinfragen.llmUrl": "http://127.0.0.1:8000",
  "cloudinfragen.llmTimeoutMs": 15000
}
```

Or use **30000** (30 seconds) for slower responses or first-time model loading.

## API Endpoints

### `POST /generate-json`

Generate infrastructure JSON from natural language.

**Request:**
```json
{
  "nlp": "Create AWS VPC named prod-vpc with CIDR 10.0.0.0/16",
  "model": "llama3"
}
```

**Note:** The `model` field is optional (defaults to `llama3`).

**Response:**
```json
{
  "provider": "AWS",
  "resources": [
    {
      "type": "VPC",
      "name": "prod-vpc",
      "cidrBlock": "10.0.0.0/16"
    }
  ]
}
```

### `GET /health`

Check server and Ollama connectivity.

**Response:**
```json
{
  "ok": true,
  "ollama": "reachable",
  "url": "http://127.0.0.1:11434"
}
```

### `GET /`

Get API information and endpoint documentation.

## Testing

### 1. Health Check

```bash
curl http://127.0.0.1:8000/health
```

Expected response:
```json
{"ok": true, "ollama": "reachable", "url": "http://127.0.0.1:11434"}
```

### 2. Test with Sample NLP

**Using curl:**
```bash
curl -X POST http://127.0.0.1:8000/generate-json \
  -H "Content-Type: application/json" \
  -d '{"nlp": "Create AWS infrastructure: VPC named main-vpc with CIDR 10.0.0.0/16, public subnet named public-subnet with CIDR 10.0.1.0/24 attached to main-vpc, security group named web-sg allowing HTTP:80 and HTTPS:443 attached to main-vpc"}'
```

**Windows PowerShell:**
```powershell
$body = @{
    nlp = "Create AWS VPC named test-vpc with CIDR 10.0.0.0/16"
} | ConvertTo-Json

Invoke-RestMethod -Uri http://127.0.0.1:8000/generate-json -Method POST -ContentType "application/json" -Body $body
```

**Python:**
```python
import requests

response = requests.post(
    "http://127.0.0.1:8000/generate-json",
    json={"nlp": "Create AWS VPC named test-vpc"}
)
print(response.json())
```

### 3. Expected JSON Response

The server returns JSON in CloudInfraGen format:

```json
{
  "provider": "AWS",
  "resources": [
    {
      "type": "VPC",
      "name": "main-vpc",
      "cidrBlock": "10.0.0.0/16"
    },
    {
      "type": "Subnet",
      "name": "public-subnet",
      "cidr": "10.0.1.0/24",
      "typeSubnet": "public",
      "vpc": "main-vpc"
    },
    {
      "type": "SecurityGroup",
      "name": "web-sg",
      "vpc": "main-vpc",
      "inboundRules": ["HTTP:80", "HTTPS:443"],
      "outboundRules": []
    }
  ]
}
```

## Troubleshooting

### "Cannot connect to Ollama"

1. Make sure Ollama is running: `ollama serve`
2. Check Ollama is on `http://127.0.0.1:11434`
3. Verify model is pulled: `ollama list`
4. Test Ollama directly: `curl http://127.0.0.1:11434/api/tags`

### "LLM returned invalid JSON"

The server automatically extracts JSON from LLM responses (removes markdown code blocks). If it fails:
- Check `llm-server/sample_nlp.txt` for correct format
- Try a simpler request
- Verify model is `llama3` or similar
- Check server logs for the raw LLM response

### "Request timeout"

1. Increase `cloudinfragen.llmTimeoutMs` in VS Code settings (e.g., 30000 or 60000)
2. Check Ollama is processing (CPU/GPU usage)
3. Try a smaller/simpler NLP description
4. First request is slower (model loading) - subsequent requests are faster

### Slow responses

- **First request**: Slower due to model loading (can take 30-60 seconds)
- **Subsequent requests**: Much faster (2-5 seconds)
- **GPU acceleration**: Ollama auto-detects and uses GPU if available
- **Model size**: Use smaller models if needed: `ollama pull llama3:8b` (smaller, faster)

### "Field 'nlp' is required"

Make sure your request uses `"nlp"` (not `"text"`):

```json
{
  "nlp": "Your infrastructure description here"
}
```

## Development

### Running in Debug Mode

```bash
uvicorn server:app --host 127.0.0.1 --port 8000 --reload
```

### Code Structure

- `server.py`: Main FastAPI application
- `requirements.txt`: Python dependencies
- `sample_nlp.txt`: Example NLP input

### Key Features

- **Strict JSON output**: Uses `format=json` in Ollama requests
- **Automatic JSON extraction**: Handles markdown code blocks
- **Validation**: Ensures generated JSON matches CloudInfraGen schema
- **Error handling**: Comprehensive error messages with troubleshooting hints
- **Health checks**: Verifies Ollama connectivity

## Notes

- The server returns **strict JSON only** (no markdown, no explanations)
- All references use resource **names** (not IDs) for Java backend compatibility
- LoadBalancer uses `lbType` field (not `type`) to avoid conflicts with resource type
- Temperature is set to 0.0 for deterministic outputs
- The server validates minimum structure before returning (provider, resources array, etc.)
- Request body must use `{"nlp": "..."}` format (not `{"text": "..."}`)

## Team

This component was developed as part of the CloudInfraGen project by:
- Abdelouahed AKABBAB
- Wiam YOUSFFI
- Nisrine BAKHOUCH
- Hiba ALAOUI
- Asma AT NASSER
- Khadija TAGHRI
