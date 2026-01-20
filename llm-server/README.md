# CloudInfraGen LLM Server

FastAPI server that uses Ollama to generate infrastructure JSON from natural language descriptions.

## Flow

```
.nlp file → VS Code Extension → POST /generate-json → Ollama LLM → JSON → Java Backend → Terraform
```

## Prerequisites

1. **Python 3.9+** installed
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

### Option 1: Using uvicorn directly

```bash
uvicorn server:app --host 127.0.0.1 --port 8000
```

### Option 2: Using Python

```bash
python server.py
```

### Option 3: Using provided scripts

**Windows:**
```bash
run.bat
```

**Linux/Mac:**
```bash
chmod +x run.sh
./run.sh
```

The server will start on `http://127.0.0.1:8000`.

## Configuration

### Environment Variables (optional)

Create a `.env` file in `llm-server/`:

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3
OLLAMA_TIMEOUT=120
```

Or modify `server.py` directly to change defaults.

## VS Code Extension Settings

Add to your VS Code `settings.json`:

```json
{
  "cloudinfragen.llmUrl": "http://127.0.0.1:8000",
  "cloudinfragen.llmTimeoutMs": 15000
}
```

Or use **30000** (30 seconds) for slower responses.

## Testing

### 1. Health Check

```bash
curl http://127.0.0.1:8000/health
```

Expected response:
```json
{"status":"healthy","ollama":"reachable"}
```

### 2. Test with Sample NLP

**Using test_request.json:**
```bash
curl -X POST http://127.0.0.1:8000/generate-json \
  -H "Content-Type: application/json" \
  -d @test_request.json
```

**Or inline:**
```bash
curl -X POST http://127.0.0.1:8000/generate-json \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"Create AWS infrastructure: VPC named main-vpc with CIDR 10.0.0.0/16, public subnet named public-subnet with CIDR 10.0.1.0/24 attached to main-vpc, security group named web-sg allowing HTTP:80 and HTTPS:443 attached to main-vpc\"}"
```

**Windows PowerShell:**
```powershell
$body = Get-Content test_request.json -Raw
Invoke-RestMethod -Uri http://127.0.0.1:8000/generate-json -Method POST -ContentType "application/json" -Body $body
```

### 3. Expected JSON Response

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

## API Endpoints

### `POST /generate-json`

Generate infrastructure JSON from natural language.

**Request:**
```json
{
  "text": "Create AWS VPC named prod-vpc with CIDR 10.0.0.0/16"
}
```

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

### `GET /`

Get API information.

## Troubleshooting

### "Cannot connect to Ollama"

1. Make sure Ollama is running: `ollama serve`
2. Check Ollama is on `http://127.0.0.1:11434`
3. Verify model is pulled: `ollama list`

### "LLM returned invalid JSON"

The LLM sometimes returns markdown. The server tries to extract JSON automatically. If it fails:
- Check `llm-server/sample_nlp.txt` for correct format
- Try a simpler request
- Verify model is `llama3` or similar

### "Request timeout"

1. Increase `cloudinfragen.llmTimeoutMs` in VS Code settings (e.g., 30000)
2. Check Ollama is processing (CPU/GPU usage)
3. Try a smaller/simpler NLP description

### Slow responses

- First request is slower (model loading)
- Use GPU if available (Ollama auto-detects)
- Reduce model size if needed: `ollama pull llama3:8b` (smaller)

## Development

### Running in Debug Mode

```bash
uvicorn server:app --host 127.0.0.1 --port 8000 --reload
```

### Testing with Python

```python
import requests

response = requests.post(
    "http://127.0.0.1:8000/generate-json",
    json={"text": "Create AWS VPC named test-vpc"}
)
print(response.json())
```

## Notes

- The server returns **strict JSON only** (no markdown, no explanations)
- All references use resource **names** (not IDs) for Java backend compatibility
- LoadBalancer uses `lbType` field (not `type`) to avoid conflicts
- Temperature is set to 0.0 for deterministic outputs
- The server validates minimum structure before returning
