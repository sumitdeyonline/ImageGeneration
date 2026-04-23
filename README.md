# 🎨 AI Image Studio

A full-stack, machine-learning-powered web application that turns simple text prompts into highly editable studio images using **OpenAI DALL-E 3, GPT-4o Vision**, and **ONNX `rembg`** models.

## ✨ Features

* **Text-to-Image Generation**: Hooked up dynamically to OpenAI's DALL-E 3 endpoint.
* **Canvas Editing Suite**: Tweak brightness, contrast, and crop your images securely in the browser using HTML5 `<canvas>` and CSS manipulation without cross-domain (CORS) tainting.
* **Remove Backgrounds instantly**: Send frames back to the backend to locally strip away physical backgrounds utilizing the heavy duty `rembg` ML neural network.
* **AI Image Variations**: Dynamically pipe an active image back through DALL-E 2's variation endpoints.
* **Scan Faces & Emotion Tagging**: Uses `GPT-4o Vision` to dynamically identify facial expressions and precisely project glowing UI tracking boundaries over human faces directly in the browser. 

---

## 🛠️ Tech Stack

* **Backend:** Python + FastAPI 
* **Machine Learning:** OpenAI Python SDK + native `rembg` (Background removal) + NumPy
* **Frontend UI:** Lightweight Vanilla Javascript & CSS Glassmorphism 
* **Fronted Tools:** `Cropper.js`

---

## 🚀 Setup & Installation

**Prerequisites:** 
- Python 3.x
- An [OpenAI Developer Account](https://platform.openai.com)

1. **Clone the repository & enter the folder:**
   ```bash
   git clone <your-repo-link>
   cd ImageGeneration
   ```

2. **Configure your Environment:**
   Create a `.env` file at the exact root of your directory and insert your OpenAI API key:
   ```env
   OPENAI_API_KEY="sk-proj-YOUR_API_KEY_HERE"
   ```

3. **Install Dependencies:**
   Create a virtual environment and load the python requirements:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   
   # Note: For MacOS, onnxruntime often requires numpy 1.x
   pip install "numpy<2" 
   pip install -r requirements.txt
   ```

4. **Run the Application:**
   Start the FastAPI local Uvicorn development server:
   ```bash
   uvicorn main:app --reload
   ```

5. **Start Creating!**
   Open your preferred browser and navigate to **[http://localhost:8000](http://localhost:8000)**. 
