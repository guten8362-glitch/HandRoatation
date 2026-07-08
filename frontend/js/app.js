// ==========================================================================
// APP STATE & CONSTANTS
// ==========================================================================
const API_BASE = `${window.location.protocol}//${window.location.host}`;
const WS_BASE = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`;

let ws = null;
let reconnectTimer = null;
let audioContext = null;
let alarmOscillator = null;
let alarmInterval = null;
let alarmActive = false;
let audioMuted = false;

// UI Elements Cache
const canvas = document.getElementById("video-canvas");
const ctx = canvas.getContext("2d");
const feedLoader = document.getElementById("feed-loader");
const clock = document.getElementById("clock");
const muteBtn = document.getElementById("mute-buzzer-btn");
const criticalOverlay = document.getElementById("critical-overlay");

// HUD Labels
const hudPose = document.getElementById("hud-pose");
const hudOccupancy = document.getElementById("hud-occupancy");
const hudO2 = document.getElementById("hud-o2");
const hudNebulizer = document.getElementById("hud-nebulizer");
const confidenceFill = document.getElementById("confidence-fill");
const hudConfidenceVal = document.getElementById("hud-confidence-val");
const safetyBadge = document.getElementById("patient-safety-badge");
const o2IconBox = document.getElementById("o2-icon-box");
const nebIconBox = document.getElementById("neb-icon-box");

// Stats
const fpsLabel = document.getElementById("camera-fps");
const latencyLabel = document.getElementById("camera-latency");

// Override Control Elements
const poseButtons = document.getElementById("pose-buttons");
const o2Buttons = document.getElementById("o2-buttons");
const nebTreatmentToggle = document.getElementById("neb-treatment-toggle");
const nebMaskToggle = document.getElementById("neb-mask-toggle");

// Phone Emulator Elements
const pushBanner = document.getElementById("push-banner");
const pushBannerTitle = document.getElementById("push-banner-title");
const pushBannerBody = document.getElementById("push-banner-body");
const phoneNotifs = document.getElementById("phone-notifs");
const phoneVitalsStatus = document.getElementById("phone-vitals-status-box");
const phonePatientState = document.getElementById("phone-patient-state");

// Telemetry & Ambient Elements
const patientSafetyOrb = document.getElementById("patient-safety-orb");
const overallStatusBadge = document.getElementById("overall-status-badge");
const overallStatusText = document.getElementById("overall-status-text");
const ambientGlow = document.getElementById("ambient-glow");

// Modal Elements
const snapshotModal = document.getElementById("snapshot-modal");
const modalImg = document.getElementById("modal-snapshot-img");
const modalType = document.getElementById("modal-alert-type");
const modalTime = document.getElementById("modal-alert-time");
const modalDesc = document.getElementById("modal-alert-desc");
const closeModalBtn = document.getElementById("close-modal-btn");

// Track current active alarms to silence them if acknowledged
let activeServerAlarms = [];

// ==========================================================================
// SYSTEM CLOCK
// ==========================================================================
function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString();
}
setInterval(updateClock, 1000);
updateClock();

// ==========================================================================
// AUDIO SYNTHESIZER (ALARM SIREN)
// ==========================================================================
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function startSiren() {
    if (audioMuted || alarmActive) return;
    initAudio();
    
    alarmActive = true;
    let high = true;
    
    // Heart-pounding emergency sound: loud, high-pitched screeching beep
    alarmInterval = setInterval(() => {
        if (!alarmActive || audioMuted) return;
        
        const osc1 = audioContext.createOscillator();
        const osc2 = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        osc1.type = "sawtooth";
        osc2.type = "sawtooth";
        
        const f1 = high ? 1300 : 900;
        const f2 = high ? 1310 : 910;
        
        osc1.frequency.setValueAtTime(f1, audioContext.currentTime);
        osc2.frequency.setValueAtTime(f2, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(0.85, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.16);
        
        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        osc1.start();
        osc2.start();
        osc1.stop(audioContext.currentTime + 0.17);
        osc2.stop(audioContext.currentTime + 0.17);
        
        high = !high;
    }, 180); // Fast pulse interval
}

function stopSiren() {
    alarmActive = false;
    if (alarmInterval) {
        clearInterval(alarmInterval);
        alarmInterval = null;
    }
}

// Browser Webcam Streaming Controls
let localVideoStream = null;
let streamInterval = null;

async function startWebcamStream() {
    if (localVideoStream) return;
    const video = document.getElementById("webcam-video");
    if (!video) return;
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn("Browser webcam streaming is not supported (possibly insecure context). Falling back to backend server-side camera capture.");
        return;
    }
    
    try {
        localVideoStream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480, frameRate: { ideal: 15 } },
            audio: false
        });
        video.srcObject = localVideoStream;
        await video.play();
        
        const offscreenCanvas = document.createElement("canvas");
        offscreenCanvas.width = 640;
        offscreenCanvas.height = 480;
        const offscreenCtx = offscreenCanvas.getContext("2d");
        
        streamInterval = setInterval(() => {
            if (ws && ws.readyState === WebSocket.OPEN) {
                offscreenCtx.drawImage(video, 0, 0, 640, 480);
                const jpegBase64 = offscreenCanvas.toDataURL("image/jpeg", 0.7);
                ws.send(JSON.stringify({
                    type: "frame",
                    data: jpegBase64
                }));
            }
        }, 1000 / 15);
        console.log("Browser camera streaming initialized.");
    } catch (e) {
        console.warn("Browser camera access error, falling back to backend server-side camera capture:", e);
    }
}

function stopWebcamStream() {
    if (streamInterval) {
        clearInterval(streamInterval);
        streamInterval = null;
    }
    if (localVideoStream) {
        localVideoStream.getTracks().forEach(track => track.stop());
        localVideoStream = null;
    }
    const video = document.getElementById("webcam-video");
    if (video) {
        video.srcObject = null;
    }
    console.log("Browser camera streaming stopped.");
}

// Play simple local click/alert sound
function playNotificationSound() {
    if (audioMuted) return;
    initAudio();
    
    const osc = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    osc.type = "triangle";
    osc.frequency.setValueAtTime(600, audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.15);
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.15);
    
    osc.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    osc.start();
    osc.stop(audioContext.currentTime + 0.2);
}

// Toggle audio mute button
muteBtn.addEventListener("click", () => {
    audioMuted = !audioMuted;
    if (audioMuted) {
        stopSiren();
        muteBtn.classList.add("muted");
        muteBtn.innerHTML = `<span class="material-icons-round">volume_off</span><span class="btn-text">Audio Alerts Muted</span>`;
    } else {
        muteBtn.classList.remove("muted");
        muteBtn.innerHTML = `<span class="material-icons-round">volume_up</span><span class="btn-text">Audio Alerts Enabled</span>`;
    }
});

// ==========================================================================
// REST API INTEGRATIONS
// ==========================================================================

async function fetchAlertHistory() {
    try {
        const response = await fetch(`${API_BASE}/api/v1/events`);
        if (!response.ok) throw new Error("Failed to load logs");
        const events = await response.json();
        
        const tbody = document.getElementById("alert-log-tbody");
        if (tbody) {
            tbody.innerHTML = "";
            if (events.length === 0) {
                tbody.innerHTML = `<div class="timeline-empty">No safety anomalies detected. System running normally.</div>`;
                return;
            }
            events.forEach(event => {
                appendEventRow(event, false);
            });
        }
    } catch (e) {
        console.error("Error loading event logs:", e);
    }
}

async function acknowledgeAlert(eventId, btnElement = null) {
    try {
        const response = await fetch(`${API_BASE}/api/v1/events/${eventId}/acknowledge`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                acknowledged_by: "Nurse Station",
                comments: "Checked on patient."
            })
        });
        
        if (response.ok) {
            playNotificationSound();
            
            // Reload logs to update row display state
            await fetchAlertHistory();
            
            // Silently remove notification from phone view too
            const card = document.querySelector(`.phone-notif-card[data-event-id="${eventId}"]`);
            if (card) {
                card.remove();
                checkPhoneEmptyState();
            }
        }
    } catch (e) {
        console.error("Acknowledge request failed:", e);
    }
}

async function sendOverride(payload) {
    try {
        await fetch(`${API_BASE}/api/v1/controls/override`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
    } catch (e) {
        console.error("Failed to send control override:", e);
    }
}

// ==========================================================================
// WEBSOCKET LOGIC & LIVE STREAM
// ==========================================================================

function connectWebSocket() {
    if (ws) {
        ws.close();
    }
    
    ws = new WebSocket(`${WS_BASE}/ws/stream`);
    
    ws.onopen = () => {
        console.log("WebSocket connected. Live camera mode active.");
        feedLoader.style.display = "none";
        startWebcamStream(); // Always stream from webcam in live mode
    };
    
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        if (data.msg_type === "status_update") {
            handleStatusUpdate(data.state, data.frame);
        } else if (data.msg_type === "new_alert") {
            handleNewAlert(data.event);
        }
    };
    
    ws.onclose = () => {
        console.log("WebSocket disconnected. Retrying in 3 seconds...");
        feedLoader.style.display = "flex";
        stopWebcamStream();
        reconnectTimer = setTimeout(connectWebSocket, 3000);
    };
}

function handleStatusUpdate(state, frameBase64) {
    // 1. Draw frame to canvas
    if (frameBase64) {
        let img = new Image();
        img.onload = () => {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = 'data:image/jpeg;base64,' + frameBase64;
    }
    
    // 2. Update Stats HUD
    fpsLabel.textContent = `FPS: ${state.fps}`;
    latencyLabel.textContent = `Latency: ${state.latency_ms} ms`;
    
    // 3. Update Vitals Display with friendly senior terms
    const poseLabels = {
        "sleeping": "😴 Sleeping (Secure)",
        "lying": "🛌 Lying Down",
        "sitting": "🧘 Sitting Up",
        "sitting_edge": "⚠️ Sitting at Edge",
        "standing": "🚶 Standing Up",
        "outside": "❌ Outside Bed"
    };
    hudPose.textContent = poseLabels[state.patient_status] || state.patient_status.toUpperCase();
    hudOccupancy.textContent = state.bed_status === "occupied" ? "Bed Occupied" : "Bed Empty";
    
    // Oxygen status
    const o2Labels = {
        "correctly_worn": "💚 Secured On Face",
        "partially_removed": "⚠️ Slipped Down Face",
        "hanging_neck": "⚠️ Around Neck",
        "removed": "❌ Removed"
    };
    hudO2.textContent = o2Labels[state.oxygen_mask_status] || state.oxygen_mask_status.toUpperCase();
    updateIconColors(o2IconBox, state.oxygen_mask_status);
    
    // Nebulizer treatment status
    let nebLabel = "Not Active";
    if (state.nebulizer_treatment_active) {
        nebLabel = state.nebulizer_status === "ON" ? "💚 Active (Worn)" : "❌ Mask Removed!";
    }
    hudNebulizer.textContent = nebLabel;
    
    if (!state.nebulizer_treatment_active) {
        nebIconBox.className = "vital-icon-container";
        nebIconBox.classList.add("blue");
    } else {
        updateIconColors(nebIconBox, state.nebulizer_status === "ON" ? "correctly_worn" : "removed");
    }
    
    // AI Confidence Fill
    const confVal = Math.round(state.ai_confidence * 100);
    confidenceFill.style.width = `${confVal}%`;
    hudConfidenceVal.textContent = `${confVal}%`;
    
    // Update dashboard visual tone & alarm
    updateAlertState(state);
    
    // Check Talk-Back TTS system
    checkTalkBack(state);
    
    // Update Phone Emulator background metrics
    phonePatientState.textContent = state.patient_status.replace("_", " ");

    // Sync active pose button visual from live AI state (only when no manual override)
    if (poseButtons) {
        const activeOverride = poseButtons.querySelector('.deck-btn.active');
        if (!activeOverride || activeOverride.dataset.pose === 'auto') {
            poseButtons.querySelectorAll(".deck-btn").forEach(btn => {
                btn.classList.toggle("active", btn.dataset.pose === state.patient_status || (btn.dataset.pose === 'auto' && !poseButtons.querySelector('[data-pose]:not([data-pose="auto"]).active')));
            });
        }
    }
}

function updateIconColors(box, stateVal) {
    box.className = "vital-icon-container";
    if (stateVal === "correctly_worn" || stateVal === "ON") {
        box.classList.add("green");
    } else if (stateVal === "partially_removed" || stateVal === "hanging_neck") {
        box.classList.add("orange");
    } else {
        box.classList.add("red");
    }
}

function updateAlertState(state) {
    // Reset body background class
    document.body.className = "telemetry-theme camera-only-mode";
    
    // Update border neon color on body
    document.body.classList.remove("state-safe", "state-warning", "state-danger");
    if (state.dashboard_color === "flashing_red" || state.dashboard_color === "red") {
        document.body.classList.add("state-danger");
    } else if (state.dashboard_color === "orange") {
        document.body.classList.add("state-warning");
    } else {
        document.body.classList.add("state-safe");
    }
    
    // Safety overall Badge/Text
    if (safetyBadge) {
        safetyBadge.textContent = state.status_message.toUpperCase();
    }

    const dot = overallStatusBadge ? overallStatusBadge.querySelector(".status-dot") : null;
    
    // Show/Hide overlays and sound sirens based on dashboard status colors
    if (state.dashboard_color === "flashing_red") {
        document.body.classList.add("flashing-red-body");
        
        if (dot) {
            dot.className = "status-dot red";
        }
        if (overallStatusText) {
            overallStatusText.textContent = "CRITICAL EMERGENCY";
        }
        if (patientSafetyOrb) {
            patientSafetyOrb.className = "safety-orb red";
        }
        if (ambientGlow) {
            ambientGlow.style.background = "radial-gradient(circle, rgba(255, 23, 68, 0.15) 0%, transparent 70%)";
        }
        criticalOverlay.style.display = "flex";
        
        // Sound Siren
        if (state.buzzer_active) {
            startSiren();
        } else {
            stopSiren();
        }
        
        if (phoneVitalsStatus) {
            phoneVitalsStatus.textContent = "CRIT";
            phoneVitalsStatus.className = "overview-circle critical";
        }
    } else {
        criticalOverlay.style.display = "none";
        stopSiren(); // Stop the continuous alarm if not critical
        
        if (state.dashboard_color === "red") {
            if (dot) {
                dot.className = "status-dot red";
            }
            if (overallStatusText) {
                overallStatusText.textContent = "SAFETY THREAT";
            }
            if (patientSafetyOrb) {
                patientSafetyOrb.className = "safety-orb red";
            }
            if (ambientGlow) {
                ambientGlow.style.background = "radial-gradient(circle, rgba(255, 23, 68, 0.1) 0%, transparent 70%)";
            }

            // Sound simple pulse buzzer
            if (state.buzzer_active) {
                startSiren();
            } else {
                stopSiren();
            }
            if (phoneVitalsStatus) {
                phoneVitalsStatus.textContent = "ALERT";
                phoneVitalsStatus.className = "overview-circle critical";
            }
        } else if (state.dashboard_color === "orange") {
            if (dot) {
                dot.className = "status-dot orange";
            }
            if (overallStatusText) {
                overallStatusText.textContent = "WARNING ACTIVE";
            }
            if (patientSafetyOrb) {
                patientSafetyOrb.className = "safety-orb orange";
            }
            if (ambientGlow) {
                ambientGlow.style.background = "radial-gradient(circle, rgba(255, 145, 0, 0.08) 0%, transparent 70%)";
            }
            
            // Simple sound trigger on warning
            if (state.buzzer_active) {
                playNotificationSound();
            }
            if (phoneVitalsStatus) {
                phoneVitalsStatus.textContent = "WARN";
                phoneVitalsStatus.className = "overview-circle critical";
            }
        } else {
            if (dot) {
                dot.className = "status-dot green";
            }
            if (overallStatusText) {
                overallStatusText.textContent = "PATIENT SECURE";
            }
            if (patientSafetyOrb) {
                patientSafetyOrb.className = "safety-orb green";
            }
            if (ambientGlow) {
                ambientGlow.style.background = "radial-gradient(circle, rgba(0, 230, 118, 0.06) 0%, transparent 70%)";
            }
            if (phoneVitalsStatus) {
                phoneVitalsStatus.textContent = "SAFE";
                phoneVitalsStatus.className = "overview-circle";
            }
        }
    }
}

function handleNewAlert(event) {
    playNotificationSound();
    appendEventRow(event, true);
    triggerPhonePushBanner(event);
    appendPhoneNotification(event);
}

function appendEventRow(event, prepend = true) {
    const tbody = document.getElementById("alert-log-tbody");
    if (!tbody) return;
    
    const emptyRow = tbody.querySelector(".timeline-empty, .empty-row");
    if (emptyRow) emptyRow.remove();
    
    const row = document.createElement("div");
    row.className = `timeline-event-item ${event.severity.toLowerCase()}`;
    
    const formattedTime = new Date(event.timestamp).toLocaleTimeString();
    
    row.innerHTML = `
        <div class="timeline-event-left">
            <span class="timeline-dot ${event.severity.toLowerCase()}"></span>
            <span class="timeline-time-text">${formattedTime}</span>
            <span class="timeline-desc-text"><strong>${event.type}:</strong> ${event.description}</span>
        </div>
        <div class="timeline-event-right">
            ${event.acknowledged 
                ? `<span class="timeline-ack-label"><span class="material-icons-round" style="color:var(--clr-safe);font-size:1.15rem">check_circle</span>ACKNOWLEDGED</span>` 
                : `<button class="timeline-ack-btn" onclick="acknowledgeAlert(${event.id}, this)">Acknowledge</button>`}
            ${event.snapshot 
                ? `<button class="timeline-view-btn" onclick="showSnapshotModal('${event.snapshot}', '${event.type}', '${event.timestamp}', '${event.description.replace(/'/g, "\\'")}')">View Frame</button>` 
                : ''}
        </div>
    `;
    
    if (prepend) {
        tbody.insertBefore(row, tbody.firstChild);
    } else {
        tbody.appendChild(row);
    }
}

// ==========================================================================
// MOCK PHONE EMULATOR ACTIONS
// ==========================================================================

function triggerPhonePushBanner(event) {
    if (!pushBannerTitle || !pushBannerBody || !pushBanner) return;
    pushBannerTitle.textContent = `🚨 ${event.severity} Alert: Bed-01`;
    pushBannerBody.textContent = event.description;
    
    if (event.severity === "CRITICAL" || event.severity === "EMERGENCY") {
        pushBanner.style.borderColor = "var(--clr-danger)";
    } else {
        pushBanner.style.borderColor = "var(--clr-warning)";
    }
    
    pushBanner.classList.add("active");
    
    setTimeout(() => {
        pushBanner.classList.remove("active");
    }, 4500);
}

function appendPhoneNotification(event) {
    if (!phoneNotifs) return;
    const empty = phoneNotifs.querySelector(".phone-empty-state");
    if (empty) empty.remove();
    
    const card = document.createElement("div");
    card.className = `phone-notif-card ${event.severity.toLowerCase()}`;
    card.setAttribute("data-event-id", event.id);
    
    const formattedTime = new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    card.innerHTML = `
        <div class="phone-notif-header">
            <h5>${event.type}</h5>
            <span class="phone-notif-time">${formattedTime}</span>
        </div>
        <p class="phone-notif-body">${event.description}</p>
        ${event.snapshot 
            ? `<div class="phone-notif-snapshot" onclick="showSnapshotModal('${event.snapshot}', '${event.type}', '${event.timestamp}', '${event.description.replace(/'/g, "\\'")}')">
                 <img src="data:image/jpeg;base64,${event.snapshot}" alt="alert snap">
               </div>` 
            : ''}
        <button class="phone-ack-btn" onclick="acknowledgeAlert(${event.id})">Acknowledge</button>
    `;
    
    phoneNotifs.insertBefore(card, phoneNotifs.firstChild);
}

function checkPhoneEmptyState() {
    if (!phoneNotifs) return;
    if (phoneNotifs.children.length === 0) {
        phoneNotifs.innerHTML = `
            <div class="phone-empty-state">
                <span class="material-icons-round">done_all</span>
                <p>No active alerts. Device is synchronized.</p>
            </div>
        `;
    }
}

// ==========================================================================
// MODAL DIALOG PREVIEWS
// ==========================================================================
function showSnapshotModal(snapshotBase64, type, timestamp, desc) {
    if (modalImg) modalImg.src = 'data:image/jpeg;base64,' + snapshotBase64;
    if (modalType) modalType.textContent = type;
    if (modalTime) modalTime.textContent = new Date(timestamp).toLocaleString();
    if (modalDesc) modalDesc.textContent = desc;
    if (snapshotModal) snapshotModal.classList.add("active");
}

function hideSnapshotModal() {
    if (snapshotModal) snapshotModal.classList.remove("active");
}

if (closeModalBtn) {
    closeModalBtn.addEventListener("click", hideSnapshotModal);
}
if (snapshotModal) {
    snapshotModal.addEventListener("click", (e) => {
        if (e.target === snapshotModal) hideSnapshotModal();
    });
}

// ==========================================================================
// UI ACTION INTERACTIVITY & BINDINGS
// ==========================================================================

// 1. Pose Override Buttons
if (poseButtons) {
    poseButtons.addEventListener("click", (e) => {
        const target = e.target;
        if (target.classList.contains("deck-btn")) {
            poseButtons.querySelectorAll(".deck-btn").forEach(btn => btn.classList.remove("active"));
            target.classList.add("active");
            // Send 'auto' to clear override, or the specific pose to force it
            sendOverride({ pose: target.dataset.pose });
        }
    });
}

// 2. O2 Mask Override Buttons
if (o2Buttons) {
    o2Buttons.addEventListener("click", (e) => {
        const target = e.target;
        if (target.classList.contains("deck-btn")) {
            o2Buttons.querySelectorAll(".deck-btn").forEach(btn => btn.classList.remove("active"));
            target.classList.add("active");
            sendOverride({ oxygen_mask: target.dataset.o2 });
        }
    });
}

// 3. Nebulizer Treatment Toggle
if (nebTreatmentToggle) {
    nebTreatmentToggle.addEventListener("change", (e) => {
        sendOverride({ treatment_active: e.target.checked });
    });
}

// 4. Nebulizer Mask Toggle
if (nebMaskToggle) {
    nebMaskToggle.addEventListener("change", (e) => {
        sendOverride({ nebulizer_mask: e.target.checked ? "ON" : "OFF" });
    });
}

// ==========================================================================
// INITIALIZATION
// ==========================================================================
// ==========================================================================
// ADVANCED SAFETY FEATURES (TALK-BACK, INTERCOM, LIGHTS OFF)
// ==========================================================================

// TTS language: 'en' or 'ta' (Tamil)
let ttsLang = 'en';
let cachedVoices = []; // Pre-load voices list

// Pre-load voices as soon as they're available (Chrome async)
function loadVoices() {
    cachedVoices = window.speechSynthesis.getVoices();
}
if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
}

// Pose announcements per language
const TTS_MESSAGES = {
    en: {
        sitting_edge: "Please remain in bed. A nurse has been notified.",
        standing:     "Warning: Please return to bed immediately. Assistance is on the way.",
        outside:      "Warning: Please return to bed immediately. Assistance is on the way."
    },
    ta: {
        sitting_edge: "தயவுசெய்து படுக்கையில் இருங்கள். ஒரு செவிலியர் அறிவிக்கப்பட்டார்.",
        standing:     "எச்சரிக்கை: உடனே படுக்கைக்குத் திரும்புங்கள். உதவி வருகிறது.",
        outside:      "எச்சரிக்கை: உடனே படுக்கைக்குத் திரும்புங்கள். உதவி வருகிறது."
    }
};

let lastAnnouncedPose = null;
let lastTTSTime = 0;  // timestamp of last TTS speak
const TTS_COOLDOWN_MS = 30000; // 30 seconds between same-pose announcements

function checkTalkBack(state) {
    const talkbackToggle = document.getElementById("talkback-toggle");
    if (!talkbackToggle || !talkbackToggle.checked) return;
    
    const currentPose = state.patient_status;
    const now = Date.now();
    
    // Only speak if pose changed OR cooldown has elapsed
    const poseChanged = currentPose !== lastAnnouncedPose;
    const cooldownElapsed = (now - lastTTSTime) > TTS_COOLDOWN_MS;
    
    if (!poseChanged && !cooldownElapsed) return;
    if (currentPose !== "sitting_edge" && currentPose !== "standing" && currentPose !== "outside") {
        lastAnnouncedPose = currentPose;
        return;
    }
    
    lastAnnouncedPose = currentPose;
    lastTTSTime = now;
    
    const msgs = TTS_MESSAGES[ttsLang] || TTS_MESSAGES['en'];
    const msg = msgs[currentPose];
    if (msg) speakTTS(msg);
}

function speakTTS(text) {
    if (!('speechSynthesis' in window)) return;
    
    // Resume audio context if needed (browser policy)
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.88;
    utterance.volume = 1.0;
    
    // Use pre-cached voices — refresh if empty
    if (cachedVoices.length === 0) cachedVoices = window.speechSynthesis.getVoices();
    
    let targetVoice = null;
    if (ttsLang === 'ta') {
        targetVoice = cachedVoices.find(v => v.lang.startsWith('ta'));
    }
    // Fallback to English if Tamil voice not available
    if (!targetVoice) {
        targetVoice = cachedVoices.find(v => v.lang.startsWith('en-IN'))
                   || cachedVoices.find(v => v.lang.startsWith('en'));
    }
    if (targetVoice) utterance.voice = targetVoice;
    
    window.speechSynthesis.speak(utterance);
}

// Language toggle initializer
function initLanguageToggle() {
    const langBtns = document.querySelectorAll('.tts-lang-btn');
    langBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            langBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            ttsLang = btn.dataset.lang;
        });
    });
    
    // When Talk-Back is toggled ON, play a brief test message so user knows it works
    const talkbackToggle = document.getElementById('talkback-toggle');
    if (talkbackToggle) {
        talkbackToggle.addEventListener('change', () => {
            if (talkbackToggle.checked) {
                setTimeout(() => speakTTS(ttsLang === 'ta' ? 'குரல் செயல்படுகிறது' : 'Talk-Back voice is active'), 200);
            } else {
                window.speechSynthesis.cancel();
            }
        });
    }
}

let intercomStream = null;
let intercomSource = null;
let intercomGain = null;
let intercomAnalyser = null;
let visualizerAnimationId = null;
let lastHelpCallTime = 0;

function initIntercom() {
    const intercomToggle = document.getElementById("intercom-toggle");
    if (!intercomToggle) return;
    
    intercomToggle.addEventListener("change", async () => {
        if (intercomToggle.checked) {
            try {
                // AudioContext must be created/resumed inside a user-gesture handler
                if (!audioContext) {
                    audioContext = new (window.AudioContext || window.webkitAudioContext)();
                }
                if (audioContext.state === 'suspended') {
                    await audioContext.resume();
                }
                
                intercomStream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        sampleRate: 44100
                    },
                    video: false
                });
                intercomSource = audioContext.createMediaStreamSource(intercomStream);
                
                // Gain amplification: 3.5x for better pickup
                intercomGain = audioContext.createGain();
                intercomGain.gain.setValueAtTime(3.5, audioContext.currentTime);
                
                intercomAnalyser = audioContext.createAnalyser();
                intercomAnalyser.fftSize = 512;
                intercomAnalyser.smoothingTimeConstant = 0.75;
                
                // Route: mic → gain → analyser → (NOT to speakers, just analysis)
                // To hear locally uncomment: intercomAnalyser.connect(audioContext.destination);
                intercomSource.connect(intercomGain);
                intercomGain.connect(intercomAnalyser);
                // intercomAnalyser.connect(audioContext.destination); // uncomment to hear live
                
                const visCanvas = document.getElementById("voice-visualizer");
                if (visCanvas) {
                    visCanvas.style.display = "block";
                    startVoiceVisualizer(visCanvas);
                }
                console.log("Microphone intercom active.");
            } catch (err) {
                console.error("Failed to access microphone for intercom:", err);
                intercomToggle.checked = false;
                alert("Microphone permission denied. Make sure you're running on localhost or HTTPS and allow mic access in your browser.");
            }
        } else {
            stopIntercom();
        }
    });
}

function stopIntercom() {
    if (intercomStream) {
        intercomStream.getTracks().forEach(track => track.stop());
        intercomStream = null;
    }
    if (intercomSource) { intercomSource.disconnect(); intercomSource = null; }
    if (intercomGain) { intercomGain.disconnect(); intercomGain = null; }
    if (intercomAnalyser) { intercomAnalyser.disconnect(); intercomAnalyser = null; }
    if (visualizerAnimationId) {
        cancelAnimationFrame(visualizerAnimationId);
        visualizerAnimationId = null;
    }
    const visCanvas = document.getElementById("voice-visualizer");
    if (visCanvas) {
        visCanvas.style.display = "none";
    }
}

function startVoiceVisualizer(canvasElement) {
    const canvasCtx = canvasElement.getContext("2d");
    const bufferLength = intercomAnalyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    function draw() {
        if (!intercomAnalyser) return;
        visualizerAnimationId = requestAnimationFrame(draw);
        
        intercomAnalyser.getByteTimeDomainData(dataArray);
        
        canvasCtx.fillStyle = "rgba(20, 24, 28, 0.4)";
        canvasCtx.fillRect(0, 0, canvasElement.width, canvasElement.height);
        
        canvasCtx.lineWidth = 2;
        canvasCtx.strokeStyle = "rgba(0, 230, 118, 0.85)"; // bright neon green wave
        canvasCtx.beginPath();
        
        const sliceWidth = canvasElement.width * 1.0 / bufferLength;
        let x = 0;
        let sumSquares = 0;
        
        for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = v * canvasElement.height / 2;
            
            const deviation = v - 1.0;
            sumSquares += deviation * deviation;
            
            if (i === 0) {
                canvasCtx.moveTo(x, y);
            } else {
                canvasCtx.lineTo(x, y);
            }
            x += sliceWidth;
        }
        
        canvasCtx.lineTo(canvasElement.width, canvasElement.height / 2);
        canvasCtx.stroke();
        
        const rms = Math.sqrt(sumSquares / bufferLength);
        if (rms > 0.08) {
            const now = Date.now();
            if (now - lastHelpCallTime > 10000) {
                lastHelpCallTime = now;
                triggerVoiceHelpCall();
            }
        }
    }
    draw();
}

async function triggerVoiceHelpCall() {
    try {
        const res = await fetch(`${API_BASE}/api/v1/help_call`, {
            method: "POST",
            headers: { "Content-Type": "application/json" }
        });
        const data = await res.json();
        console.log("Voice help call triggered:", data);
    } catch (err) {
        console.error("Failed to trigger voice help call:", err);
    }
}

function initLightsOffControl() {
    const lightsToggle = document.getElementById("lights-off-toggle");
    if (!lightsToggle) return;
    
    lightsToggle.addEventListener("change", (e) => {
        sendOverride({ force_night_vision: e.target.checked });
    });
}

// ==========================================================================
// INITIALIZATION
// ==========================================================================
window.addEventListener("DOMContentLoaded", () => {
    connectWebSocket();
    fetchAlertHistory();
    initIntercom();
    initLightsOffControl();
    initLanguageToggle();
    
    // Ensure talkback is OFF by default (voice is muted on load)
    const talkbackToggle = document.getElementById("talkback-toggle");
    if (talkbackToggle) talkbackToggle.checked = false;
});
