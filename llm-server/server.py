"""
CloudInfraGen LLM Server
FastAPI server that uses Ollama to generate infrastructure JSON from natural language.
Refactored for robustness and performance.
"""

import json
import re
from typing import Dict, Any, Optional
from fastapi import FastAPI, HTTPException, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
import requests

app = FastAPI(
    title="CloudInfraGen LLM Server",
    description="Generate infrastructure JSON from natural language using Ollama",
    version="2.0.0"
)

# Ollama configuration
OLLAMA_BASE_URL = "http://127.0.0.1:11434"
OLLAMA_TIMEOUT = 300  # 5 minutes for model loading and generation

# Request models - CRITICAL: Must accept { "nlp": "..." } exactly
class GenerateJsonRequest(BaseModel):
    nlp: str = Field(..., description="Natural language description of infrastructure")
    model: Optional[str] = Field(default="llama3", description="Ollama model to use")


# Response model matching CloudInfraGen format
class GenerateJsonResponse(BaseModel):
    provider: str
    resources: list[Dict[str, Any]]


def create_strict_prompt(nlp_text: str) -> str:
    """Create a strict prompt that forces JSON-only output."""
    prompt = f"""Convert this infrastructure description to valid JSON ONLY. Return nothing else.

CRITICAL RULES:
1. Output STRICT JSON ONLY - no markdown, no code blocks, no explanations, no text before or after
2. Structure: {{"provider":"AWS","resources":[{{"type":"...","name":"...",...}}]}}
3. Provider: "AWS", "Azure", or "GCP"
4. Resource types: VPC, Subnet, SecurityGroup, ComputeInstance, AutoScalingGroup, LoadBalancer, StorageBucket, DatabaseInstance, RouteTable, Volume

FIELD REQUIREMENTS:
- VPC: requires cidrBlock (e.g., "10.0.0.0/16")
- Subnet: requires cidr, typeSubnet ("public"/"private"), vpc (VPC name reference)
- SecurityGroup: requires vpc (VPC name), inboundRules (array), outboundRules (array)
- ComputeInstance: requires subnet (Subnet name), securityGroups (array of SG names)
- LoadBalancer: requires lbType ("application"/"network"/"gateway"), vpc (VPC name), subnets (array), securityGroups (array)
  IMPORTANT: Use "lbType" field, NOT "type" (type is reserved for resource type "LoadBalancer")
- DatabaseInstance: requires engine (e.g., "mysql"), storageSize (integer >= 1), subnet (recommended), securityGroups (recommended)
- AutoScalingGroup: requires template (ComputeInstance name), subnets (array), securityGroups (array), minSize, maxSize, desiredCapacity

REFERENCES:
- All references use NAMES (not IDs): Subnet.vpc matches VPC.name, ComputeInstance.subnet matches Subnet.name, etc.
- Fill only what is specified - do NOT invent new resources

INPUT:
{nlp_text}

OUTPUT (JSON ONLY, NO OTHER TEXT):"""
    return prompt


def call_ollama_generate(prompt: str, model: str = "llama3") -> str:
    """
    Call Ollama /api/generate endpoint with format=json for strict JSON output.
    Returns the raw response text.
    """
    url = f"{OLLAMA_BASE_URL}/api/generate"
    
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False,
        "format": "json",  # Force JSON output
        "options": {
            "temperature": 0.0,  # Deterministic output
            "num_predict": 4096  # Max tokens
        }
    }
    
    try:
        response = requests.post(
            url,
            json=payload,
            timeout=OLLAMA_TIMEOUT
        )
        response.raise_for_status()
        
        result = response.json()
        
        # /api/generate returns { "response": "...", ... }
        if "response" in result:
            return result["response"].strip()
        elif "model" in result and "response" in result:
            # Some Ollama versions return response directly
            return str(result.get("response", "")).strip()
        else:
            raise ValueError(f"Unexpected Ollama response format. Keys: {list(result.keys())}")
            
    except requests.exceptions.Timeout:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=f"Ollama request timed out after {OLLAMA_TIMEOUT}s. The model may be loading or the request is too complex."
        )
    except requests.exceptions.ConnectionError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Cannot connect to Ollama at {OLLAMA_BASE_URL}. Is Ollama running? Start it with: ollama serve"
        )
    except requests.exceptions.HTTPError as e:
        error_body = ""
        try:
            error_body = e.response.text[:500]
        except:
            pass
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Ollama API error {e.response.status_code}: {error_body}"
        )


def extract_json_from_text(text: str) -> str:
    """
    Extract JSON from text that might contain extra formatting.
    Falls back to finding first { and last } if needed.
    """
    text = text.strip()
    
    # Remove markdown code blocks if present
    text = re.sub(r'```json\s*', '', text, flags=re.IGNORECASE)
    text = re.sub(r'```\s*', '', text)
    
    # Try to find JSON object boundaries
    first_brace = text.find('{')
    last_brace = text.rfind('}')
    
    if first_brace == -1 or last_brace == -1 or first_brace >= last_brace:
        raise ValueError("No JSON object found in response")
    
    json_text = text[first_brace:last_brace + 1]
    return json_text


def validate_json_structure(data: Dict[str, Any]) -> tuple[bool, Optional[str]]:
    """Minimal validation of JSON structure for CloudInfraGen compatibility."""
    if not isinstance(data, dict):
        return False, "Root must be an object"
    
    if "provider" not in data or not isinstance(data["provider"], str) or not data["provider"]:
        return False, "Missing or invalid 'provider' field (must be non-empty string: AWS/Azure/GCP)"
    
    if "resources" not in data:
        return False, "Missing 'resources' field"
    
    if not isinstance(data["resources"], list):
        return False, "'resources' must be an array"
    
    # Validate each resource
    for idx, resource in enumerate(data["resources"]):
        if not isinstance(resource, dict):
            return False, f"Resource {idx} must be an object"
        
        if "type" not in resource or not isinstance(resource["type"], str) or not resource["type"]:
            return False, f"Resource {idx} missing or invalid 'type' field (must be non-empty string)"
        
        if "name" not in resource or not isinstance(resource["name"], str) or not resource["name"]:
            return False, f"Resource {idx} missing or invalid 'name' field (must be non-empty string)"
    
    return True, None


@app.post("/generate-json", response_model=GenerateJsonResponse)
async def generate_json(request: GenerateJsonRequest):
    """
    Generate infrastructure JSON from natural language text.
    
    Request body MUST be: { "nlp": "..." } or { "nlp": "...", "model": "llama3" }
    
    Returns valid JSON compatible with CloudInfraGen Java backend.
    """
    # Validate nlp field is not empty
    if not request.nlp or not request.nlp.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'nlp' is required and cannot be empty"
        )
    
    # Get model (default to llama3)
    model = request.model or "llama3"
    
    try:
        # Create strict prompt
        prompt = create_strict_prompt(request.nlp.strip())
        
        # Call Ollama with format=json
        llm_response = call_ollama_generate(prompt, model)
        
        # Extract and parse JSON
        try:
            # Try direct parse first (format=json should make this work)
            json_text = llm_response
            data = json.loads(json_text)
        except json.JSONDecodeError:
            # Fallback: try to extract JSON from text
            try:
                json_text = extract_json_from_text(llm_response)
                data = json.loads(json_text)
            except (json.JSONDecodeError, ValueError) as e:
                # Return 502 with error details
                raw_preview = llm_response[:500] if len(llm_response) > 500 else llm_response
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Ollama returned invalid JSON. Parse error: {str(e)}\n\nRaw response preview (first 500 chars):\n{raw_preview}"
                )
        
        # Validate structure
        is_valid, error_msg = validate_json_structure(data)
        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Generated JSON failed validation: {error_msg}\n\nReceived JSON:\n{json.dumps(data, indent=2)[:1000]}"
            )
        
        # Return validated JSON
        return GenerateJsonResponse(
            provider=data["provider"],
            resources=data["resources"]
        )
        
    except HTTPException:
        # Re-raise HTTP exceptions (already properly formatted)
        raise
    except Exception as e:
        # Catch any other unexpected errors
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal server error: {str(e)}"
        )


@app.get("/health")
async def health():
    """
    Health check endpoint that verifies Ollama availability.
    Returns { "ok": true } if Ollama is reachable, { "ok": false } otherwise.
    """
    try:
        # Check if Ollama is reachable by calling /api/tags
        response = requests.get(
            f"{OLLAMA_BASE_URL}/api/tags",
            timeout=5
        )
        response.raise_for_status()
        return {"ok": True, "ollama": "reachable", "url": OLLAMA_BASE_URL}
    except requests.exceptions.Timeout:
        return {"ok": False, "ollama": "timeout", "message": f"Ollama at {OLLAMA_BASE_URL} did not respond within 5s"}
    except requests.exceptions.ConnectionError:
        return {"ok": False, "ollama": "unreachable", "message": f"Cannot connect to Ollama at {OLLAMA_BASE_URL}. Is 'ollama serve' running?"}
    except Exception as e:
        return {"ok": False, "ollama": "error", "message": str(e)}


@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "service": "CloudInfraGen LLM Server",
        "version": "2.0.0",
        "endpoints": {
            "POST /generate-json": {
                "description": "Generate infrastructure JSON from NLP",
                "request": {"nlp": "string (required)", "model": "string (optional, default: llama3)"},
                "example": {"nlp": "Create AWS VPC named test-vpc"}
            },
            "GET /health": "Check Ollama availability",
            "GET /": "This information"
        },
        "ollama": {
            "url": OLLAMA_BASE_URL,
            "default_model": "llama3",
            "timeout_seconds": OLLAMA_TIMEOUT
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000, timeout_keep_alive=300)
