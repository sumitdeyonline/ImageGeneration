const generateBtn = document.getElementById('generateBtn');
const promptInput = document.getElementById('promptInput');
const loadingIndicator = document.getElementById('loadingIndicator');
const resultSection = document.getElementById('resultSection');
const resultImage = document.getElementById('resultImage');
const downloadBtn = document.getElementById('downloadBtn');
const variationBtn = document.getElementById('variationBtn');
const loadingMsg = document.getElementById('loadingMsg');

// Editor Tools
const cropToggleBtn = document.getElementById('cropToggleBtn');
const applyCropBtn = document.getElementById('applyCropBtn');
const removeBgBtn = document.getElementById('removeBgBtn');
const scanFacesBtn = document.getElementById('scanFacesBtn');
const applyFiltersBtn = document.getElementById('applyFiltersBtn');

const brightRange = document.getElementById('brightRange');
const contRange = document.getElementById('contRange');
const brightVal = document.getElementById('brightVal');
const contVal = document.getElementById('contVal');

const faceTagsContainer = document.getElementById('faceTagsContainer');

let currentImageUrl = '';
let cropper = null;
let currentB64 = '';

// Helper: Convert URL to blob to File
async function urlToFile(url, filename = 'image.png') {
    const res = await fetch(url);
    const blob = await res.blob();
    return new File([blob], filename, { type: 'image/png' });
}

// 1. GENERATE
generateBtn.addEventListener('click', async () => {
    const prompt = promptInput.value.trim();
    if (!prompt) return;
    setLoadingState(true, 'Dreaming up your creation...');
    try {
        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail);
        displayImage(data.url);
    } catch (error) {
        alert("Error: " + error.message);
        setLoadingState(false);
    }
});

// 2. VARIATION
variationBtn.addEventListener('click', async () => {
    if (!currentImageUrl) return;
    setLoadingState(true, 'Creating magical variations...');
    try {
        const file = await urlToFile(currentImageUrl);
        const formData = new FormData();
        formData.append('image', file);
        const response = await fetch('/api/variation', { method: 'POST', body: formData });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail);
        displayImage(data.url);
    } catch (error) {
        alert("Error: " + error.message);
        setLoadingState(false);
    }
});

// 3. SLIDERS: Instant CSS Preview
function updateFilters() {
    resultImage.style.filter = `brightness(${brightRange.value}%) contrast(${contRange.value}%)`;
    brightVal.innerText = brightRange.value;
    contVal.innerText = contRange.value;
}
brightRange.addEventListener('input', updateFilters);
contRange.addEventListener('input', updateFilters);

// APPLY FILTERS TO CANVAS
applyFiltersBtn.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = resultImage.naturalWidth;
    canvas.height = resultImage.naturalHeight;
    const ctx = canvas.getContext('2d');
    
    // Convert percentage to decimal for native canvas filter
    ctx.filter = `brightness(${brightRange.value}%) contrast(${contRange.value}%)`;
    ctx.drawImage(resultImage, 0, 0);
    
    const b64 = canvas.toDataURL('image/png');
    displayImage(b64);
    
    // Reset sliders
    brightRange.value = 100; contRange.value = 100;
    updateFilters();
});

// 4. CROPPER
cropToggleBtn.addEventListener('click', () => {
    if (cropper) {
        cropper.destroy();
        cropper = null;
        applyCropBtn.classList.add('hidden');
        cropToggleBtn.innerText = '✂️ Crop';
    } else {
        cropper = new Cropper(resultImage, {
            viewMode: 1,
            autoCropArea: 0.8,
            background: false,
        });
        applyCropBtn.classList.remove('hidden');
        cropToggleBtn.innerText = '❌ Cancel Crop';
    }
});

applyCropBtn.addEventListener('click', () => {
    if (!cropper) return;
    const canvas = cropper.getCroppedCanvas();
    const b64 = canvas.toDataURL('image/png');
    cropper.destroy();
    cropper = null;
    applyCropBtn.classList.add('hidden');
    cropToggleBtn.innerText = '✂️ Crop';
    displayImage(b64);
});

// 5. REMOVE BACKGROUND
removeBgBtn.addEventListener('click', async () => {
    setLoadingState(true, 'Removing background with rembg...');
    faceTagsContainer.innerHTML = '';
    try {
        const file = await urlToFile(currentImageUrl);
        const fd = new FormData();
        fd.append('image', file);
        
        const response = await fetch('/api/remove_bg', { method: 'POST', body: fd });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail);
        displayImage(data.image);
    } catch (error) {
        alert("Error: " + error.message);
        setLoadingState(false);
    }
});

// 6. SCAN FACES
scanFacesBtn.addEventListener('click', async () => {
    setLoadingState(true, 'Scanning image expressions with GPT-4o...');
    faceTagsContainer.innerHTML = '';
    try {
        const file = await urlToFile(currentImageUrl);
        const fd = new FormData();
        fd.append('image', file);
        
        const response = await fetch('/api/detect_faces', { method: 'POST', body: fd });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail);
        
        renderFaceTags(data.faces);
        setLoadingState(false);
    } catch (error) {
        alert("Error: " + error.message);
        setLoadingState(false);
    }
});

function renderFaceTags(faces) {
    faceTagsContainer.innerHTML = '';
    if (!faces || faces.length === 0) {
        alert("No faces detected in this image!");
        return;
    }
    
    // We assume x_percent and y_percent are returned (0.0 - 1.0)
    for (const face of faces) {
        if (face.x_percent && face.y_percent) {
            const x = face.x_percent * 100;
            const y = face.y_percent * 100;
            
            const tag = document.createElement('div');
            tag.className = 'face-tag';
            tag.style.left = `${x}%`;
            tag.style.top = `${y}%`;
            // Estimated fixed box size for center coords
            tag.style.width = '20%';
            tag.style.height = '20%';
            
            tag.innerHTML = `<div class="face-tag-label">${face.expression || "Face"}</div>`;
            faceTagsContainer.appendChild(tag);
        }
    }
}

function displayImage(url) {
    currentImageUrl = url;
    resultImage.src = url;
    downloadBtn.href = url;
    resultSection.classList.remove('hidden');
    resultImage.style.filter = ''; // clear preview filter
    faceTagsContainer.innerHTML = ''; // clear tags on new image
    setLoadingState(false);
}

function setLoadingState(isLoading, msg = '') {
    if (isLoading) {
        loadingIndicator.classList.remove('hidden');
        generateBtn.disabled = true; variationBtn.disabled = true;
        removeBgBtn.disabled = true; scanFacesBtn.disabled = true;
        loadingMsg.innerText = msg;
    } else {
        loadingIndicator.classList.add('hidden');
        generateBtn.disabled = false; variationBtn.disabled = false;
        removeBgBtn.disabled = false; scanFacesBtn.disabled = false;
    }
}
