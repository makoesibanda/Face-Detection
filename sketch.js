// =============================
// GLOBAL VARIABLES
// =============================
// Grid cell dimensions
var w = 160;  // Width of each grid cell in pixels
var h = 120;  // Height of each grid cell in pixels
// Grid positioning
var startX = 200;  // X-coordinate where the grid begins on canvas
var startY = 10;   // Y-coordinate where the grid begins on canvas
// Webcam variables
var capture;        // Holds the webcam video stream
var snapshot;       // Stores the still image taken from webcam
var snapshotTaken = false;  // Flag to ensure only one snapshot is taken
// Processed image variables
var graySnapshot = null;    // Stores grayscale and brightened version of snapshot
var redChannelImg = null;    // Stores red channel of the image
var greenChannelImg = null;  // Stores green channel of the image
var blueChannelImg = null;   // Stores blue channel of the image
var redThreshImg = null;     // Stores thresholded red channel
var greenThreshImg = null;   // Stores thresholded green channel
var blueThreshImg = null;    // Stores thresholded blue channel
// Color space conversion variables
var hsvImage = null;         // Stores image converted to HSV color space
var ycbcrImage = null;       // Stores image converted to YCbCr color space
var hsvThreshImg = null;     // Stores thresholded HSV image
var ycbcrThreshImg = null;   // Stores thresholded YCbCr image
// Threshold control sliders
let redThresholdSlider, greenThresholdSlider, blueThresholdSlider;  // RGB channel sliders
let hsvThresholdSlider, ycbcrThresholdSlider;                      // Color space sliders
// Face detection variables
var detector;                // Face detector object
var classifier = objectdetect.frontalface;  // Frontal face classifier
var faces = [];              // Array to store detected faces
var faceMode = 0;            // Determines which face effect to apply
var maskImg;                 // Image for hacker mask effect
var snapshotCopy;            // Copy of snapshot for glitch effect
var glitchActive = false;    // Controls whether glitch effect is applied

// =============================
// PRELOAD FUNCTION
// =============================
// Loads assets before program execution
function preload() {
  maskImg = loadImage("assets/hacker.png");  // Load hacker mask image
}

// =============================
// SETUP FUNCTION
// =============================
// Initializes the canvas, webcam, and other components
function setup() {
  createCanvas(1200, 660);    // Create canvas with dimensions to fit grid and controls
  pixelDensity(1);           // Set pixel density for consistent pixel manipulation
  capture = createCapture(VIDEO);  // Start capturing video from webcam
  capture.size(w, h);        // Set webcam resolution to match grid cell size
  capture.hide();            // Hide default video element (we'll draw it ourselves)
  detector = new objectdetect.detector(w, h, 1.2, classifier);  // Initialize face detector
  setupSliders();            // Create threshold control sliders
}

// =============================
// DRAW FUNCTION
// =============================
// Main function that runs every frame to update and display the grid
function draw() {
  background(255);           // Fill background with white
  fill(0);                   // Set text color to black
  noStroke();                // Remove border from text
  textSize(10);              // Set text size for labels

  if (snapshotTaken) {       // If a snapshot has been taken
    // Display original snapshot in first grid cell (top-left)
    drawMirrored(snapshot, startX, startY, w, h);
    
    // Handle top-right cell (Hacker's Mode)
    if (glitchActive) {
      let glitched = applyGlitch(snapshotCopy);  // Apply glitch effect to snapshot
      drawMirrored(glitched, startX + 2 * w, startY, w, h);  // Display glitched image
    } else {
      drawMirrored(snapshotCopy, startX + 2 * w, startY, w, h);  // Display normal copy
    }
     
    // Display grayscale and brightened image in second cell (top-middle)
    if (graySnapshot) {
      drawMirrored(graySnapshot, startX + w, startY, w, h);
    }
    
    // Display RGB channel images in second row
    drawMirrored(redChannelImg, startX, startY + h, w, h);    // Red channel
    drawMirrored(greenChannelImg, startX + w, startY + h, w, h);  // Green channel
    drawMirrored(blueChannelImg, startX + 2 * w, startY + h, w, h);  // Blue channel
 
    // Apply thresholding to each RGB channel using slider values
    redThreshImg = applyThreshold(snapshot, redThresholdSlider.value(), 0);    // Red threshold
    greenThreshImg = applyThreshold(snapshot, greenThresholdSlider.value(), 1);  // Green threshold
    blueThreshImg = applyThreshold(snapshot, blueThresholdSlider.value(), 2);   // Blue threshold
    
    // Display thresholded RGB channels in third row
    drawMirrored(redThreshImg, startX, startY + 2 * h, w, h);      // Red thresholded
    drawMirrored(greenThreshImg, startX + w, startY + 2 * h, w, h);  // Green thresholded
    drawMirrored(blueThreshImg, startX + 2 * w, startY + 2 * h, w, h);  // Blue thresholded
 
    // Display original snapshot again in fourth row first cell
    drawMirrored(snapshot, startX, startY + 3 * h, w, h);
    
    // Display color space converted images in fourth row
    if (hsvImage) {
      drawMirrored(hsvImage, startX + w, startY + 3 * h, w, h);    // HSV image
    }
    if (ycbcrImage) {
      drawMirrored(ycbcrImage, startX + 2 * w, startY + 3 * h, w, h);  // YCbCr image
    }
    
    // Face detection and effects in fifth row
    let faceCellX = startX;        // X position of face detection cell
    let faceCellY = startY + 4 * h;  // Y position of face detection cell
    drawMirrored(snapshot, faceCellX, faceCellY, w, h);  // Display snapshot in face cell
 
    if (faces.length > 0) {        // If faces were detected
      let f = faces[0];            // Get first detected face (array: [x, y, w, h])
      
      // Constrain face coordinates to stay within image bounds
      let fx = constrain(f[0], 0, w - 1);    // X position of face
      let fy = constrain(f[1], 0, h - 1);    // Y position of face
      let fw = constrain(f[2], 1, w - fx);   // Width of face
      let fh = constrain(f[3], 1, h - fy);   // Height of face
      
      // Calculate mirrored position for natural webcam feel
      let mirroredX = faceCellX + w - fx - fw;  // Mirrored X position
      let mirroredY = faceCellY + fy;           // Y position (same as original)
      
      // Apply selected face effect based on faceMode
      if (faceMode === 1) {        // Grayscale face effect
        let cropped = snapshot.get(fx, fy, fw, fh);  // Crop face region
        let processed = toGrayAndBrighten(cropped);   // Convert to grayscale and brighten
        push();  // Save current drawing state
        translate(mirroredX + fw, mirroredY);        // Move to mirrored position
        scale(-1, 1);                               // Mirror horizontally
        image(processed, 0, 0, fw, fh);             // Draw processed face
        pop();   // Restore drawing state
      } 
      else if (faceMode === 2) {    // Blurred face effect
        let blurred = snapshot.get();                // Copy snapshot
        blurred.filter(BLUR, 12);                   // Apply strong blur
        let faceBlurred = createImage(fw, fh);       // Create image for blurred face
        faceBlurred.copy(blurred, fx, fy, fw, fh, 0, 0, fw, fh);  // Copy blurred region
        push();
        translate(mirroredX + fw, mirroredY);
        scale(-1, 1);
        image(faceBlurred, 0, 0, fw, fh);
        pop();
      } 
      else if (faceMode === 3) {    // Color-converted face effect
        let convertedFace = ycbcrImage.get(fx, fy, fw, fh);  // Get face from YCbCr image
        push();
        translate(mirroredX + fw, mirroredY);
        scale(-1, 1);
        image(convertedFace, 0, 0, fw, fh);
        pop();
      } 
      else if (faceMode === 4) {    // Pixelated face effect
        let fullPixelated = pixelateFace(snapshot, 8);  // Pixelate entire image
        let facePixelated = createImage(fw, fh);        // Create image for pixelated face
        facePixelated.copy(fullPixelated, fx, fy, fw, fh, 0, 0, fw, fh);  // Copy pixelated region
        push();
        translate(mirroredX + fw, mirroredY);
        scale(-1, 1);
        image(facePixelated, 0, 0, fw, fh);
        pop();
      }
      else if (faceMode === 5) {    // Hacker mask effect
        // Calculate position for top-right cell
        let mirroredX = startX + 2 * w + w - fx - fw;  // Mirrored X position
        let mirroredY = startY + fy;                   // Y position (same as original)
        
        // Scale mask slightly larger than face
        let maskW = fw * 1.5;
        let maskH = fh * 1.5;
        
        // Apply glitch effect to mask
        let maskCopy = maskImg.get();
        maskCopy = applyGlitch(maskCopy);
        
        // Draw the glitched mask
        push();
        translate(mirroredX + fw, mirroredY);
        scale(-1, 1);
        image(maskCopy, -(maskW - fw)/2, -(maskH - fh)/2, maskW, maskH);
        pop();
      }
      else {                        // Default: draw rectangle around face
        push();
        noFill();
        stroke(0, 0, 255);          // Blue rectangle
        strokeWeight(2);
        rect(mirroredX, mirroredY, fw, fh);
        pop();
      }
    }
    
    // Apply and display thresholded color space images in fifth row
    if (hsvImage) {
      hsvThreshImg = applyColorSpaceThreshold(hsvImage, hsvThresholdSlider.value(), "HSV");
      drawMirrored(hsvThreshImg, startX + w, startY + 4 * h, w, h);  // HSV thresholded
    }
    if (ycbcrImage) {
      ycbcrThreshImg = applyColorSpaceThreshold(ycbcrImage, ycbcrThresholdSlider.value(), "YCbCr");
      drawMirrored(ycbcrThreshImg, startX + 2 * w, startY + 4 * h, w, h);  // YCbCr thresholded
    }
  } 
  else {                          // If no snapshot has been taken yet
    drawMirrored(capture, startX, startY, w, h);  // Display live webcam feed
  }
  
  // Draw grid lines to organize the display
  stroke(0);                      // Black lines
  noFill();
  for (let col = 0; col < 3; col++) {     // Loop through columns
    for (let row = 0; row < 5; row++) {   // Loop through rows
      rect(startX + col * w, startY + row * h, w, h);  // Draw each cell
    }
  }
  
  // Draw labels for each grid cell
  drawLabel("Webcam Image", startX, startY, w, h);
  drawLabel("Gray +20% bright", startX + w, startY, w, h);
  drawLabel("Hacker's Mode (5)", startX + 2 * w, startY, w, h);
  drawLabel("Red Channel", startX, startY + h, w, h);
  drawLabel("Green Channel", startX + w, startY + h, w, h);
  drawLabel("Blue Channel", startX + 2 * w, startY + h, w, h);
  drawLabel("Red Thresholded", startX, startY + 2 * h, w, h);
  drawLabel("Green Thresholded", startX + w, startY + 2 * h, w, h);
  drawLabel("Blue Thresholded", startX + 2 * w, startY + 2 * h, w, h);
  drawLabel("Webcam Image", startX, startY + 3 * h, w, h);
  drawLabel("HSV", startX + w, startY + 3 * h, w, h);
  drawLabel("YCbCr", startX + 2 * w, startY + 3 * h, w, h);
  drawLabel("Face Detection", startX, startY + 4 * h, w, h);
  drawLabel("HSV Thresholded", startX + w, startY + 4 * h, w, h);
  drawLabel("YCbCr Thresholded", startX + 2 * w, startY + 4 * h, w, h);
  
  drawSliders();  // Draw threshold control sliders
  drawControls();  // Draw keyboard control instructions
}

// =============================
// HELPER FUNCTIONS
// =============================
// Draw image with horizontal mirroring for natural webcam feel
function drawMirrored(img, x, y, w, h) {
  push();                  // Save current drawing state
  translate(x + w, y);     // Move to right edge of cell
  scale(-1, 1);            // Flip horizontally
  image(img, 0, 0, w, h); // Draw the image
  pop();                   // Restore drawing state
}

// Draw label with semi-transparent background for better readability
function drawLabel(label, x, y, w, h) {
  textSize(12);            // Set text size
  fill(255);               // White text
  noStroke();
  fill(0, 150);            // Semi-transparent black background
  rect(x, y + h - 20, w, 20);  // Draw background rectangle
  fill(255);               // White text again
  textAlign(CENTER, CENTER);
  text(label, x + w / 2, y + h - 10);  // Center text in rectangle
}

// Setup threshold control sliders for RGB channels and color spaces
function setupSliders() {
  let sliderX = 10;         // X position for sliders
  let sliderY = 50;         // Y position for first slider
  let spacing = 50;         // Vertical space between sliders
  let sliderWidth = 200;    // Width of each slider
  
  // Create sliders for RGB channels
  redThresholdSlider = createSlider(0, 255, 128);  // Red threshold slider
  redThresholdSlider.position(sliderX, sliderY);
  
  greenThresholdSlider = createSlider(0, 255, 128);  // Green threshold slider
  greenThresholdSlider.position(sliderX, sliderY + spacing);
  
  blueThresholdSlider = createSlider(0, 255, 128);  // Blue threshold slider
  blueThresholdSlider.position(sliderX, sliderY + spacing * 2);
  
  // Create sliders for color spaces
  hsvThresholdSlider = createSlider(0, 255, 128);  // HSV threshold slider
  hsvThresholdSlider.position(sliderX, sliderY + spacing * 3);
  
  ycbcrThresholdSlider = createSlider(0, 255, 128);  // YCbCr threshold slider
  ycbcrThresholdSlider.position(sliderX, sliderY + spacing * 4);
}

// Draw slider labels and current values
function drawSliders() {
  textSize(12);            // Set text size
  fill(0);                 // Black text
  noStroke();
  textAlign(CENTER, BOTTOM);
  
  // Draw label and value for each slider
  text("Red Threshold: " + redThresholdSlider.value(), 
       redThresholdSlider.x + redThresholdSlider.width / 2, 
       redThresholdSlider.y - 5);
  
  text("Green Threshold: " + greenThresholdSlider.value(), 
       greenThresholdSlider.x + greenThresholdSlider.width / 2, 
       greenThresholdSlider.y - 5);
  
  text("Blue Threshold: " + blueThresholdSlider.value(), 
       blueThresholdSlider.x + blueThresholdSlider.width / 2, 
       blueThresholdSlider.y - 5);
  
  text("HSV Threshold: " + hsvThresholdSlider.value(), 
       hsvThresholdSlider.x + hsvThresholdSlider.width / 2, 
       hsvThresholdSlider.y - 5);
  
  text("YCbCr Threshold: " + ycbcrThresholdSlider.value(), 
       ycbcrThresholdSlider.x + ycbcrThresholdSlider.width / 2, 
       ycbcrThresholdSlider.y - 5);
}

// =============================
// CONTROLS DISPLAY
// =============================
// Draw keyboard control instructions below the sliders
function drawControls() {
  textSize(12);            // Set text size
  fill(0);                 // Black text
  noStroke();
  textAlign(LEFT, TOP);    // Align text to the left
  
  // Position controls below the sliders
  let controlX = 10;       // X position for controls (same as sliders)
  let controlY = 320;      // Y position for controls (below sliders)
  let lineHeight = 20;     // Vertical space between control lines
  
  // Draw control instructions
  text("CONTROLS:", controlX, controlY);
  text("SPACE: Take snapshot", controlX, controlY + lineHeight);
  text("0: Face detection", controlX, controlY + lineHeight * 2);
  text("1: Grayscale", controlX, controlY + lineHeight * 3);
  text("2: Blur", controlX, controlY + lineHeight * 4);
  text("3: Color Convert", controlX, controlY + lineHeight * 5);
  text("4: Pixelate", controlX, controlY + lineHeight * 6);
  text("5: Hacker Mask", controlX, controlY + lineHeight * 7);
}

// =============================
// KEYBOARD CONTROLS
// =============================
// Handle keyboard input for snapshot and face effects
function keyPressed() {
  // Take snapshot with spacebar (if not already taken)
  if (key === ' ' && !snapshotTaken) {
    snapshot = capture.get();           // Capture current frame
    snapshot.resize(w, h);             // Resize to fit grid cell
    snapshotTaken = true;               // Mark snapshot as taken
    capture.remove();                   // Stop webcam feed
    graySnapshot = toGrayAndBrighten(snapshot);  // Create grayscale version
    generateColorChannels(snapshot);    // Split into RGB channels
    hsvImage = convertToHSV(snapshot);  // Convert to HSV color space
    ycbcrImage = convertToYCbCr(snapshot);  // Convert to YCbCr color space
    faces = detector.detect(snapshot.canvas);  // Detect faces in snapshot
    snapshotCopy = snapshot.get();      // Create independent copy for glitch effect
  }
  
  // Face effect selection with number keys
  if (key === '1') faceMode = 1;       // Grayscale face effect
  if (key === '2') faceMode = 2;       // Blurred face effect
  if (key === '0') faceMode = 0;       // Rectangle only (no effect)
  if (key === '3') faceMode = 3;       // Color-converted face effect
  if (key === '4') faceMode = 4;       // Pixelated face effect
  if (key === '5') {                   // Hacker mask effect
    faceMode = 5;
    glitchActive = true;               // Activate glitch effect
  } else {
    glitchActive = false;              // Deactivate glitch for other effects
  }
}

// =============================
// IMAGE PROCESSING FUNCTIONS
// =============================
// Convert image to grayscale and increase brightness by 40
// This function performs both operations in a single loop for efficiency
function toGrayAndBrighten(img) {
  let resultImg = createImage(img.width, img.height);  // Create output image
  img.loadPixels();          // Load pixel data from input image
  resultImg.loadPixels();    // Load pixel data for output image
  
  // Process each pixel in the image
  for (let i = 0; i < img.pixels.length; i += 4) {
    let r = img.pixels[i];     // Red value
    let g = img.pixels[i + 1]; // Green value
    let b = img.pixels[i + 2]; // Blue value
    
    // Calculate grayscale value using luminance formula
    // This formula weights green more heavily as human eyes are more sensitive to it
    let gray = 0.299 * r + 0.587 * g + 0.114 * b;
    
    // Increase brightness by 40, but clamp at 255 to prevent overflow
    gray = min(255, gray + 40);
    
    // Set all RGB channels to the grayscale value
    resultImg.pixels[i] = gray;     // Red channel
    resultImg.pixels[i + 1] = gray; // Green channel
    resultImg.pixels[i + 2] = gray; // Blue channel
    resultImg.pixels[i + 3] = 255; // Alpha channel (fully opaque)
  }
  
  resultImg.updatePixels();  // Apply changes to output image
  return resultImg;          // Return processed image
}

// Generate separate RGB channel images from the original image
// This helps visualize how each color channel contributes to the image
function generateColorChannels(img) {
  // Create empty images for each channel
  redChannelImg = createImage(img.width, img.height);
  greenChannelImg = createImage(img.width, img.height);
  blueChannelImg = createImage(img.width, img.height);
  
  img.loadPixels();
  redChannelImg.loadPixels();
  greenChannelImg.loadPixels();
  blueChannelImg.loadPixels();
  
  // Process each pixel to extract color channels
  for (let i = 0; i < img.pixels.length; i += 4) {
    let r = img.pixels[i];     // Red value
    let g = img.pixels[i + 1]; // Green value
    let b = img.pixels[i + 2]; // Blue value
    let a = img.pixels[i + 3]; // Alpha value
    
    // Create red channel image (set green and blue to 0)
    redChannelImg.pixels[i] = r;
    redChannelImg.pixels[i + 1] = 0;
    redChannelImg.pixels[i + 2] = 0;
    redChannelImg.pixels[i + 3] = a;
    
    // Create green channel image (set red and blue to 0)
    greenChannelImg.pixels[i] = 0;
    greenChannelImg.pixels[i + 1] = g;
    greenChannelImg.pixels[i + 2] = 0;
    greenChannelImg.pixels[i + 3] = a;
    
    // Create blue channel image (set red and green to 0)
    blueChannelImg.pixels[i] = 0;
    blueChannelImg.pixels[i + 1] = 0;
    blueChannelImg.pixels[i + 2] = b;
    blueChannelImg.pixels[i + 3] = a;
  }
  
  // Update all channel images with new pixel data
  redChannelImg.updatePixels();
  greenChannelImg.updatePixels();
  blueChannelImg.updatePixels();
}

// Apply threshold to a specific color channel (R, G, or B)
// Pixels above the threshold become white, below become black
function applyThreshold(img, thresholdValue, channel) {
  let result = createImage(img.width, img.height);  // Create output image
  img.loadPixels();      // Load pixel data from input image
  result.loadPixels();   // Load pixel data for output image
  
  // Process each pixel
  for (let i = 0; i < img.pixels.length; i += 4) {
    // Get value from specified channel (0=R, 1=G, 2=B)
    let val = img.pixels[i + channel];
    
    // Apply threshold: if value >= threshold, set to white (255), else black (0)
    let binary = val >= thresholdValue ? 255 : 0;
    
    // Set only the selected channel to the binary value
    result.pixels[i] = (channel === 0) ? binary : 0;     // Red channel
    result.pixels[i + 1] = (channel === 1) ? binary : 0; // Green channel
    result.pixels[i + 2] = (channel === 2) ? binary : 0; // Blue channel
    result.pixels[i + 3] = 255;                          // Alpha channel
  }
  
  result.updatePixels();  // Apply changes to output image
  return result;          // Return thresholded image
}

// Convert RGB image to HSV color space
// HSV separates color information (Hue, Saturation) from brightness (Value)
function convertToHSV(img) {
  let result = createImage(img.width, img.height);  // Create output image
  img.loadPixels();      // Load pixel data from input image
  result.loadPixels();   // Load pixel data for output image
  
  // Process each pixel
  for (let i = 0; i < img.pixels.length; i += 4) {
    // Normalize RGB values to [0,1] range
    let r = img.pixels[i] / 255;
    let g = img.pixels[i + 1] / 255;
    let b = img.pixels[i + 2] / 255;
    
    // Find maximum and minimum values among RGB channels
    let max = Math.max(r, g, b);
    let min = Math.min(r, g, b);
    let delta = max - min;  // Difference between max and min
    
    // Calculate hue (color information)
    let hVal = 0;
    if (delta !== 0) {  // If color is not grayscale
      if (max === r) {
        hVal = ((g - b) / delta) % 6;
      } else if (max === g) {
        hVal = (b - r) / delta + 2;
      } else {  // max === b
        hVal = (r - g) / delta + 4;
      }
      hVal *= 60;        // Convert to degrees
      if (hVal < 0) hVal += 360;  // Ensure hue is positive
    }
    
    // Calculate saturation (color intensity)
    let sVal = (max === 0) ? 0 : delta / max;
    
    // Value is simply the maximum RGB value (brightness)
    let vVal = max;
    
    // Map HSV values to RGB channels for display purposes
    // This allows us to visualize the HSV components
    result.pixels[i] = (hVal / 360) * 255;     // Map hue to red channel
    result.pixels[i + 1] = sVal * 255;          // Map saturation to green channel
    result.pixels[i + 2] = vVal * 255;          // Map value to blue channel
    result.pixels[i + 3] = 255;                 // Alpha channel
  }
  
  result.updatePixels();  // Apply changes to output image
  return result;          // Return HSV image (stored as RGB)
}

// Convert RGB image to YCbCr color space
// YCbCr separates luminance (Y) from chrominance (Cb, Cr)
function convertToYCbCr(img) {
  let result = createImage(img.width, img.height);  // Create output image
  img.loadPixels();      // Load pixel data from input image
  result.loadPixels();   // Load pixel data for output image
  
  // Process each pixel
  for (let i = 0; i < img.pixels.length; i += 4) {
    let r = img.pixels[i];     // Red value
    let g = img.pixels[i + 1]; // Green value
    let b = img.pixels[i + 2]; // Blue value
    
    // Calculate Y (luminance/brightness) using standard formula
    let y = 0.299 * r + 0.587 * g + 0.114 * b;
    
    // Calculate Cb (blue-difference chrominance)
    let cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    
    // Calculate Cr (red-difference chrominance)
    let cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    
    // Store YCbCr values in RGB channels for display
    result.pixels[i] = y;     // Store Y in red channel
    result.pixels[i + 1] = cb; // Store Cb in green channel
    result.pixels[i + 2] = cr; // Store Cr in blue channel
    result.pixels[i + 3] = 255; // Alpha channel
  }
  
  result.updatePixels();  // Apply changes to output image
  return result;          // Return YCbCr image (stored as RGB)
}

// Apply threshold to HSV or YCbCr images
// For HSV, uses V (value/brightness) channel; for YCbCr, uses Y (luminance) channel
function applyColorSpaceThreshold(colorImg, thresholdValue, mode) {
  let result = createImage(colorImg.width, colorImg.height);  // Create output image
  colorImg.loadPixels();  // Load pixel data from input image
  result.loadPixels();   // Load pixel data for output image
  
  // Process each pixel
  for (let i = 0; i < colorImg.pixels.length; i += 4) {
    // Select appropriate channel based on color space
    // For HSV, use V (value) channel (stored in blue channel)
    // For YCbCr, use Y (luminance) channel (stored in red channel)
    let val = (mode === "HSV") ? colorImg.pixels[i + 2] : colorImg.pixels[i];
    
    if (val >= thresholdValue) {  // If value is above threshold
      // Keep original pixel color
      result.pixels[i] = colorImg.pixels[i];
      result.pixels[i + 1] = colorImg.pixels[i + 1];
      result.pixels[i + 2] = colorImg.pixels[i + 2];
    } else {  // If value is below threshold
      // Set pixel to black
      result.pixels[i] = 0;
      result.pixels[i + 1] = 0;
      result.pixels[i + 2] = 0;
    }
    result.pixels[i + 3] = 255;  // Alpha channel
  }
  
  result.updatePixels();  // Apply changes to output image
  return result;          // Return thresholded image
}

// Pixelate face for privacy filter
// Divides image into blocks and fills each block with average grayscale value
function pixelateFace(img, blockSize) {
  let result = createImage(img.width, img.height);  // Create output image
  img.loadPixels();      // Load pixel data from input image
  result.loadPixels();   // Load pixel data for output image
  
  // Process image in blocks
  for (let y = 0; y < img.height; y += blockSize) {      // Loop through rows in blocks
    for (let x = 0; x < img.width; x += blockSize) {    // Loop through columns in blocks
      let sum = 0;      // Sum of grayscale values in block
      let count = 0;    // Number of pixels in block
      
      // Calculate average grayscale for all pixels in the block
      for (let by = 0; by < blockSize; by++) {           // Loop through block rows
        for (let bx = 0; bx < blockSize; bx++) {       // Loop through block columns
          let px = x + bx;  // Pixel x position
          let py = y + by;  // Pixel y position
          
          if (px < img.width && py < img.height) {      // Check if pixel is within bounds
            let idx = 4 * (px + py * img.width);        // Calculate pixel index
            let r = img.pixels[idx];                    // Red value
            let g = img.pixels[idx + 1];                // Green value
            let b = img.pixels[idx + 2];                // Blue value
            
            // Convert pixel to grayscale using luminance formula
            let gray = 0.299 * r + 0.587 * g + 0.114 * b;
            sum += gray;  // Add to sum
            count++;      // Increment pixel count
          }
        }
      }
      
      let aveGray = sum / count;  // Calculate average grayscale for block
      
      // Fill entire block with average grayscale value
      for (let by = 0; by < blockSize; by++) {         // Loop through block rows
        for (let bx = 0; bx < blockSize; bx++) {       // Loop through block columns
          let px = x + bx;  // Pixel x position
          let py = y + by;  // Pixel y position
          
          if (px < img.width && py < img.height) {     // Check if pixel is within bounds
            let idx = 4 * (px + py * img.width);       // Calculate pixel index
            result.pixels[idx] = aveGray;              // Set red channel
            result.pixels[idx + 1] = aveGray;          // Set green channel
            result.pixels[idx + 2] = aveGray;          // Set blue channel
            result.pixels[idx + 3] = 255;              // Set alpha channel
          }
        }
      }
    }
  }
  
  result.updatePixels();  // Apply changes to output image
  return result;          // Return pixelated image
}

// Apply glitch effect to image for hacker mask
// Creates random color stripes and shifts for a digital distortion effect
function applyGlitch(img) {
  let result = img.get();      // Create copy of input image
  result.loadPixels();         // Load pixel data
  let w = img.width;           // Image width
  let h = img.height;          // Image height
  
  // Glitch parameters
  let numStripes = 8;          // Number of glitch stripes
  let maxShift = 25;           // Maximum pixel shift for each channel
  let noiseAmount = 0.5;       // Amount of random noise
  let maxStripeHeight = 1;     // Maximum height of each stripe
  
  // Create glitch stripes
  for (let i = 0; i < numStripes; i++) {
    let yStart = int(random(h));              // Random starting Y position
    let stripeHeight = int(random(2, maxStripeHeight));  // Random stripe height
    
    // Random shift values for each color channel
    let xShiftR = int(random(-maxShift, maxShift));  // Red channel shift
    let xShiftG = int(random(-maxShift, maxShift));  // Green channel shift
    let xShiftB = int(random(-maxShift, maxShift));  // Blue channel shift
    
    // Random color for the stripe (0=red, 1=green, 2=blue)
    let stripeColor = int(random(3));
    
    // Apply stripe to image
    for (let y = yStart; y < min(yStart + stripeHeight, h); y++) {
      for (let x = 0; x < w; x++) {
        let idx = 4 * (x + y * w);  // Calculate pixel index
        
        // Apply color stripe
        if (stripeColor === 0) {     // Red stripe
          result.pixels[idx] = 255;
          result.pixels[idx + 1] = 0;
          result.pixels[idx + 2] = 0;
        } else if (stripeColor === 1) {  // Green stripe
          result.pixels[idx] = 0;
          result.pixels[idx + 1] = 255;
          result.pixels[idx + 2] = 0;
        } else {                      // Blue stripe
          result.pixels[idx] = 0;
          result.pixels[idx + 1] = 0;
          result.pixels[idx + 2] = 255;
        }
        
        // Add random noise
        if (random() < noiseAmount) {
          result.pixels[idx] = random(255);      // Random red
          result.pixels[idx + 1] = random(255);  // Random green
          result.pixels[idx + 2] = random(255);  // Random blue
        }
      }
    }
  }
  
  result.updatePixels();  // Apply changes to image
  return result;          // Return glitched image
}


/*
=============================
COMMENTARY
=============================

Image Thresholding Findings:
When applying thresholding to different RGB channels, I observed distinct results due to how color information is distributed across channels. 
The red channel often highlights areas with warm tones (skin, wood), while the green channel shows better contrast for natural elements like 
foliage. The blue channel tends to be noisier in low-light conditions as digital sensors are less sensitive to blue light. 
This is because different color channels capture different aspects of the image, and the distribution of color information varies across channels.
For instance, in portraits, the red channel typically provides the best contrast for facial features, while the blue channel often contains
more sensor noise.

Problems Faced and Solutions:
One significant challenge was implementing the hacker mask effect in the correct grid cell. Initially, the mask appeared in the face detection 
cell instead of the top-right cell. I solved this by carefully calculating the position coordinates specifically for the top-right cell when 
faceMode equals 5, ensuring the mask overlay appeared in the intended location. Another challenge was ensuring the glitch effect applied to both 
the snapshot and the mask without affecting performance. I optimized this by creating separate copies of the images before applying effects and 
using efficient pixel manipulation algorithms. Additionally, implementing the pixelation effect required careful handling of block boundaries 
to prevent artifacts, which I resolved by adding proper bounds checking.

Project Completion:
I successfully completed all core requirements of the project. The application handles webcam capture, image processing, and face detection 
as specified. The grid layout displays all required image manipulations, and the interactive controls work as intended. If I had more time, 
I would implement additional color spaces like Lab to improve segmentation accuracy and optimize the face detection algorithm for better 
performance under different lighting conditions. I would also add more customization options for the glitch effect to enhance the extension.

Extension - Hacker Mask with Glitch Effect:
My extension implements a creative privacy filter that overlays a hacker mask on the detected face in the top-right grid cell when pressing '5'. 
This is unique because it combines multiple image processing techniques: face detection, image overlay, and digital distortion effects. 
The glitch effect creates random color stripes and noise to simulate digital interference, adding a creative layer to the privacy-enhancing 
filters.

The implementation involved several technical challenges. First, I had to ensure the mask was properly positioned and scaled to match the 
detected face dimensions. This required calculating the face boundaries and adjusting the mask size accordingly. Second, implementing the 
glitch effect required manipulating pixel data directly to create the digital distortion appearance. I achieved this by generating random 
color stripes and adding noise to simulate signal interference.

What makes this extension particularly unique is its combination of privacy enhancement with artistic expression. While traditional privacy 
filters simply blur or pixelate faces, this approach creates a visually striking effect that not only protects privacy but also makes a 
statement about digital identity and surveillance. The glitch effect adds an element of digital artistry that transforms a technical requirement 
into an aesthetic feature, demonstrating how image processing can be both functional and expressive.

*/