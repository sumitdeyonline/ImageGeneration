from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from openai import AsyncOpenAI
import os
import base64
import json
from dotenv import load_dotenv
import httpx
try:
    from rembg import remove
    REMBG_AVAILABLE = True
except ImportError:
    REMBG_AVAILABLE = False
load_dotenv()

app = FastAPI()

client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

class GenerateRequest(BaseModel):
    prompt: str

@app.post("/api/generate")
async def generate_image(request: GenerateRequest):
    try:
        response = await client.images.generate(
            model="dall-e-3",
            prompt=request.prompt,
            size="1024x1024",
            quality="standard",
            n=1,
        )
        dalle_url = response.data[0].url
        
        # Download securely via backend to prevent Canvas CORS contamination
        async with httpx.AsyncClient() as http_client:
            img_res = await http_client.get(dalle_url)
            img_res.raise_for_status()
            image_bytes = img_res.content
            
        b64 = base64.b64encode(image_bytes).decode('utf-8')
        return {"url": f"data:image/png;base64,{b64}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/variation")
async def create_variation(image: UploadFile = File(...)):
    try:
        image_bytes = await image.read()

        # Create variation using DALL-E 2
        response = await client.images.create_variation(
            model="dall-e-2",
            image=image_bytes,
            n=1,
            size="1024x1024"
        )
        return {"url": response.data[0].url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/remove_bg")
async def apply_rembg(image: UploadFile = File(...)):
    try:
        if not REMBG_AVAILABLE:
            raise HTTPException(status_code=500, detail="The background removal library (rembg) failed to install on your machine. This feature is currently disabled.")
        input_bytes = await image.read()
        output_bytes = remove(input_bytes)
        b64 = base64.b64encode(output_bytes).decode('utf-8')
        return {"image": f"data:image/png;base64,{b64}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/detect_faces")
async def detect_faces(image: UploadFile = File(...)):
    try:
        input_bytes = await image.read()
        b64 = base64.b64encode(input_bytes).decode('utf-8')
        
        response = await client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": "Analyze this image and return a JSON list of faces. For each face, include its 2D center coordinates as proportional floats (x_percent, y_percent) between 0.0 and 1.0 (with 0,0 being top left), and an 'expression' string detecting the emotion. Return strictly JSON like `[{\"x_percent\": 0.5, \"y_percent\": 0.5, \"expression\": \"Happy\"}]`. Output NOTHING else but JSON."},
                        {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{b64}"}}
                    ]
                }
            ],
            max_tokens=300
        )
        content = response.choices[0].message.content.strip()
        
        # Clean up markdown code blocks if GPT returns them
        if content.startswith("```json"):
            content = content[7:].strip()
            if content.endswith("```"):
                content = content[:-3].strip()
        elif content.startswith("```"):
            content = content[3:].strip()
            if content.endswith("```"):
                content = content[:-3].strip()
                
        try:
            faces = json.loads(content)
            return {"faces": faces}
        except json.JSONDecodeError:
            # If GPT refused the prompt or returned non-JSON, throw a specific error
            raise HTTPException(status_code=400, detail=f"OpenAI returned non-JSON. It likely rejected analyzing this specific face. Response: {content}")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Mount static files
app.mount("/", StaticFiles(directory="static", html=True), name="static")
