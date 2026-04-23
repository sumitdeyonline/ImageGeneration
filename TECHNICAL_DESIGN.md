# Technical Design Document: AI Image Studio

## 1. Project Overview
The AI Image Studio is a full-stack, machine-learning-powered web application designed to generate, heavily manipulate, and computationally analyze dynamic imagery. Built as a seamless browser application, it provides deep editing tools including cropping, background removal, filter mapping, and automated facial emotion recognition.

## 2. Technology Stack

### Backend
*   **Framework**: Python `FastAPI` (hosted via `uvicorn`) for high-concurrency async endpoints.
*   **Primary AI Integrations**: `openai` (Official Python SDK) connecting to DALL-E 3, DALL-E 2, and GPT-4o Vision.
*   **Machine Learning Extraction**: `rembg` running highly optimized ONNX models for flawless foreground extraction.
*   **Networking Protocol**: `httpx` for secure asynchronous server-side downloading of Azure Blob Storage assets.

### Frontend
*   **Core Structure**: Strict Vanilla `HTML5`, `CSS3`, and `Vanilla JS (ES6+)`. No heavy bundlers (React, Webpack) are used to keep the bundle footprint practically zero.
*   **Dynamic Design System**: Custom glassmorphism UI utilizing native CSS variables, flexbox, and complex z-index glow matrices. 
*   **Image Processing Engine**: Native `HTML5 <canvas>` for zero-latency pixel manipulation and manipulation baking.
*   **Libraries**: `Cropper.js` (via CDN) for mathematical image cropping constraint controls.

---

## 3. System Architecture & Patterns

### 3.1 Client-Server Secure Protocol
The frontend remains entirely stateless and blind to the developer's API configurations. All logic is securely passed to backend REST API endpoints. The frontend exclusively relies on dynamic Javascript `fetch()` interactions mapping out responses without page reloads.

### 3.2 Secure Proxy Bypassing (CORS)
Off-canvas Machine Learning API responses (like OpenAI's DALL-E Azure servers) routinely exclude `Access-Control-Allow-Origin: *` headers. This blocks the browser from exporting canvas manipulations (Canvas Tainting). 
**Solution**: The FastAPI process automatically assumes a proxy role—fetching the URL securely in the backend, storing the bytes in RAM, and serving them straight to the browser encoded in a unified `base64` Data URI (`data:image/png;...`), permanently solving CORS constraints.

### 3.3 Deferred Canvas Baking
To provide optimal UX, brightness and contrast sliders apply instant `<img style="filter: ...">` CSS rendering on the frontend. Actual pixel manipulation is deferred until the user clicks "Apply Adjustments", at which point an off-screen `<canvas>` physically paints and re-exports the mutated pixels into a finalized `FormData` File.

---

## 4. Primary API Endpoints

### `POST /api/generate`
*   **Payload**: `{ "prompt": "..." }`
*   **Logic**: Dispatches the prompt to `DALL-E 3`. Captures the `URL`, downloads via `httpx.AsyncClient()`, encodes exactly into `base64`.
*   **Returns**: `{ "url": "data:image/png;base64,..." }`

### `POST /api/variation`
*   **Payload**: Multipart Form Data (`image`: File Blob)
*   **Logic**: Streams the cropped/filtered file binary directly to `DALL-E 2`'s variation pipeline.
*   **Returns**: New dynamic image data URI via the Secure Proxy pattern.

### `POST /api/remove_bg`
*   **Payload**: Multipart Form Data (`image`: File Blob)
*   **Logic**: Feeds physical bytes into the local `rembg` ONNX model calculating precision foreground alpha maps.
*   **Returns**: `{ "image": "data:image/png;base64,..." }` representing the transparent subject.

### `POST /api/detect_faces`
*   **Payload**: Multipart Form Data (`image`: File Blob)
*   **Logic**: Wraps the image directly as a base64 string to `GPT-4o Vision`. Bypasses Python bounding-box ML suites to request percentage-mapped coordinates `(0.0 -> 1.0)` and inferred facial emotions. Aggressively slices the `Markdown` boundaries from OpenAI's response to formulate pure JSON.

---

## 5. Key Challenges & Defenses

1.  **ML Dependency Clashing**: `rembg` implicitly depends on `onnxruntime`, which historically crashes when evaluated under bleeding edge numerical libraries (`numpy 2.x`). We explicitly bound the environment to `numpy < 2.0` during instantiation to prevent memory mapping segfaults on macOS environments.
2.  **OpenAI Vision Syntax Safeguards**: Because GPT-4o operates primarily as a conversational Language Model, its "JSON" output is regularly wrapped in ` ```json ... ``` ` tags which instantly trigger standard `json.loads` pipeline collapses. A strict text-stripping regex pipeline was designed to sanitize the endpoints natively.
3.  **Local Library Feature Flags**: If `rembg` mathematically fails to map onto foreign architectures, the code implements a fallback `try/except ImportError` block that skips mounting the feature instead of throwing fatal uvicorn `500 Process Exits`.
