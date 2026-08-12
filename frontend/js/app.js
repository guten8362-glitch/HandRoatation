/**
 * NeuraSafe AI - Tablet-Optimized Telemetry App & Touch Wireframe Editor
 */

class ZeroLatencyTelemetryApp {
    constructor() {
        this.ws = null;
        this.webcamVideo = document.getElementById("webcam-video");
        this.canvas = document.getElementById("video-canvas");
        this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
        
        this.offscreenCanvas = document.createElement("canvas");
        this.offscreenCtx = this.offscreenCanvas.getContext("2d");
        this.offscreenCanvas.width = 416;
        this.offscreenCanvas.height = 312;
        
        this.isStreaming = false;
        this.lastFrameSentTime = 0;
        
        // --- Interactive Wireframe Bed & IV ROI State ---
        this.editMode = null; // null, 'BED', or 'IV'
        this.draggingVertex = -1;
        this.isDraggingEntirePolygon = false;
        this.dragStartPos = { x: 0, y: 0 };
        this.initialPolygonState = [];
        
        this.bedPolygon = [
            { x: 0.18, y: 0.25 }, // Top-Left
            { x: 0.82, y: 0.25 }, // Top-Right
            { x: 0.85, y: 0.85 }, // Bottom-Right
            { x: 0.15, y: 0.85 }  // Bottom-Left
        ];
        this.ivPolygon = [
            { x: 0.20, y: 0.45 }, // Top-Left
            { x: 0.35, y: 0.45 }, // Top-Right
            { x: 0.35, y: 0.65 }, // Bottom-Right
            { x: 0.20, y: 0.65 }  // Bottom-Left
        ];

        // --- Camera Zoom & Device Selection State ---
        this.zoomLevel = 1.0;
        this.videoDevices = [];
        this.currentDeviceIndex = 0;
        this.currentStream = null;

        // --- Web Audio Siren & Voice ---
        this.audioCtx = null;
        this.sirenOscillator = null;
        this.sirenGain = null;
        this.soundEnabled = true;
        this.isSirenPlaying = false;
        this.lastSpokenMsg = "";

        this.init();
    }

    init() {
        this.startClock();
        this.initAudioContext();
        this.setupFullscreenToggle();
        this.setupCameraSwitchToggle();
        this.setupZoomControls();
        this.setupNightVisionToggle();
        this.setupSilenceAlarmButton();
        this.setupSoundToggle();
        this.setupWireframeEditor();
        this.initHardwareCamera();
        this.connectWebSocket();
    }

    setupZoomControls() {
        const zoomInBtn = document.getElementById("zoom-in-btn");
        const zoomOutBtn = document.getElementById("zoom-out-btn");
        const zoomBadge = document.getElementById("zoom-level-badge");

        if (zoomInBtn) {
            zoomInBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.zoomLevel < 3.0) {
                    this.zoomLevel = Math.min(3.0, parseFloat((this.zoomLevel + 0.25).toFixed(2)));
                    this.applyCameraZoom(this.zoomLevel);
                    if (zoomBadge) zoomBadge.innerText = `${this.zoomLevel.toFixed(1)}x`;
                }
            });
        }

        if (zoomOutBtn) {
            zoomOutBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.zoomLevel > 1.0) {
                    this.zoomLevel = Math.max(1.0, parseFloat((this.zoomLevel - 0.25).toFixed(2)));
                    this.applyCameraZoom(this.zoomLevel);
                    if (zoomBadge) zoomBadge.innerText = `${this.zoomLevel.toFixed(1)}x`;
                }
            });
        }
    }

    applyCameraZoom(zoomVal) {
        // 1. Hardware Zoom via MediaStreamTrack Constraints if supported
        if (this.currentStream) {
            const track = this.currentStream.getVideoTracks()[0];
            if (track && typeof track.getCapabilities === "function") {
                const capabilities = track.getCapabilities();
                if (capabilities.zoom) {
                    const minZoom = capabilities.zoom.min || 1.0;
                    const maxZoom = capabilities.zoom.max || 3.0;
                    const clampedVal = Math.max(minZoom, Math.min(maxZoom, zoomVal));
                    track.applyConstraints({ advanced: [{ zoom: clampedVal }] }).catch(() => {});
                }
            }
        }

        // 2. Digital Software Zoom (Transforms both video and canvas overlays smoothly)
        if (this.webcamVideo) {
            this.webcamVideo.style.transform = `scale(${zoomVal})`;
            this.webcamVideo.style.transformOrigin = "center center";
        }
        if (this.canvas) {
            this.canvas.style.transform = `scale(${zoomVal})`;
            this.canvas.style.transformOrigin = "center center";
        }
    }

    setupCameraSwitchToggle() {
        const switchBtn = document.getElementById("switch-cam-btn");
        const switchText = document.getElementById("cam-switch-text");

        if (switchBtn) {
            switchBtn.addEventListener("click", async (e) => {
                e.stopPropagation();
                if (this.videoDevices.length > 1) {
                    this.currentDeviceIndex = (this.currentDeviceIndex + 1) % this.videoDevices.length;
                    const targetDevice = this.videoDevices[this.currentDeviceIndex];
                    if (switchText) switchText.innerText = `CAM #${this.currentDeviceIndex + 1}`;
                    await this.initHardwareCamera(targetDevice.deviceId);
                } else {
                    // Toggle facing mode between user & environment for tablets
                    this.useEnvironmentCam = !this.useEnvironmentCam;
                    if (switchText) switchText.innerText = this.useEnvironmentCam ? "REAR CAM" : "FRONT CAM";
                    await this.initHardwareCamera(null, this.useEnvironmentCam ? "environment" : "user");
                }
            });
        }
    }

    setupNightVisionToggle() {
        const nvBtn = document.getElementById("night-vision-btn");
        const nvText = document.getElementById("nv-btn-text");
        this.isNightVisionForced = false;

        if (nvBtn) {
            nvBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                this.isNightVisionForced = !this.isNightVisionForced;
                
                if (this.isNightVisionForced) {
                    nvBtn.className = "tool-toggle-btn nv-active";
                    if (nvText) nvText.innerText = "IR NIGHT ON";
                } else {
                    nvBtn.className = "tool-toggle-btn";
                    if (nvText) nvText.innerText = "NIGHT VISION";
                }

                fetch("/api/v1/controls/override", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ force_night_vision: this.isNightVisionForced })
                }).catch(() => {});
            });
        }
    }

    setupSilenceAlarmButton() {
        const silenceBtn = document.getElementById("silence-alarm-btn");
        if (silenceBtn) {
            silenceBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                this.stopSiren();
                this.alarmSilenced = true;
                if (this.voiceDelayTimer) {
                    clearTimeout(this.voiceDelayTimer);
                    this.voiceDelayTimer = null;
                }
                fetch("/api/v1/alerts/acknowledge", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" }
                }).catch(err => console.error("Error silencing alarm on backend:", err));
            });
        }
    }

    startClock() {
        const clock = document.getElementById("clock");
        const update = () => {
            if (clock) clock.innerText = new Date().toTimeString().split(" ")[0];
        };
        update();
        setInterval(update, 1000);
    }

    setupFullscreenToggle() {
        const fullBtn = document.getElementById("fullscreen-btn");
        const fullIcon = document.getElementById("fullscreen-icon");

        if (fullBtn) {
            fullBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(() => {});
                    if (fullIcon) fullIcon.innerText = "fullscreen_exit";
                } else {
                    document.exitFullscreen().catch(() => {});
                    if (fullIcon) fullIcon.innerText = "fullscreen";
                }
            });
        }
    }

    initAudioContext() {
        const enableAudio = () => {
            if (!this.audioCtx) {
                const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
                if (AudioCtxClass) this.audioCtx = new AudioCtxClass();
            } else if (this.audioCtx.state === "suspended") {
                this.audioCtx.resume();
            }
            const banner = document.getElementById("audio-enable-banner");
            if (banner) banner.style.display = "none";
        };

        window.addEventListener("click", enableAudio, { once: false });
        window.addEventListener("touchstart", enableAudio, { once: false });
    }

    setupSoundToggle() {
        const soundBtn = document.getElementById("audio-sound-btn");
        const soundIcon = document.getElementById("sound-icon");
        const soundLbl = document.getElementById("sound-label");

        if (soundBtn) {
            soundBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                this.soundEnabled = !this.soundEnabled;
                if (this.soundEnabled) {
                    soundBtn.className = "sound-toggle-btn active";
                    if (soundIcon) soundIcon.innerText = "volume_up";
                    if (soundLbl) soundLbl.innerText = "SIREN ON";
                } else {
                    soundBtn.className = "sound-toggle-btn muted";
                    if (soundIcon) soundIcon.innerText = "volume_off";
                    if (soundLbl) soundLbl.innerText = "MUTED";
                    this.stopSiren();
                }
            });
        }
    }

    isPointInPolygon(pt, polygon) {
        let x = pt.x, y = pt.y;
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            let xi = polygon[i].x, yi = polygon[i].y;
            let xj = polygon[j].x, yj = polygon[j].y;
            let intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    setupWireframeEditor() {
        const bedBtn = document.getElementById("wireframe-edit-btn");
        const bedText = document.getElementById("wireframe-btn-text");
        const ivBtn = document.getElementById("iv-wireframe-edit-btn");
        const ivText = document.getElementById("iv-wireframe-btn-text");
        const toast = document.getElementById("wireframe-toast");
        const resetBtn = document.getElementById("reset-wireframe-preset-btn");

        const updateButtons = () => {
            if (this.editMode === "BED") {
                if (bedBtn) bedBtn.className = "tool-toggle-btn editing";
                if (bedText) bedText.innerText = "SAVE BED ROI";
                if (ivBtn) ivBtn.className = "tool-toggle-btn";
                if (ivText) ivText.innerText = "IV WIREFRAME";
                if (toast) { 
                    toast.style.display = "flex"; 
                    const txt = toast.querySelector("#toast-instruction-text");
                    if (txt) txt.innerText = "🖐️ DRAG INSIDE SHAPE TO MOVE WHOLE BED • DRAG CORNERS TO RESHAPE";
                }
                if (this.canvas) this.canvas.style.pointerEvents = "auto";
            } else if (this.editMode === "IV") {
                if (ivBtn) ivBtn.className = "tool-toggle-btn editing";
                if (ivText) ivText.innerText = "SAVE IV ROI";
                if (bedBtn) bedBtn.className = "tool-toggle-btn";
                if (bedText) bedText.innerText = "BED WIREFRAME";
                if (toast) { 
                    toast.style.display = "flex"; 
                    const txt = toast.querySelector("#toast-instruction-text");
                    if (txt) txt.innerText = "🖐️ DRAG INSIDE SHAPE TO MOVE WHOLE IV ZONE • DRAG CORNERS TO RESHAPE";
                }
                if (this.canvas) this.canvas.style.pointerEvents = "auto";
            } else {
                if (bedBtn) bedBtn.className = "tool-toggle-btn";
                if (bedText) bedText.innerText = "BED WIREFRAME";
                if (ivBtn) ivBtn.className = "tool-toggle-btn";
                if (ivText) ivText.innerText = "IV WIREFRAME";
                if (toast) toast.style.display = "none";
                if (this.canvas) this.canvas.style.pointerEvents = "none";
            }
        };

        if (bedBtn) {
            bedBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.editMode === "BED") {
                    this.editMode = null;
                    this.saveBedROI();
                } else {
                    this.editMode = "BED";
                }
                updateButtons();
            });
        }

        if (ivBtn) {
            ivBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.editMode === "IV") {
                    this.editMode = null;
                    this.saveIVROI();
                } else {
                    this.editMode = "IV";
                }
                updateButtons();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.editMode === "BED") {
                    this.bedPolygon = [
                        { x: 0.18, y: 0.25 }, { x: 0.82, y: 0.25 }, { x: 0.85, y: 0.85 }, { x: 0.15, y: 0.85 }
                    ];
                    this.saveBedROI();
                } else if (this.editMode === "IV") {
                    this.ivPolygon = [
                        { x: 0.20, y: 0.45 }, { x: 0.35, y: 0.45 }, { x: 0.35, y: 0.65 }, { x: 0.20, y: 0.65 }
                    ];
                    this.saveIVROI();
                }
            });
        }

        // Touch & Mouse Pointer Event Handlers for Tablets
        const getPointerPos = (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return {
                x: (clientX - rect.left) / rect.width,
                y: (clientY - rect.top) / rect.height
            };
        };

        const handleDown = (e) => {
            if (!this.editMode) return;
            const pos = getPointerPos(e);
            const activePolygon = this.editMode === "BED" ? this.bedPolygon : this.ivPolygon;
            
            // 1. Check corner handle click first
            let cornerHit = -1;
            activePolygon.forEach((pt, i) => {
                if (Math.hypot(pos.x - pt.x, pos.y - pt.y) < 0.12) {
                    cornerHit = i;
                }
            });

            if (cornerHit !== -1) {
                this.draggingVertex = cornerHit;
                this.isDraggingEntirePolygon = false;
            } else if (this.isPointInPolygon(pos, activePolygon)) {
                // 2. Drag entire wireframe shape if clicked inside polygon
                this.isDraggingEntirePolygon = true;
                this.draggingVertex = -1;
                this.dragStartPos = { x: pos.x, y: pos.y };
                this.initialPolygonState = activePolygon.map(pt => ({ x: pt.x, y: pt.y }));
            }
        };

        const handleMove = (e) => {
            if (!this.editMode) return;
            e.preventDefault();
            const pos = getPointerPos(e);
            const activePolygon = this.editMode === "BED" ? this.bedPolygon : this.ivPolygon;

            if (this.draggingVertex !== -1) {
                // Drag single corner vertex
                activePolygon[this.draggingVertex].x = Math.max(0.02, Math.min(0.98, pos.x));
                activePolygon[this.draggingVertex].y = Math.max(0.02, Math.min(0.98, pos.y));
            } else if (this.isDraggingEntirePolygon && this.initialPolygonState.length > 0) {
                // Drag entire wireframe shape
                const dx = pos.x - this.dragStartPos.x;
                const dy = pos.y - this.dragStartPos.y;

                // Check bounds so shape stays within screen
                let canMove = true;
                this.initialPolygonState.forEach(pt => {
                    let nx = pt.x + dx;
                    let ny = pt.y + dy;
                    if (nx < 0.02 || nx > 0.98 || ny < 0.02 || ny > 0.98) canMove = false;
                });

                if (canMove) {
                    activePolygon.forEach((pt, i) => {
                        pt.x = this.initialPolygonState[i].x + dx;
                        pt.y = this.initialPolygonState[i].y + dy;
                    });
                }
            }
        };

        const handleUp = () => {
            if (this.draggingVertex !== -1 || this.isDraggingEntirePolygon) {
                this.draggingVertex = -1;
                this.isDraggingEntirePolygon = false;
                if (this.editMode === "BED") this.saveBedROI();
                if (this.editMode === "IV") this.saveIVROI();
            }
        };

        if (this.canvas) {
            this.canvas.addEventListener("mousedown", handleDown);
            this.canvas.addEventListener("mousemove", handleMove);
            this.canvas.addEventListener("mouseup", handleUp);

            this.canvas.addEventListener("touchstart", handleDown, { passive: false });
            this.canvas.addEventListener("touchmove", handleMove, { passive: false });
            this.canvas.addEventListener("touchend", handleUp);
        }
    }

    saveBedROI() {
        const polygonCoords = this.bedPolygon.map(pt => [pt.x, pt.y]);
        fetch("/api/v1/calibration", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ bed_id: "Bed-01", roi_polygon: polygonCoords })
        })
        .then(res => res.json())
        .then(data => console.log("Wireframe Bed ROI saved:", data))
        .catch(err => console.error("Error saving wireframe ROI:", err));
    }

    saveIVROI() {
        const polygonCoords = this.ivPolygon.map(pt => [pt.x, pt.y]);
        fetch("/api/v1/calibration/iv", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ roi_polygon: polygonCoords })
        })
        .then(res => res.json())
        .then(data => console.log("Wireframe IV ROI saved:", data))
        .catch(err => console.error("Error saving IV wireframe ROI:", err));
    }

    startSiren() {
        if (!this.soundEnabled || this.isSirenPlaying) return;
        try {
            if (!this.audioCtx) {
                const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
                this.audioCtx = new AudioCtxClass();
            }
            if (this.audioCtx.state === "suspended") this.audioCtx.resume();

            this.sirenOscillator = this.audioCtx.createOscillator();
            this.sirenGain = this.audioCtx.createGain();

            this.sirenOscillator.type = "sawtooth";
            this.sirenOscillator.frequency.setValueAtTime(880, this.audioCtx.currentTime);

            let high = true;
            this.sirenInterval = setInterval(() => {
                if (this.sirenOscillator && this.audioCtx) {
                    this.sirenOscillator.frequency.setValueAtTime(high ? 660 : 980, this.audioCtx.currentTime);
                    high = !high;
                }
            }, 250);

            this.sirenGain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
            this.sirenOscillator.connect(this.sirenGain);
            this.sirenGain.connect(this.audioCtx.destination);
            
            this.sirenOscillator.start();
            this.isSirenPlaying = true;
            
            const soundBtn = document.getElementById("audio-sound-btn");
            if (soundBtn) soundBtn.className = "sound-toggle-btn siren-active";
        } catch (e) {}
    }

    stopSiren() {
        if (this.sirenInterval) {
            clearInterval(this.sirenInterval);
            this.sirenInterval = null;
        }
        if (this.sirenOscillator) {
            try {
                this.sirenOscillator.stop();
                this.sirenOscillator.disconnect();
            } catch (e) {}
            this.sirenOscillator = null;
        }
        this.isSirenPlaying = false;
        const soundBtn = document.getElementById("audio-sound-btn");
        if (soundBtn && this.soundEnabled) soundBtn.className = "sound-toggle-btn active";
    }

    speakVoiceAlert(text) {
        if (!this.soundEnabled || !("speechSynthesis" in window)) return;
        const now = performance.now();
        
        // Ensure minimum 20-second time delay between spoken alerts
        if (this.lastVoiceAlertTime && (now - this.lastVoiceAlertTime) < 20000) return;
        if (this.lastSpokenMsg === text) return;
        
        try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 0.95;
            window.speechSynthesis.speak(utterance);
            this.lastSpokenMsg = text;
            this.lastVoiceAlertTime = now;
        } catch (e) {}
    }

    async initHardwareCamera(targetDeviceId = null, facingMode = null) {
        const loaderMsg = document.getElementById("loader-msg");
        try {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                // Stop existing stream tracks if switching camera
                if (this.currentStream) {
                    this.currentStream.getTracks().forEach(track => track.stop());
                    this.currentStream = null;
                }

                // Enumerate available camera devices
                try {
                    const devices = await navigator.mediaDevices.enumerateDevices();
                    this.videoDevices = devices.filter(d => d.kind === "videoinput");
                    const switchBtn = document.getElementById("switch-cam-btn");
                    if (switchBtn && this.videoDevices.length > 1) {
                        switchBtn.style.display = "flex";
                    }
                } catch (e) {}

                const videoConstraints = {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    frameRate: { ideal: 60, min: 30 }
                };

                if (targetDeviceId) {
                    videoConstraints.deviceId = { exact: targetDeviceId };
                } else if (facingMode) {
                    videoConstraints.facingMode = facingMode;
                }

                const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
                this.currentStream = stream;
                
                if (this.webcamVideo) {
                    this.webcamVideo.srcObject = stream;
                    await this.webcamVideo.play();
                    this.isStreaming = true;
                    
                    const loader = document.getElementById("cam-loader");
                    if (loader) loader.style.display = "none";
                    
                    if (!this.telemetryLoopStarted) {
                        this.telemetryLoopStarted = true;
                        this.startAsyncTelemetryLoop();
                    }
                }
            }
        } catch (err) {
            if (loaderMsg) loaderMsg.innerText = "CAMERA OCCUPIED • RUNNING AI SIMULATION STREAM";
        }
    }

    startAsyncTelemetryLoop() {
        const sendFrame = () => {
            const now = performance.now();
            // Fast 35ms push interval for smooth high FPS streaming
            if (this.isStreaming && this.ws && this.ws.readyState === WebSocket.OPEN && (now - this.lastFrameSentTime) >= 35) {
                if (this.webcamVideo.videoWidth > 0) {
                    this.lastFrameSentTime = now;
                    this.offscreenCtx.drawImage(this.webcamVideo, 0, 0, 416, 312);
                    const base64Jpeg = this.offscreenCanvas.toDataURL("image/jpeg", 0.5);
                    
                    this.ws.send(JSON.stringify({
                        type: "frame",
                        data: base64Jpeg
                    }));
                }
            }
            requestAnimationFrame(sendFrame);
        };
        requestAnimationFrame(sendFrame);
    }

    connectWebSocket() {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${protocol}//${window.location.host}/ws/stream`;
        
        this.ws = new WebSocket(wsUrl);
        this.ws.onopen = () => {
            const loader = document.getElementById("cam-loader");
            if (loader) loader.style.display = "none";
        };
        
        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.msg_type === "status_update") {
                    this.updateUI(data.state);
                    if (!this.isStreaming && data.frame) {
                        this.renderBackendFrame(data.frame);
                    } else if (this.isStreaming) {
                        this.drawOverlayOnLiveVideo(data.state);
                    }
                }
            } catch (e) {}
        };
        
        this.ws.onclose = () => {
            setTimeout(() => this.connectWebSocket(), 3000);
        };
    }

    updateUI(state) {
        if (!state) return;
        
        const statusPill = document.getElementById("patient-status-pill");
        const statusText = document.getElementById("status-text");
        const alertBanner = document.getElementById("alert-banner");
        const alertBannerText = document.getElementById("alert-banner-text");
        const fpsVal = document.getElementById("fps-val");
        
        if (fpsVal) fpsVal.innerText = state.fps || 30;
        
        const color = state.dashboard_color || "green";
        if (statusPill) statusPill.className = `status-pill ${color === 'flashing_red' ? 'red' : color}`;
        if (statusText) statusText.innerText = (state.status_message || "PATIENT SAFE").toUpperCase();
        
        const isEmergency = color === "red" || color === "flashing_red" || state.iv_state === "PULLING_CRITICAL" || state.buzzer_active;
        
        if (isEmergency) {
            if (alertBanner) alertBanner.style.display = "flex";
            if (alertBannerText) alertBannerText.innerText = (state.status_message || "EMERGENCY SAFETY BREACH DETECTED").toUpperCase();
            
            // Siren audio sound plays INSTANTLY if not manually silenced
            if (!this.alarmSilenced) {
                this.startSiren();
            } else {
                this.stopSiren();
            }
            
            // Voice announcement has a deliberate 3.0s latency delay (must persist continuously for 3s before speaking)
            const alertMsg = state.status_message || "Emergency safety alert!";
            if (!this.voiceDelayTimer && this.lastSpokenMsg !== alertMsg && !this.alarmSilenced) {
                this.voiceDelayTimer = setTimeout(() => {
                    if (!this.alarmSilenced) this.speakVoiceAlert(alertMsg);
                    this.voiceDelayTimer = null;
                }, 3000); // 3.0 second voice latency delay
            }
        } else {
            if (alertBanner) alertBanner.style.display = "none";
            this.stopSiren();
            this.alarmSilenced = false; // Reset silenced flag when status returns to safe
            
            // Cancel pending voice timer if alert clears before 3.0s
            if (this.voiceDelayTimer) {
                clearTimeout(this.voiceDelayTimer);
                this.voiceDelayTimer = null;
            }
        }
    }

    drawOverlayOnLiveVideo(state) {
        if (!this.ctx || !this.webcamVideo) return;
        
        const w = this.canvas.width = this.webcamVideo.clientWidth || 1280;
        const h = this.canvas.height = this.webcamVideo.clientHeight || 720;
        
        this.ctx.clearRect(0, 0, w, h);
        
        // 1. Draw 3D/2D Wireframe Bed ROI Polygon
        const polyData = state.bed_roi_polygon || [
            [0.2, 0.3], [0.8, 0.3], [0.8, 0.8], [0.2, 0.8]
        ];
        
        if (this.draggingVertex === -1 && this.editMode !== "BED" && polyData) {
            this.bedPolygon = polyData.map(pt => ({ x: pt[0], y: pt[1] }));
        }

        const isAlert = state.patient_status === "standing" || state.patient_status === "outside";
        this.ctx.beginPath();
        this.ctx.moveTo(this.bedPolygon[0].x * w, this.bedPolygon[0].y * h);
        for (let i = 1; i < this.bedPolygon.length; i++) {
            this.ctx.lineTo(this.bedPolygon[i].x * w, this.bedPolygon[i].y * h);
        }
        this.ctx.closePath();
        this.ctx.strokeStyle = isAlert ? "#ef4444" : "#00f2fe";
        this.ctx.lineWidth = 3;
        this.ctx.stroke();
        this.ctx.fillStyle = isAlert ? "rgba(239, 68, 68, 0.15)" : "rgba(0, 242, 254, 0.08)";
        this.ctx.fill();

        // Bed Wireframe Edit Handles & Move Anchor
        if (this.editMode === "BED") {
            // Calculate centroid for move anchor pill
            const cx = (this.bedPolygon.reduce((sum, p) => sum + p.x, 0) / this.bedPolygon.length) * w;
            const cy = (this.bedPolygon.reduce((sum, p) => sum + p.y, 0) / this.bedPolygon.length) * h;
            
            // Draw center move anchor pill
            this.ctx.fillStyle = "rgba(0, 242, 254, 0.9)";
            this.ctx.beginPath();
            this.ctx.roundRect(cx - 75, cy - 14, 150, 28, 14);
            this.ctx.fill();
            this.ctx.fillStyle = "#000000";
            this.ctx.font = "bold 11px 'JetBrains Mono'";
            this.ctx.fillText("🖐️ DRAG SHAPE TO MOVE", cx - 65, cy + 4);

            this.bedPolygon.forEach((pt, i) => {
                const px = pt.x * w;
                const py = pt.y * h;
                
                this.ctx.beginPath();
                this.ctx.arc(px, py, 20, 0, Math.PI * 2);
                this.ctx.fillStyle = "rgba(0, 242, 254, 0.25)";
                this.ctx.fill();

                this.ctx.beginPath();
                this.ctx.arc(px, py, 14, 0, Math.PI * 2);
                this.ctx.fillStyle = this.draggingVertex === i ? "#ef4444" : "#00f2fe";
                this.ctx.fill();
                this.ctx.strokeStyle = "#ffffff";
                this.ctx.lineWidth = 3;
                this.ctx.stroke();
                
                this.ctx.fillStyle = "#000000";
                this.ctx.font = "bold 11px 'JetBrains Mono'";
                this.ctx.fillText(`P${i+1}`, px - 6, py + 4);
            });
        }

        // 2. Draw Interactive IV Wireframe Safety ROI Polygon
        const ivPolyData = state.iv_roi_polygon || [
            [0.20, 0.45], [0.35, 0.45], [0.35, 0.65], [0.20, 0.65]
        ];
        
        if (this.draggingVertex === -1 && this.editMode !== "IV" && ivPolyData) {
            this.ivPolygon = ivPolyData.map(pt => ({ x: pt[0], y: pt[1] }));
        }

        const ivState = state.iv_state || "SAFE";
        const ivColor = ivState === "SAFE" ? "#f59e0b" : ivState === "TOUCHING_WARNING" ? "#f97316" : "#ef4444";
        
        this.ctx.beginPath();
        this.ctx.moveTo(this.ivPolygon[0].x * w, this.ivPolygon[0].y * h);
        for (let i = 1; i < this.ivPolygon.length; i++) {
            this.ctx.lineTo(this.ivPolygon[i].x * w, this.ivPolygon[i].y * h);
        }
        this.ctx.closePath();
        this.ctx.strokeStyle = ivColor;
        this.ctx.lineWidth = 2.5;
        this.ctx.setLineDash([6, 4]); // Dashed line for IV safety wireframe zone
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        this.ctx.fillStyle = ivState === "SAFE" ? "rgba(245, 158, 11, 0.12)" : "rgba(239, 68, 68, 0.25)";
        this.ctx.fill();

        // Label IV Safety Wireframe
        const ivLabelX = this.ivPolygon[0].x * w;
        const ivLabelY = Math.max(20, this.ivPolygon[0].y * h - 8);
        this.ctx.fillStyle = ivColor;
        this.ctx.font = "bold 12px 'JetBrains Mono'";
        this.ctx.fillText(`[IV SAFETY WIREFRAME - ${ivState}]`, ivLabelX, ivLabelY);

        // IV Wireframe Edit Handles & Move Anchor
        if (this.editMode === "IV") {
            // Calculate centroid for move anchor pill
            const cx = (this.ivPolygon.reduce((sum, p) => sum + p.x, 0) / this.ivPolygon.length) * w;
            const cy = (this.ivPolygon.reduce((sum, p) => sum + p.y, 0) / this.ivPolygon.length) * h;
            
            // Draw center move anchor pill
            this.ctx.fillStyle = "rgba(245, 158, 11, 0.95)";
            this.ctx.beginPath();
            this.ctx.roundRect(cx - 75, cy - 14, 150, 28, 14);
            this.ctx.fill();
            this.ctx.fillStyle = "#000000";
            this.ctx.font = "bold 11px 'JetBrains Mono'";
            this.ctx.fillText("🖐️ DRAG SHAPE TO MOVE", cx - 65, cy + 4);

            this.ivPolygon.forEach((pt, i) => {
                const px = pt.x * w;
                const py = pt.y * h;
                
                this.ctx.beginPath();
                this.ctx.arc(px, py, 20, 0, Math.PI * 2);
                this.ctx.fillStyle = "rgba(245, 158, 11, 0.3)";
                this.ctx.fill();

                this.ctx.beginPath();
                this.ctx.arc(px, py, 14, 0, Math.PI * 2);
                this.ctx.fillStyle = this.draggingVertex === i ? "#ef4444" : "#f59e0b";
                this.ctx.fill();
                this.ctx.strokeStyle = "#ffffff";
                this.ctx.lineWidth = 3;
                this.ctx.stroke();
                
                this.ctx.fillStyle = "#000000";
                this.ctx.font = "bold 11px 'JetBrains Mono'";
                this.ctx.fillText(`P${i+1}`, px - 6, py + 4);
            });
        }

        // 3. Draw Green O2 Mask Mark Point Detection
        const maskPt = state.mask_mark_point;
        const o2State = state.oxygen_mask_status || "correctly_worn";
        
        if (maskPt && maskPt.found) {
            const mx = maskPt.x * w;
            const my = maskPt.y * h;
            const r = Math.max(16, maskPt.radius || 24);
            const maskColor = o2State === "correctly_worn" ? "#10b981" : o2State === "hanging_neck" ? "#f59e0b" : "#ef4444";
            
            this.ctx.beginPath();
            this.ctx.arc(mx, my, r, 0, Math.PI * 2);
            this.ctx.strokeStyle = maskColor;
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(mx - r - 8, my); this.ctx.lineTo(mx + r + 8, my);
            this.ctx.moveTo(mx, my - r - 8); this.ctx.lineTo(mx, my + r + 8);
            this.ctx.strokeStyle = maskColor;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.arc(mx, my, 4, 0, Math.PI * 2);
            this.ctx.fillStyle = maskColor;
            this.ctx.fill();
            
            this.ctx.fillStyle = maskColor;
            this.ctx.font = "bold 12px 'JetBrains Mono'";
            this.ctx.fillText(`[O2 MASK MARK POINT: ${o2State.toUpperCase()}]`, mx - 60, my - r - 10);
        } else if (o2State === "removed") {
            this.ctx.fillStyle = "#ef4444";
            this.ctx.font = "bold 13px 'JetBrains Mono'";
            this.ctx.fillText("⚠️ [O2 MASK REMOVED / ABSENT]", 40, 60);
        }
    }

    renderBackendFrame(base64Jpeg) {
        if (!this.ctx || !base64Jpeg) return;
        const img = new Image();
        img.onload = () => {
            this.canvas.width = img.width;
            this.canvas.height = img.height;
            this.ctx.drawImage(img, 0, 0);
        };
        img.src = "data:image/jpeg;base64," + base64Jpeg;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.app = new ZeroLatencyTelemetryApp();
});
