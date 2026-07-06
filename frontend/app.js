// PhysioTrack AI - Core Frontend Logic

// App State
let currentState = {
    role: 'patient', // 'patient' or 'therapist'
    currentUser: { name: 'John Doe', email: 'john.doe@email.com' },
    targetReps: 10,
    completedReps: 0,
    fullCircles: 0,
    partialCircles: 0,
    sessionAccuracy: 0,
    accuraciesList: [],
    sessionSeconds: 0,
    timerInterval: null,
    voiceEnabled: true,
    selectedArm: 'right', // 'left' or 'right'
    selectedDirection: 'clockwise', // 'clockwise' or 'anticlockwise'
    audioMuted: false,
    
    // AI Tracking State
    poseTrackingActive: false,
    accumulatedAngle: { left: 0, right: 0 },
    lastAngle: { left: null, right: null },
    expectedForearmRadius: { left: null, right: null },
    isCalibrated: false,
    isSimulationMode: false,
    simAngle: 0,
    detectedDirection: { left: 'pending', right: 'pending' },
    notifiedHalf: { left: false, right: false }
};

// DOM Elements
let videoElement, canvasElement, canvasCtx;
let cameraInstance = null;
let poseInstance = null;

// Speech Synthesis Helper
function speak(text) {
    if (!currentState.voiceEnabled || currentState.audioMuted) return;
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (synth.speaking) synth.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.pitch = 1.05;
    
    // Find a nice natural English voice if possible
    const voices = synth.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google'));
    if (englishVoice) utterance.voice = englishVoice;
    
    synth.speak(utterance);
}

// Navigation Function
function navigateTo(screenId) {
    // Hide all screens
    document.querySelectorAll('.app-screen').forEach(screen => {
        screen.classList.remove('active');
        screen.classList.add('hidden');
    });
    
    // Show selected screen
    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
        targetScreen.classList.remove('hidden');
        // Simple trick to trigger CSS entry animations
        setTimeout(() => targetScreen.classList.add('active'), 50);
    }
    
    // Stop camera tracking if navigating away from the camera screen
    if (screenId !== 'screen-camera-active' && currentState.poseTrackingActive) {
        stopCameraTracking();
    }
    
    // Load screen-specific setup
    if (screenId === 'screen-patient-dashboard') {
        renderDashboardStats();
    }
}

// Auth Role Switch
function switchAuthRole(role) {
    currentState.role = role;
    document.getElementById('tab-patient').classList.toggle('active', role === 'patient');
    document.getElementById('tab-therapist').classList.toggle('active', role === 'therapist');
    
    // Set default credentials for demo convenience
    const emailInput = document.getElementById('login-email');
    if (role === 'patient') {
        emailInput.value = 'john.doe@email.com';
        currentState.currentUser = { name: 'John Doe', email: 'john.doe@email.com' };
    } else {
        emailInput.value = 'emily.carter@physio.com';
        currentState.currentUser = { name: 'Dr. Emily Carter, PT', email: 'emily.carter@physio.com' };
    }
}

// Handle Login Form
function handleLogin(event) {
    event.preventDefault();
    speak("Welcome to Physiotrack A.I.");
    if (currentState.role === 'patient') {
        navigateTo('screen-patient-dashboard');
    } else {
        navigateTo('screen-therapist-dashboard');
    }
}

// Handle Logout
function logout() {
    speak("Logged out");
    navigateTo('screen-login');
}

// Adjust Target Reps
function adjustReps(val) {
    currentState.targetReps = Math.max(1, Math.min(50, currentState.targetReps + val));
    document.getElementById('reps-counter-value').textContent = currentState.targetReps;
}

// Render Dashboard
function renderDashboardStats() {
    // Update daily ring progress offset
    const progressFill = document.getElementById('dashboard-progress-ring');
    const percentText = document.getElementById('dashboard-percent-text');
    
    // Set mock values
    const currentCompleted = 42;
    const target = 70;
    const percentage = Math.round((currentCompleted / target) * 100);
    
    // Stroke dash-array for r=40 is 2 * PI * 40 = 251.2
    const offset = 251.2 - (percentage / 100) * 251.2;
    progressFill.style.strokeDashoffset = offset;
    percentText.textContent = `${percentage}%`;
}

// Initialize Active Camera Session
function startExerciseSession() {
    // Read selections
    const armRadio = document.querySelector('input[name="exercise-arm"]:checked');
    currentState.selectedArm = armRadio ? armRadio.value : 'auto';
    
    const dirRadio = document.querySelector('input[name="exercise-dir"]:checked');
    currentState.selectedDirection = dirRadio ? dirRadio.value : 'auto';
    
    currentState.voiceEnabled = document.getElementById('voice-assistant-toggle').checked;
    
    currentState.completedReps = 0;
    currentState.fullCircles = 0;
    currentState.partialCircles = 0;
    currentState.accuraciesList = [];
    currentState.sessionAccuracy = 0;
    currentState.sessionSeconds = 0;
    currentState.isCalibrated = false;
    currentState.accumulatedAngle = { left: 0, right: 0 };
    currentState.lastAngle = { left: null, right: null };
    currentState.detectedDirection = { left: 'pending', right: 'pending' };
    currentState.notifiedHalf = { left: false, right: false };
    
    navigateTo('screen-camera-active');
    
    // UI resets
    document.getElementById('live-reps').textContent = `0/${currentState.targetReps}`;
    document.getElementById('live-accuracy').textContent = '--';
    document.getElementById('live-angle').textContent = '0°';
    document.getElementById('live-session-progress-bar').style.width = '0%';
    
    // Setup camera video elements
    videoElement = document.getElementById('webcam-feed');
    canvasElement = document.getElementById('camera-overlay-canvas');
    canvasCtx = canvasElement.getContext('2d');
    
    // Open Camera stream
    initMediaPipePose();
}

// Initialize MediaPipe Pose Model
function initMediaPipePose() {
    document.getElementById('ai-loading-mask').style.opacity = '1';
    document.getElementById('ai-loading-mask').style.pointerEvents = 'all';
    document.getElementById('pose-alignment-helper').style.display = 'none';
    
    currentState.poseTrackingActive = true;
    
    // Initialize MediaPipe Pose constructor
    poseInstance = new Pose({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
    });
    
    poseInstance.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        smoothSegmentation: false,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.6
    });
    
    poseInstance.onResults(onPoseResults);
    
    // Open webcam feed
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
        .then(stream => {
            videoElement.srcObject = stream;
            
            // Start MediaPipe Camera utility
            cameraInstance = new Camera(videoElement, {
                onFrame: async () => {
                    if (currentState.poseTrackingActive && !currentState.isSimulationMode) {
                        await poseInstance.send({ image: videoElement });
                    }
                },
                width: 640,
                height: 480
            });
            cameraInstance.start()
                .then(() => {
                    // Hide loading mask
                    document.getElementById('ai-loading-mask').style.opacity = '0';
                    document.getElementById('ai-loading-mask').style.pointerEvents = 'none';
                    document.getElementById('pose-alignment-helper').style.display = 'flex';
                    
                    // Voice prompt initial guidelines
                    speak("Pose detector online. Please stand back to align your arm.");
                    startTimer();
                });
        })
        .catch(err => {
            console.warn("Webcam access rejected, switching to Interactive Simulation Sandbox Mode:", err);
            startSimulatorSandbox();
        });
}

// Fallback Simulator Sandbox Mode (For restricted platforms or lack of webcams)
function startSimulatorSandbox() {
    currentState.isSimulationMode = true;
    
    // Hide loading screen
    document.getElementById('ai-loading-mask').style.opacity = '0';
    document.getElementById('ai-loading-mask').style.pointerEvents = 'none';
    
    speak("Webcam not detected. Initializing Virtual Simulator Sandbox.");
    startTimer();
    
    // Run loop to render simulated arm movements
    let lastSimTime = Date.now();
    
    function runSimLoop() {
        if (!currentState.poseTrackingActive || !currentState.isSimulationMode) return;
        
        const now = Date.now();
        const dt = (now - lastSimTime) / 1000.0;
        lastSimTime = now;
        
        // Circular speed (clockwise vs anticlockwise)
        const directionSign = currentState.selectedDirection === 'clockwise' ? 1 : -1;
        currentState.simAngle += directionSign * 60 * dt; // 60 degrees per second
        
        if (currentState.simAngle >= 360) currentState.simAngle -= 360;
        if (currentState.simAngle < 0) currentState.simAngle += 360;
        
        renderSimulatedJoints(currentState.simAngle);
        requestAnimationFrame(runSimLoop);
    }
    
    requestAnimationFrame(runSimLoop);
}

// Render Simulator Skeleton Joints
function renderSimulatedJoints(angle) {
    const width = canvasElement.width = canvasElement.offsetWidth || 640;
    const height = canvasElement.height = canvasElement.offsetHeight || 480;
    
    canvasCtx.clearRect(0, 0, width, height);
    
    // Draw solid dark gray backdrop
    canvasCtx.fillStyle = '#0F172A';
    canvasCtx.fillRect(0, 0, width, height);
    
    // Joint positions: Center pivot is Elbow, shoulder is fixed anchor
    const elbow = { x: width * 0.5, y: height * 0.5 };
    const shoulder = { x: width * 0.5, y: height * 0.25 };
    
    // Wrist rotates around elbow
    const forearmLength = height * 0.22;
    const rad = angle * (Math.PI / 180);
    const wrist = {
        x: elbow.x + forearmLength * Math.cos(rad),
        y: elbow.y + forearmLength * Math.sin(rad)
    };
    
    // Track Quadrants/Rep Counting using the simulated angles
    trackAngleMovement(angle, forearmLength, forearmLength, 'right');
    
    // Draw Guides & Overlay Skeletons
    drawArmGuides(canvasCtx, shoulder, elbow, wrist, forearmLength, 100);
}

// Process Live MediaPipe Pose keypoints
function onPoseResults(results) {
    if (!results.poseLandmarks) return;
    
    const width = canvasElement.width = canvasElement.offsetWidth || 640;
    const height = canvasElement.height = canvasElement.offsetHeight || 480;
    
    canvasCtx.clearRect(0, 0, width, height);
    
    // Mirror image drawing for webcam
    canvasCtx.save();
    canvasCtx.translate(width, 0);
    canvasCtx.scale(-1, 1);
    canvasCtx.drawImage(results.image, 0, 0, width, height);
    canvasCtx.restore();
    
    let armsToProcess = [];
    if (currentState.selectedArm === 'both') {
        armsToProcess = ['left', 'right'];
    } else if (currentState.selectedArm === 'auto') {
        // Auto-detect based on wrist vertical position relative to shoulder (active arm is usually raised)
        const leftW = results.poseLandmarks[15];
        const rightW = results.poseLandmarks[16];
        const leftS = results.poseLandmarks[11];
        const rightS = results.poseLandmarks[12];
        if (leftW && rightW && leftS && rightS) {
            const leftDist = leftS.y - leftW.y;
            const rightDist = rightS.y - rightW.y;
            armsToProcess = leftDist > rightDist ? ['left'] : ['right'];
        } else {
            armsToProcess = ['right'];
        }
    } else {
        armsToProcess = [currentState.selectedArm];
    }
    
    armsToProcess.forEach(armSide => {
        const armIdx = armSide === 'right' ? { s: 12, e: 14, w: 16 } : { s: 11, e: 13, w: 15 };
        const shoulderLm = results.poseLandmarks[armIdx.s];
        const elbowLm = results.poseLandmarks[armIdx.e];
        const wristLm = results.poseLandmarks[armIdx.w];
        
        if (shoulderLm && elbowLm && wristLm) {
            // Map to Canvas pixels
            const shoulder = { x: (1 - shoulderLm.x) * width, y: shoulderLm.y * height };
            const elbow = { x: (1 - elbowLm.x) * width, y: elbowLm.y * height };
            const wrist = { x: (1 - wristLm.x) * width, y: wristLm.y * height };
            
            // Forearm calculations
            const dx = wrist.x - elbow.x;
            const dy = wrist.y - elbow.y;
            const currentLength = Math.sqrt(dx*dx + dy*dy);
            
            // Calibration
            if (currentState.expectedForearmRadius[armSide] === null) {
                currentState.expectedForearmRadius[armSide] = currentLength;
            }
            if (!currentState.isCalibrated) {
                currentState.isCalibrated = true;
                document.getElementById('pose-alignment-helper').style.display = 'none';
                speak("System calibrated. Start rotation.");
            }
            
            // Calculate Rotation Angle
            let angle_rad = Math.atan2(dy, dx);
            let angle_deg = angle_rad * (180 / Math.PI);
            
            // Fix fault count using continuous angle integration
            trackAngleMovement(angle_deg, currentLength, currentState.expectedForearmRadius[armSide], armSide);
            
            // Draw Skeleton
            drawArmGuides(canvasCtx, shoulder, elbow, wrist, currentState.expectedForearmRadius[armSide], currentState.sessionAccuracy);
        }
    });
}

// Draw Skeleton Links, guides and target arcs
function drawArmGuides(ctx, shoulder, elbow, wrist, radius, accuracy) {
    ctx.beginPath();
    ctx.arc(elbow.x, elbow.y, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.4)';
    ctx.lineWidth = 4;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(elbow.x, elbow.y);
    ctx.lineTo(wrist.x, wrist.y);
    ctx.strokeStyle = '#0EA5E9';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(shoulder.x, shoulder.y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#0284C7';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'white';
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(elbow.x, elbow.y, 10, 0, 2 * Math.PI);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#38BDF8';
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(wrist.x, wrist.y, 12, 0, 2 * Math.PI);
    
    let color = '#EF4444';
    if (accuracy >= 85) color = '#10B981';
    else if (accuracy >= 65) color = '#F59E0B';
    
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'white';
    ctx.stroke();
}

// Track Angle dynamically resolving fault counts via angular delta
function trackAngleMovement(currentAngle, currentRadius, targetRadius, armSide) {
    // UI Display
    let displayAngle = currentAngle;
    if (displayAngle < 0) displayAngle += 360;
    document.getElementById('live-angle').textContent = `${Math.round(displayAngle)}°`;
    
    // Radial Accuracy
    let error = Math.abs(currentRadius - targetRadius) / targetRadius;
    let accuracy = Math.round((1 - error) * 100);
    accuracy = Math.max(0, Math.min(100, accuracy));
    
    currentState.accuraciesList.push(accuracy);
    if (currentState.accuraciesList.length > 50) currentState.accuraciesList.shift();
    let meanAccuracy = Math.round(currentState.accuraciesList.reduce((a,b)=>a+b, 0) / currentState.accuraciesList.length);
    currentState.sessionAccuracy = meanAccuracy;
    document.getElementById('live-accuracy').textContent = `${meanAccuracy}%`;
    
    const feedbackPill = document.getElementById('movement-feedback-pill');
    if (accuracy >= 85) {
        feedbackPill.textContent = "CORRECT MOVEMENT";
        feedbackPill.className = "feedback-badge correct";
    } else if (accuracy >= 60) {
        feedbackPill.textContent = "PARTIAL MOVEMENT";
        feedbackPill.className = "feedback-badge partial";
    } else {
        feedbackPill.textContent = "LIMITED ROTATION";
        feedbackPill.className = "feedback-badge incorrect";
    }
    
    // Continuous Angle Integration for fault count fix
    if (currentState.lastAngle[armSide] !== null) {
        let delta = currentAngle - currentState.lastAngle[armSide];
        
        // Handle wrap-around (-180 to 180 boundary)
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        
        // Ignore jitter noise
        if (Math.abs(delta) > 1 && Math.abs(delta) < 90) {
            currentState.accumulatedAngle[armSide] += delta;
        }
    }
    currentState.lastAngle[armSide] = currentAngle;
    
    // Auto detect direction if accumulated > 90 deg
    if (currentState.selectedDirection === 'auto' && currentState.detectedDirection[armSide] === 'pending') {
        if (currentState.accumulatedAngle[armSide] > 90) currentState.detectedDirection[armSide] = 'clockwise';
        else if (currentState.accumulatedAngle[armSide] < -90) currentState.detectedDirection[armSide] = 'anticlockwise';
    }
    
    let activeDir = currentState.selectedDirection === 'auto' ? currentState.detectedDirection[armSide] : currentState.selectedDirection;
    document.getElementById('live-direction').textContent = `${activeDir === 'clockwise' ? 'CW' : (activeDir === 'anticlockwise' ? 'CCW' : 'Auto')} | ${armSide.toUpperCase()}`;

    // Voice guidance halfway
    if (Math.abs(currentState.accumulatedAngle[armSide]) >= 180 && !currentState.notifiedHalf[armSide]) {
        speak("Halfway, keep rotating");
        currentState.notifiedHalf[armSide] = true;
    }
    
    // Full Repetition
    if (Math.abs(currentState.accumulatedAngle[armSide]) >= 330) {
        let isCorrectDirection = true;
        if (currentState.selectedDirection !== 'auto') {
            const expectedSign = currentState.selectedDirection === 'clockwise' ? 1 : -1;
            if (Math.sign(currentState.accumulatedAngle[armSide]) !== expectedSign) {
                isCorrectDirection = false;
            }
        }
        
        if (isCorrectDirection) {
            incrementRepetition();
        } else {
            speak("Wrong direction, please rotate " + currentState.selectedDirection);
        }
        
        // Reset accumulation for next rep
        currentState.accumulatedAngle[armSide] = 0;
        currentState.notifiedHalf[armSide] = false;
    }
}

// Complete a rep cycle
function incrementRepetition() {
    currentState.completedReps++;
    currentState.fullCircles++;
    
    // Voice prompt
    speak(`Good job. ${currentState.completedReps} reps completed.`);
    
    // Reset state quadrant checker for next rep
    currentState.accumulatedAngle = { left: 0, right: 0 };
    currentState.notifiedHalf = { left: false, right: false };
    
    // Update displays
    document.getElementById('live-reps').textContent = `${currentState.completedReps}/${currentState.targetReps}`;
    
    const progressPercent = (currentState.completedReps / currentState.targetReps) * 100;
    document.getElementById('live-session-progress-bar').style.width = `${progressPercent}%`;
    
    // Check if target is achieved
    if (currentState.completedReps >= currentState.targetReps) {
        finishExerciseSession();
    }
}

// Manual Rep Completion (For developers/demo convenience)
function simulateRepCompletion() {
    if (currentState.completedReps < currentState.targetReps) {
        currentState.completedReps++;
        currentState.fullCircles++;
        
        // Add random high accuracies
        currentState.accuraciesList.push(Math.round(85 + Math.random() * 12));
        let meanAccuracy = Math.round(currentState.accuraciesList.reduce((a,b)=>a+b, 0) / currentState.accuraciesList.length);
        currentState.sessionAccuracy = meanAccuracy;
        
        document.getElementById('live-reps').textContent = `${currentState.completedReps}/${currentState.targetReps}`;
        document.getElementById('live-accuracy').textContent = `${meanAccuracy}%`;
        document.getElementById('live-session-progress-bar').style.width = `${(currentState.completedReps / currentState.targetReps) * 100}%`;
        
        speak(`Repetition ${currentState.completedReps} simulated.`);
        
        if (currentState.completedReps >= currentState.targetReps) {
            setTimeout(finishExerciseSession, 500);
        }
    }
}

// Pause/Mute Audio Feedback
function toggleAudioFeedback() {
    currentState.audioMuted = !currentState.audioMuted;
    const btn = document.getElementById('btn-toggle-camera-audio');
    if (currentState.audioMuted) {
        btn.innerHTML = `<i class="fa-solid fa-volume-xmark"></i> Unmute Audio`;
        btn.className = "btn btn-secondary-outline muted";
    } else {
        btn.innerHTML = `<i class="fa-solid fa-volume-high"></i> Mute Audio`;
        btn.className = "btn btn-secondary-outline";
    }
}

// Timer loops
function startTimer() {
    currentState.sessionSeconds = 0;
    const timerText = document.getElementById('session-timer-text');
    
    currentState.timerInterval = setInterval(() => {
        currentState.sessionSeconds++;
        const mins = String(Math.floor(currentState.sessionSeconds / 60)).padStart(2, '0');
        const secs = String(currentState.sessionSeconds % 60).padStart(2, '0');
        timerText.textContent = `${mins}:${secs}`;
    }, 1000);
}

function stopTimer() {
    if (currentState.timerInterval) {
        clearInterval(currentState.timerInterval);
    }
}

// Stop Camera
function stopCameraTracking() {
    stopTimer();
    currentState.poseTrackingActive = false;
    
    if (cameraInstance) {
        cameraInstance.stop();
        cameraInstance = null;
    }
    
    if (videoElement && videoElement.srcObject) {
        const tracks = videoElement.srcObject.getTracks();
        tracks.forEach(track => track.stop());
        videoElement.srcObject = null;
    }
}

// Confirm cancel session
function confirmExitSession() {
    if (confirm("Are you sure you want to quit the current exercise session? Your progress will not be logged.")) {
        stopCameraTracking();
        navigateTo('screen-patient-dashboard');
    }
}

// Finish Exercise Session and show summary report
function finishExerciseSession() {
    stopCameraTracking();
    speak("Exercise completed. Generating clinic progress report.");
    
    // Save details to display
    const accuracy = currentState.sessionAccuracy || 92;
    document.getElementById('summary-reps').textContent = `${currentState.completedReps} / ${currentState.targetReps}`;
    document.getElementById('summary-full-circles').textContent = currentState.fullCircles;
    
    // Set 2 partial circles as default mock variations for completeness
    currentState.partialCircles = currentState.completedReps > 2 ? 2 : 0;
    document.getElementById('summary-partial-circles').textContent = currentState.partialCircles;
    document.getElementById('summary-accuracy').textContent = `${accuracy}%`;
    
    const mins = String(Math.floor(currentState.sessionSeconds / 60)).padStart(2, '0');
    const secs = String(currentState.sessionSeconds % 60).padStart(2, '0');
    document.getElementById('summary-duration').textContent = `${mins}m ${secs}s`;
    
    document.getElementById('summary-type').textContent = `${currentState.selectedArm.toUpperCase()} ARM - ${currentState.selectedDirection === 'clockwise' ? 'CW' : 'CCW'}`;
    
    navigateTo('screen-session-summary');
}

// Trigger Client Side PDF Report Download Mock
function mockPDFDownload() {
    speak("Downloading report PDF");
    
    // Generate a simple CSV/Plain text file dynamically on the client side
    const headers = "PhysioTrack AI - Exercise Performance Report\n";
    const date = `Date: ${new Date().toLocaleDateString()}\n`;
    const patient = "Patient Name: John Doe\n";
    const details = `Metrics:\n- Reps: ${document.getElementById('summary-reps').textContent}\n- Full Circles: ${currentState.fullCircles}\n- Accuracy: ${currentState.sessionAccuracy}%\n- Duration: ${document.getElementById('summary-duration').textContent}\n- Guidance notes: Keep elbow locked close to body.`;
    
    const fileContent = headers + date + patient + details;
    const blob = new Blob([fileContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `PhysioTrack_Session_Report_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Therapist detailed patient card view
function showPatientDetails(name, injury, compliance, accuracy) {
    alert(`PATIENT CARD:\n\nName: ${name}\nDiagnosis: ${injury}\nCompliance: ${compliance}\nExercise Accuracy: ${accuracy}\n\nNotes: Exercises completed correctly. ROM improved +4.5%.`);
}
