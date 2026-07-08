/* =========================================================================
   MULTILINGUAL SPEECH SYNTHESIS & COACHING QUEUE
   ========================================================================= */
const TAMIL_PROMPTS = {
  welcome: "வரவேற்கிறோம்.",
  standInFront: "தயவுசெய்து கேமரா முன் நின்று கொள்ளுங்கள்.",
  keepVisible: "உங்கள் கையை தெளிவாகக் காட்டுங்கள்.",
  readyBegin: "நீங்கள் தயாராக இருக்கும்போது, சுழற்றத் தொடங்குங்கள்.",
  keepRotating: "அருமை, தொடர்ந்து சுழற்றுங்கள்.",
  oneRotation: "ஒரு முழு சுற்று முடிந்தது. அருமை!",
  multiRotations: (n) => `அருமை! ${n} சுற்றுகள் முடிந்துள்ளன.`,
  partialRotation: "பகுதி சுழற்சி கண்டறியப்பட்டது. தயவுசெய்து முழு சுற்றை முடிக்கவும்.",
  movementStopped: "தயவுசெய்து உங்கள் கையைத் தொடர்ந்து சுழற்றுங்கள்.",
  handNotVisible: "உங்கள் கை கேமராவில் தெரியவில்லை. தயவுசெய்து உங்கள் கையை கேமராவுக்குள் வைக்கவும்.",
  wrongHand: "தயவுசெய்து தேர்ந்தெடுக்கப்பட்ட கையைப் பயன்படுத்தவும்.",
  trackingLost: "கண்காணிப்பு துண்டிக்கப்பட்டது. தயவுசெய்து உங்கள் கையை மீண்டும் சரியான இடத்தில் வைக்கவும்.",
  tooFast: "தயவுசெய்து இன்னும் மெதுவாகச் சுழற்றுங்கள்.",
  tooSlow: "நீங்கள் இன்னும் கொஞ்சம் வேகமாகச் சுழற்றலாம்.",
  exerciseCompleted: "பயிற்சி வெற்றிகரமாக முடிந்தது. மிகச் சிறந்த வேலை!",
  directionChanged: "திசை மாறிவிட்டது. மீண்டும் சுற்றவும்.",
  repIncorrect: "தவறான முறை. கையை வட்ட வடிவமாக மட்டுமே சுற்றவும்.",

  langConfirmTamil: "தமிழ் குரல் வழிகாட்டி செயல்படுத்தப்பட்டது.",
  roleGate: "தொடர உங்கள் பங்கைத் தேர்ந்தெடுக்கவும்.",
  patientLogin: "நோயாளி உள்நுழைவு செய்யப்பட்டுள்ளது.",
  therapistLogin: "சிகிச்சையாளர் உள்நுழைவு செய்யப்பட்டுள்ளது.",
  cameraIdle: "கேமரா தயாராக உள்ளது.",
  cameraStart: "கேமரா ஆன் செய்யப்பட்டுள்ளது. தயவுசெய்து பின்னால் தள்ளி நில்லுங்கள்.",
  holdStill: "அப்படியே அசையாமல் நில்லுங்கள். ஆரம்ப நிலையை கணக்கிடுகிறோம்.",
  calibSuccess: "நீங்கள் தயாராக இருக்கும்போது, சுழற்றத் தொடங்குங்கள்.",
  sessionSaved: "பயிற்சி முடிந்தது. உங்கள் விவரங்கள் சேமிக்கப்பட்டது.",
  recalibrating: "மீண்டும் கணக்கிடப்படுகிறது."
};

const ENGLISH_PROMPTS = {
  welcome: "Welcome.",
  standInFront: "Please stand in front of the camera.",
  keepVisible: "Keep your hand clearly visible.",
  readyBegin: "When you are ready, begin the rotation.",
  keepRotating: "Good, keep rotating.",
  oneRotation: "Excellent! One rotation completed.",
  multiRotations: (n) => `Great! ${n} rotations completed.`,
  partialRotation: "Partial rotation detected. Please complete the full rotation.",
  movementStopped: "Please continue your hand rotation.",
  handNotVisible: "Your hand is not visible. Please place your hand inside the camera view.",
  wrongHand: "Please use the selected hand.",
  trackingLost: "Tracking lost. Please reposition your hand.",
  tooFast: "Please rotate more slowly.",
  tooSlow: "You can rotate a little faster.",
  exerciseCompleted: "Excellent work! Exercise completed successfully.",
  directionChanged: "Direction changed. Please start again.",
  repIncorrect: "Incorrect movement. Please rotate your hand in a circular path.",

  langConfirmEnglish: "English voice guidance active.",
  roleGate: "Please select your role to continue.",
  patientLogin: "Patient signed in successfully.",
  therapistLogin: "Therapist signed in successfully.",
  cameraIdle: "Camera is ready.",
  cameraStart: "Camera is turned on. Please step back to show your full arm.",
  holdStill: "Hold still. We are calibrating your starting position.",
  calibSuccess: "When you are ready, begin the rotation.",
  sessionSaved: "Exercise completed. Your session details are saved.",
  recalibrating: "Recalibrating starting position."
};

// Global settings initialized from localStorage
let configLanguage = 'en';
try {
  const savedLang = localStorage.getItem('arc_language');
  if (savedLang) configLanguage = savedLang;
} catch (e) {}

let configMuted = false;
try {
  const savedMuted = localStorage.getItem('arc_muted');
  if (savedMuted !== null) configMuted = savedMuted === '1';
} catch (e) {}

let configTheme = 'light';
try {
  const savedTheme = localStorage.getItem('arc_theme');
  if (savedTheme) configTheme = savedTheme;
} catch (e) {}

// Ensure voices are loaded on voiceschanged event
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
  }
}

let speechQueue = [];
let speechTimeout = null;
let speechSafetyTimeout = null;
let synthSpeaking = false;
let activeUtterances = []; // Prevent browser garbage collection from cutting off active speech
let lastWrongHandSpokenTime = 0;

function speak(promptKey, arg = null) {
  if (configMuted) return;

  const prompts = configLanguage === 'ta' ? TAMIL_PROMPTS : ENGLISH_PROMPTS;
  let text = prompts[promptKey];
  if (typeof text === 'function') {
    text = text(arg);
  }
  if (!text) return;

  enqueueSpeech(text, promptKey);
}

function enqueueSpeech(text, key) {
  // Prevent duplicate messages queued concurrently
  if (speechQueue.some(item => item.key === key)) {
    return;
  }

  // Prioritize critical events by filtering out transient warnings
  if (key === 'countFull' || key === 'sessionSaved' || key === 'calibSuccess' || key === 'exerciseCompleted') {
    speechQueue = speechQueue.filter(item => item.key !== 'armNotDetected' && item.key !== 'directionChanged' && item.key !== 'holdStill' && item.key !== 'handNotVisible' && item.key !== 'trackingLost');
  }

  speechQueue.push({ text, key });
  processSpeechQueue();
}

function processSpeechQueue() {
  const synth = window.speechSynthesis;
  if (!synth || speechQueue.length === 0 || synthSpeaking) return;

  if (synth.speaking) {
    if (!speechTimeout) {
      speechTimeout = setTimeout(processSpeechQueue, 250);
    }
    return;
  }

  const nextSpeech = speechQueue.shift();
  synthSpeaking = true;

  const utterance = new SpeechSynthesisUtterance(nextSpeech.text);
  activeUtterances.push(utterance); // Prevent garbage collection

  if (configLanguage === 'ta') {
    utterance.lang = 'ta-IN';
    utterance.rate = 0.72; // Paced slowly for clear Tamil pronunciation
    const voices = synth.getVoices();
    const tamilVoice = voices.find(v => v.lang.startsWith('ta'));
    if (tamilVoice) utterance.voice = tamilVoice;
  } else {
    utterance.lang = 'en-US';
    utterance.rate = 0.70; // Paced slowly for elderly patients
    const voices = synth.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en'));
    if (englishVoice) utterance.voice = englishVoice;
  }

  utterance.pitch = 1.0;

  // Set safety watchdog timeout (10 seconds max per utterance) to recover from browser hangs
  if (speechSafetyTimeout) clearTimeout(speechSafetyTimeout);
  speechSafetyTimeout = setTimeout(() => {
    console.warn("SpeechSynthesis watchdog timeout triggered. Recovering...");
    const idx = activeUtterances.indexOf(utterance);
    if (idx > -1) activeUtterances.splice(idx, 1);
    synth.cancel();
    synthSpeaking = false;
    processSpeechQueue();
  }, 10000);

  utterance.onend = () => {
    if (speechSafetyTimeout) {
      clearTimeout(speechSafetyTimeout);
      speechSafetyTimeout = null;
    }
    const idx = activeUtterances.indexOf(utterance);
    if (idx > -1) activeUtterances.splice(idx, 1);
    
    // Leave a 1.5-second silence gap before the next voice command
    setTimeout(() => {
      synthSpeaking = false;
      processSpeechQueue();
    }, 1500);
  };

  utterance.onerror = (e) => {
    console.error("SpeechSynthesis error:", e);
    if (speechSafetyTimeout) {
      clearTimeout(speechSafetyTimeout);
      speechSafetyTimeout = null;
    }
    const idx = activeUtterances.indexOf(utterance);
    if (idx > -1) activeUtterances.splice(idx, 1);
    synthSpeaking = false;
    processSpeechQueue();
  };

  synth.speak(utterance);
}

function stopAllSpeech() {
  speechQueue = [];
  if (speechTimeout) {
    clearTimeout(speechTimeout);
    speechTimeout = null;
  }
  if (speechSafetyTimeout) {
    clearTimeout(speechSafetyTimeout);
    speechSafetyTimeout = null;
  }
  const synth = window.speechSynthesis;
  if (synth) {
    synth.cancel();
  }
  activeUtterances = [];
  synthSpeaking = false;
}

/* =========================================================================
   STORAGE ABSTRACTION
   Uses the Claude artifact window.storage API when available (shared across
   patient/therapist sessions). Falls back to localStorage when this file is
   self-hosted outside that environment — note that fallback only syncs
   within the same browser, not across devices.
   ========================================================================= */
const Storage = {
  hasCloud: (typeof window !== 'undefined' && !!window.storage),
  async get(key, shared = true) {
    if (this.hasCloud) {
      try { const r = await window.storage.get(key, shared); return r ? JSON.parse(r.value) : null; }
      catch (e) { return null; }
    }
    try {
      const raw = localStorage.getItem((shared ? 'shared:' : 'local:') + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },
  async set(key, value, shared = true) {
    if (this.hasCloud) {
      try { await window.storage.set(key, JSON.stringify(value), shared); return true; }
      catch (e) { return false; }
    }
    try { localStorage.setItem((shared ? 'shared:' : 'local:') + key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
};

/* =========================================================================
   CONFIG
   ========================================================================= */
const CFG = {
  calibWindowMs: 700,
  calibMoveTol: 0.025,
  minReferenceRadius: 0.05,
  leaveStartRatio: 0.32,
  reversalDegPerFrame: 5,
  reversalFrames: 4,
  radiusTolerance: 0.5,
  nonCircularAbortAfter: 8,
  returnToleranceRatio: 0.45,
  minVisibility: 0.5,
  checkpointDeg: 30,
};
const LM = { LS: 11, RS: 12, LE: 13, RE: 14, LW: 15, RW: 16 };

/* Handedness mapping: on most front-camera setups, the raw (unmirrored) frame
   fed to the pose model reports anatomical sides in a way that ends up
   crossed once the preview is mirrored for a natural selfie view — a
   person's own left arm ends up driving the "Right Arm" panel. Default to
   the swapped mapping (matches the mirrored view most people expect); a
   toggle lets it be flipped back per-device if a particular camera/browser
   behaves the other way. Preference is remembered per browser.
   ========================================================================= */
let handSwap = true;
try {
  const saved = localStorage.getItem('arc_hand_swap');
  if (saved !== null) handSwap = saved === '1';
} catch (e) {}

function currentSideMap() {
  return handSwap
    ? { left: { s: LM.RS, e: LM.RE, w: LM.RW }, right: { s: LM.LS, e: LM.LE, w: LM.LW } }
    : { left: { s: LM.LS, e: LM.LE, w: LM.LW }, right: { s: LM.RS, e: LM.RE, w: LM.RW } };
}

/* =========================================================================
   ROTATION TRACKER
   ========================================================================= */
class RotationTracker {
  constructor(side) {
    this.side = side;
    this.state = 'idle';
    this.calibBuffer = [];
    this.referenceAngle = null;
    this.referenceRadius = null;
    this.startPoint = null;
    this.direction = null;
    this.relAngle = 0;
    this.lastRawAngle = null;
    this.checkpointIndex = 0;
    this.reversalStreak = 0;
    this.badRadiusStreak = 0;
    this.angleDeltaHistory = [];
    this.radiusHistory = [];
    this.timeHistory = [];
    this.trail = [];
    this.message = 'Waiting for arm';
    this.currentAngleDisplay = 0;
    this.lastSeen = 0;
    this.stats = { full: 0, partial: 0, cw: 0, ccw: 0, incorrect: 0, accSum: 0, accCount: 0, reps: [] };
    this.lastSpokenState = null;
    this.lastSpeedWarningTime = 0;
    this.lastMovementTime = 0;
    this.lastSpokenWarning = null;
  }
  reset(toIdle) {
    this.state = toIdle ? 'idle' : 'calibrating';
    this.calibBuffer = [];
    this.direction = null;
    this.relAngle = 0;
    this.lastRawAngle = null;
    this.checkpointIndex = 0;
    this.reversalStreak = 0;
    this.badRadiusStreak = 0;
    this.angleDeltaHistory = [];
    this.radiusHistory = [];
    this.timeHistory = [];
    this.lastSpokenState = null;
    this.lastSpeedWarningTime = 0;
    this.lastMovementTime = 0;
    this.lastSpokenWarning = null;
  }
  notVisible() {
    this.message = 'Not detected';
    if (Date.now() - this.lastSeen > 1200 && this.state !== 'idle') {
      if (this.lastSpokenState !== 'notVisible') {
        speak('handNotVisible');
        this.lastSpokenState = 'notVisible';
      }
      this.reset(true);
    }
  }
  lostTracking() {
    this.message = 'Tracking lost';
    if (Date.now() - this.lastSeen > 1200 && this.state !== 'idle') {
      if (this.lastSpokenState !== 'trackingLost') {
        speak('trackingLost');
        this.lastSpokenState = 'trackingLost';
      }
      this.reset(true);
    }
  }
  update(shoulder, wrist, now) {
    this.lastSeen = now;
    const dx = wrist.x - shoulder.x, dy = wrist.y - shoulder.y;
    const radius = Math.hypot(dx, dy);
    let rawAngle = Math.atan2(-dy, dx) * 180 / Math.PI;
    if (rawAngle < 0) rawAngle += 360;

    this.trail.push({ x: wrist.x, y: wrist.y, t: now });
    while (this.trail.length && now - this.trail[0].t > 1600) this.trail.shift();

    if (radius < CFG.minReferenceRadius && this.state === 'idle') {
      this.message = 'Extend arm to calibrate';
      return;
    }
    if (this.state === 'idle') {
      this.state = 'calibrating';
      this.calibBuffer = [];
    }

    if (this.state === 'calibrating') {
      if (this.lastSpokenState !== 'calibrating') {
        speak('holdStill');
        this.lastSpokenState = 'calibrating';
      }
      this.calibBuffer.push({ x: wrist.x, y: wrist.y, r: radius, a: rawAngle, t: now });
      while (this.calibBuffer.length && now - this.calibBuffer[0].t > CFG.calibWindowMs) this.calibBuffer.shift();
      if (this.calibBuffer.length > 4) {
        const xs = this.calibBuffer.map(p => p.x), ys = this.calibBuffer.map(p => p.y);
        const spread = Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys);
        const span = now - this.calibBuffer[0].t;
        if (spread < CFG.calibMoveTol * 2 && span >= CFG.calibWindowMs * 0.85) {
          this.referenceAngle = rawAngle;
          this.referenceRadius = Math.max(radius, CFG.minReferenceRadius);
          this.startPoint = { x: wrist.x, y: wrist.y };
          this.state = 'locked';
          this.message = 'Start Position Locked';
          speak('calibSuccess');
          this.lastSpokenState = 'locked';
        } else { this.message = 'Hold still to calibrate…'; }
      } else { this.message = 'Hold still to calibrate…'; }
      return;
    }

    if (this.state === 'locked') {
      const dist = Math.hypot(wrist.x - this.startPoint.x, wrist.y - this.startPoint.y);
      if (dist > this.referenceRadius * CFG.leaveStartRatio) {
        this.state = 'tracking';
        this.relAngle = 0;
        this.lastRawAngle = rawAngle;
        this.direction = null;
        this.checkpointIndex = 0;
        this.reversalStreak = 0;
        this.badRadiusStreak = 0;
        this.angleDeltaHistory = [];
        this.radiusHistory = [radius];
        this.timeHistory = [now];
        this.lastSpeedWarningTime = 0;
        this.lastMovementTime = now;
        this.lastSpokenWarning = null;
        this.message = 'Tracking rotation…';
        speak('keepRotating');
        this.lastSpokenState = 'tracking';
      } else { this.message = 'Start Position Locked'; }
      return;
    }

    if (this.state === 'tracking') {
      let delta = rawAngle - this.lastRawAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      this.lastRawAngle = rawAngle;

      const dirSign = Math.sign(delta);
      if (Math.abs(delta) > 1.2) {
        this.lastMovementTime = now;
        this.lastSpokenWarning = null;
        if (this.direction === null) {
          const detectedDir = delta > 0 ? 'ccw' : 'cw';
          if (configDirection !== 'auto' && detectedDir !== configDirection) {
            this._abortRep('direction_mismatch');
            return;
          }
          this.direction = detectedDir;
        } else {
          const currentSign = this.direction === 'ccw' ? 1 : -1;
          if (dirSign !== 0 && dirSign !== currentSign && Math.abs(delta) > CFG.reversalDegPerFrame * 0.4) {
            this.reversalStreak++;
          } else {
            this.reversalStreak = Math.max(0, this.reversalStreak - 1);
          }
        }
      }

      // Check if movement stopped
      if (now - this.lastMovementTime > 4000) {
        if (this.lastSpokenWarning !== 'movementStopped') {
          speak('movementStopped');
          this.lastSpokenWarning = 'movementStopped';
        }
      }

      this.relAngle += delta;
      this.angleDeltaHistory.push(delta);
      this.radiusHistory.push(radius);
      this.timeHistory.push(now);

      // Speed warning check
      if (this.timeHistory.length > 10) {
        const recentTime = (now - this.timeHistory[this.timeHistory.length - 10]) / 1000;
        if (recentTime > 0.1) {
          const recentAngles = this.angleDeltaHistory.slice(-10);
          const sumAngle = recentAngles.reduce((a, b) => a + Math.abs(b), 0);
          const vel = sumAngle / recentTime; // degrees per second
          
          if (vel > 280) { // Too fast
            if (now - this.lastSpeedWarningTime > 8000) {
              speak('tooFast');
              this.lastSpeedWarningTime = now;
            }
          } else if (vel < 45 && vel > 2) { // Too slow
            if (now - this.lastSpeedWarningTime > 8000) {
              speak('tooSlow');
              this.lastSpeedWarningTime = now;
            }
          }
        }
      }

      const dev = Math.abs(radius - this.referenceRadius) / this.referenceRadius;
      if (dev > CFG.radiusTolerance) this.badRadiusStreak++; else this.badRadiusStreak = Math.max(0, this.badRadiusStreak - 1);

      const absAngle = Math.abs(this.relAngle);
      const expectedCp = Math.min(12, Math.floor(absAngle / CFG.checkpointDeg));
      if (expectedCp > this.checkpointIndex) {
        this.checkpointIndex = expectedCp;
        this.message = this.checkpointIndex >= 12 ? 'Checkpoint 360°' : `Checkpoint ${this.checkpointIndex * 30}°`;
      }
      this.currentAngleDisplay = absAngle % 360;

      if (this.reversalStreak >= CFG.reversalFrames) {
        this._abortRep('reversal');
        return;
      }
      if (this.badRadiusStreak >= CFG.nonCircularAbortAfter) {
        this._abortRep('noncircular');
        return;
      }

      if (absAngle >= 360) {
        const distFromStart = Math.hypot(wrist.x - this.startPoint.x, wrist.y - this.startPoint.y);
        if (distFromStart <= this.referenceRadius * CFG.returnToleranceRatio) {
          this._completeRep(true);
        } else {
          this.message = 'Return to Starting Position';
          this._completeRep(false);
        }
      }
      return;
    }
  }
  _abortRep(reason) {
    if (reason === 'reversal' || reason === 'direction_mismatch') {
      speak('directionChanged');
    } else if (this.checkpointIndex < 4) {
      this.stats.incorrect++;
      this.message = reason === 'noncircular' ? 'Not Circular — Incorrect Attempt' : 'Incorrect Attempt';
      speak('repIncorrect');
    } else {
      this.stats.partial++;
      this.message = 'Direction Changed — Restart Rotation';
      speak('partialRotation');
    }
    this.reset(false);
  }
  _completeRep(full) {
    const quality = this._computeQuality();
    if (full) {
      this.stats.full++;
      if (this.direction === 'cw') this.stats.cw++; else this.stats.ccw++;
      this.stats.accSum += quality.overall;
      this.stats.accCount++;
      this.stats.reps.push({ full: true, dir: this.direction, ...quality });
      this.message = `Rep complete — ${this.direction === 'cw' ? 'Clockwise' : 'Anti-clockwise'}`;
      
      if (this.stats.full >= configTargetReps) {
        speak('exerciseCompleted');
        setTimeout(() => {
          const stopBtn = document.getElementById('stopBtn');
          if (stopBtn && stopBtn.style.display !== 'none') {
            stopBtn.click();
          }
        }, 1500);
      } else {
        if (this.stats.full === 1) {
          speak('oneRotation');
        } else {
          speak('multiRotations', this.stats.full);
        }
      }
    } else {
      this.stats.partial++;
      this.stats.reps.push({ full: false, dir: this.direction, ...quality });
      speak('partialRotation');
    }
    this.reset(false);
    this.state = 'calibrating';
  }
  _computeQuality() {
    const radiusScore = 1 - Math.min(1, this.radiusHistory.reduce((a, r) => a + Math.abs(r - this.referenceRadius) / this.referenceRadius, 0) / this.radiusHistory.length);
    const maxErr = Math.max(...this.radiusHistory.map(r => Math.abs(r - this.referenceRadius))) / this.referenceRadius;
    const absDeltas = this.angleDeltaHistory.map(d => Math.abs(d));
    const meanD = absDeltas.reduce((a, b) => a + b, 0) / Math.max(1, absDeltas.length);
    const varD = absDeltas.reduce((a, d) => a + (d - meanD) * (d - meanD), 0) / Math.max(1, absDeltas.length);
    const smoothness = 1 - Math.min(1, Math.sqrt(varD) / Math.max(1, meanD));
    const totalTime = (this.timeHistory[this.timeHistory.length - 1] - this.timeHistory[0]) / 1000;
    const angularVelocity = totalTime > 0 ? 360 / totalTime : 0;
    const circularityPct = Math.round(radiusScore * 100);
    const smoothnessPct = Math.round(smoothness * 100);
    const overall = Math.round((circularityPct * 0.60) + (smoothnessPct * 0.40));
    return {
      avgRadius: this.radiusHistory.reduce((a, b) => a + b, 0) / this.radiusHistory.length,
      maxRadiusErrorPct: maxErr * 100,
      avgAngularVelocity: angularVelocity,
      smoothnessPct,
      circularityPct,
      trajectoryAccuracyPct: circularityPct,
      overall
    };
  }
  avgAccuracy() {
    return this.stats.accCount ? this.stats.accSum / this.stats.accCount : null;
  }
}

/* =========================================================================
   GAUGE (SVG radar dial)
   ========================================================================= */
function buildGauge(container, colorHex) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  const cx = 100, cy = 100, rOuter = 88, rInner = 68;
  function polar(cx, cy, r, deg) { const rad = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]; }

  const ring = document.createElementNS(NS, 'circle');
  ring.setAttribute('cx', cx); ring.setAttribute('cy', cy); ring.setAttribute('r', rOuter);
  ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', '#202C2F'); ring.setAttribute('stroke-width', '1.5');
  svg.appendChild(ring);

  const ticks = [];
  for (let i = 0; i < 12; i++) {
    const deg = i * 30;
    const [x1, y1] = polar(cx, cy, rOuter, deg);
    const [x2, y2] = polar(cx, cy, rOuter - 10, deg);
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', x1); line.setAttribute('y1', y1); line.setAttribute('x2', x2); line.setAttribute('y2', y2);
    line.setAttribute('stroke', '#3A4C4F'); line.setAttribute('stroke-width', '2');
    svg.appendChild(line); ticks.push(line);
  }

  const circumference = 2 * Math.PI * rInner;
  const track = document.createElementNS(NS, 'circle');
  track.setAttribute('cx', cx); track.setAttribute('cy', cy); track.setAttribute('r', rInner);
  track.setAttribute('fill', 'none'); track.setAttribute('stroke', '#1A2426'); track.setAttribute('stroke-width', '5');
  svg.appendChild(track);

  const progress = document.createElementNS(NS, 'circle');
  progress.setAttribute('cx', cx); progress.setAttribute('cy', cy); progress.setAttribute('r', rInner);
  progress.setAttribute('fill', 'none'); progress.setAttribute('stroke', colorHex);
  progress.setAttribute('stroke-width', '5'); progress.setAttribute('stroke-linecap', 'round');
  progress.setAttribute('transform', `rotate(-90 ${cx} ${cy})`);
  progress.setAttribute('stroke-dasharray', `0 ${circumference}`);
  progress.style.transition = 'stroke-dasharray .08s linear';
  svg.appendChild(progress);

  const [sx, sy] = polar(cx, cy, rOuter, 0);
  const startDot = document.createElementNS(NS, 'circle');
  startDot.setAttribute('cx', sx); startDot.setAttribute('cy', sy); startDot.setAttribute('r', 3);
  startDot.setAttribute('fill', colorHex);
  svg.appendChild(startDot);

  const needle = document.createElementNS(NS, 'line');
  needle.setAttribute('x1', cx); needle.setAttribute('y1', cy);
  needle.setAttribute('x2', cx); needle.setAttribute('y2', cy - rOuter + 6);
  needle.setAttribute('stroke', colorHex); needle.setAttribute('stroke-width', '2.5'); needle.setAttribute('stroke-linecap', 'round');
  needle.style.transition = 'transform .08s linear'; needle.style.transformOrigin = `${cx}px ${cy}px`;
  svg.appendChild(needle);

  const hub = document.createElementNS(NS, 'circle');
  hub.setAttribute('cx', cx); hub.setAttribute('cy', cy); hub.setAttribute('r', 4); hub.setAttribute('fill', colorHex);
  svg.appendChild(hub);

  container.appendChild(svg);
  return { svg, needle, progress, ticks, circumference };
}

function updateGauge(g, angleDeg, checkpointIndex) {
  g.needle.style.transform = `rotate(${angleDeg}deg)`;
  const frac = Math.min(1, checkpointIndex / 12);
  g.progress.setAttribute('stroke-dasharray', `${frac * g.circumference} ${g.circumference}`);
}

/* =========================================================================
   APP / ROUTER STATE
   ========================================================================= */
const trackerL = new RotationTracker('left');
const trackerR = new RotationTracker('right');
const gaugeL = buildGauge(document.getElementById('gaugeWrapL'), 'var(--left)');
const gaugeR = buildGauge(document.getElementById('gaugeWrapR'), 'var(--right)');

let sessionStartTime = null;
let running = false;
let currentPatient = null;     // {id, name}
let currentTherapist = null;   // {name}
let configArm = 'auto'; // 'auto', 'both', 'left', 'right'
let configDirection = 'auto'; // 'auto', 'cw', 'ccw'
let configTargetReps = 10;

const views = ['view-gate', 'view-patient-login', 'view-patient-dashboard', 'view-patient-setup', 'view-therapist-login', 'view-tracker', 'view-dashboard', 'view-detail'];
function showView(id) {
  views.forEach(v => {
    const el = document.getElementById(v);
    if (el) el.classList.toggle('active', v === id);
  });
  document.getElementById('statusPill').style.display = (id === 'view-tracker') ? 'flex' : 'none';
}

function updateRoleBadge() {
  const badge = document.getElementById('roleBadge');
  const span = badge.querySelector('span');
  if (currentPatient) {
    badge.style.display = 'flex';
    span.innerHTML = `<span class="tag patient">Patient</span> <b>${escapeHtml(currentPatient.name)}</b>`;
  } else if (currentTherapist) {
    badge.style.display = 'flex';
    span.innerHTML = `<span class="tag therapist">Therapist</span> <b>${escapeHtml(currentTherapist.name)}</b>`;
  } else {
    badge.style.display = 'none';
  }
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function slugify(s) { return String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'patient'; }
function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function stopCameraIfRunning() {
  if (running && camera) { camera.stop(); running = false; }
  document.getElementById('statusDot').classList.remove('live');
  document.getElementById('statusText').textContent = 'Camera idle';
}

/* ---- Navigation wiring ---- */
document.getElementById('brandHome').addEventListener('click', goHome);
document.getElementById('switchRoleBtn').addEventListener('click', goHome);
function goHome() {
  stopCameraIfRunning();
  currentPatient = null; currentTherapist = null; currentDetailPatientId = null;
  updateRoleBadge();
  showView('view-gate');
  speak(TAMIL_PROMPTS.welcome);
}

document.getElementById('roleCardPatient').addEventListener('click', () => {
  showView('view-patient-login');
});
document.getElementById('roleCardTherapist').addEventListener('click', () => {
  showView('view-therapist-login');
});
document.getElementById('patientBackBtn').addEventListener('click', () => showView('view-gate'));
document.getElementById('therapistBackBtn').addEventListener('click', () => showView('view-gate'));

let idManuallyEdited = false;
document.getElementById('patientIdInput').addEventListener('input', () => { idManuallyEdited = true; });
document.getElementById('patientNameInput').addEventListener('input', (e) => {
  if (!idManuallyEdited) document.getElementById('patientIdInput').value = slugify(e.target.value);
});

document.getElementById('patientLoginBtn').addEventListener('click', async () => {
  const name = document.getElementById('patientNameInput').value.trim();
  let id = document.getElementById('patientIdInput').value.trim();
  if (!name) { document.getElementById('patientNameInput').focus(); return; }
  if (!id) id = slugify(name);
  id = slugify(id);
  currentPatient = { id, name };

  const index = (await Storage.get('patients_index', true)) || [];
  const existing = index.find(p => p.id === id);
  if (!existing) {
    index.push({ id, name, createdAt: Date.now(), lastSessionAt: null, sessionCount: 0, lastAccuracy: null, lastFull: 0 });
    await Storage.set('patients_index', index, true);
  } else if (existing.name !== name) {
    existing.name = name;
    await Storage.set('patients_index', index, true);
  }

  document.getElementById('patientWhoName').textContent = name;
  document.getElementById('patientWhoId').textContent = `ID: ${id}`;
  document.getElementById('saveNote').classList.remove('show');
  document.getElementById('summary').classList.remove('show');
  resetTrackerUiForNewSession();
  updateRoleBadge();
  await loadPatientDashboard();
  showView('view-patient-dashboard');
  speak('patientLogin');
});

document.getElementById('therapistLoginBtn').addEventListener('click', async () => {
  const name = document.getElementById('therapistNameInput').value.trim();
  if (!name) { document.getElementById('therapistNameInput').focus(); return; }
  currentTherapist = { name };
  document.getElementById('therapistWhoName').textContent = name;
  updateRoleBadge();
  showView('view-dashboard');
  await loadDashboard();
  speak('therapistLogin');
});

document.getElementById('refreshDashBtn').addEventListener('click', loadDashboard);
document.getElementById('detailBackBtn').addEventListener('click', () => { showView('view-dashboard'); loadDashboard(); });

/* =========================================================================
   CAMERA / MEDIAPIPE
   ========================================================================= */
const videoEl = document.createElement('video');
videoEl.setAttribute('playsinline', '');
const canvas = document.getElementById('output');
const ctx = canvas.getContext('2d');

const pose = new Pose({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/${file}` });
pose.setOptions({ modelComplexity: 1, smoothLandmarks: true, enableSegmentation: false, minDetectionConfidence: 0.6, minTrackingConfidence: 0.6 });
pose.onResults(onResults);
let camera = null;

function resetTrackerUiForNewSession() {
  trackerL.stats = { full: 0, partial: 0, cw: 0, ccw: 0, incorrect: 0, accSum: 0, accCount: 0, reps: [] };
  trackerR.stats = { full: 0, partial: 0, cw: 0, ccw: 0, incorrect: 0, accSum: 0, accCount: 0, reps: [] };
  trackerL.reset(true); trackerR.reset(true);
  document.getElementById('idleMsg').style.display = 'flex';
  document.getElementById('startBtn').textContent = 'Start Camera';
  document.getElementById('stopBtn').style.display = 'none';
  document.getElementById('recalBtn').style.display = 'none';
  sessionStartTime = null;
  updateDashboard();
}

document.getElementById('startBtn').addEventListener('click', async () => {
  document.getElementById('idleMsg').style.display = 'none';
  document.getElementById('stopBtn').style.display = 'inline-block';
  document.getElementById('recalBtn').style.display = 'inline-block';
  document.getElementById('statusDot').classList.add('live');
  document.getElementById('statusText').textContent = 'Tracking live';
  document.getElementById('summary').classList.remove('show');
  document.getElementById('saveNote').classList.remove('show');
  sessionStartTime = Date.now();
  running = true;
  camera = new Camera(videoEl, { onFrame: async () => { await pose.send({ image: videoEl }); }, width: 640, height: 480 });
  camera.start();
  stopAllSpeech();
  speak('welcome');
  speak('standInFront');
  speak('keepVisible');
});

document.getElementById('recalBtn').addEventListener('click', () => {
  trackerL.reset(true);
  trackerR.reset(true);
  speak('recalibrating');
});

function setSwapUI() {
  const state = document.getElementById('swapState');
  if (state) state.textContent = handSwap ? 'ON' : 'OFF';
}
document.getElementById('swapBtn').addEventListener('click', () => {
  handSwap = !handSwap;
  try { localStorage.setItem('arc_hand_swap', handSwap ? '1' : '0'); } catch (e) {}
  // a mid-rep swap would corrupt in-flight state, so reset both trackers cleanly
  trackerL.reset(true); trackerR.reset(true);
  setSwapUI();
});
setSwapUI();

document.getElementById('stopBtn').addEventListener('click', async () => {
  running = false;
  if (camera) camera.stop();
  document.getElementById('statusDot').classList.remove('live');
  document.getElementById('statusText').textContent = 'Session ended';
  document.getElementById('idleMsg').style.display = 'flex';
  document.getElementById('startBtn').textContent = 'Restart Camera';
  document.getElementById('stopBtn').style.display = 'none';
  document.getElementById('recalBtn').style.display = 'none';

  const record = buildSessionRecord();
  renderSummary('summaryGrid', record);
  document.getElementById('summary').classList.add('show');
  await saveSession(record);
  document.getElementById('saveNote').classList.add('show');
  
  const completed = (trackerL.stats.full >= configTargetReps || trackerR.stats.full >= configTargetReps);
  if (!completed) {
    speak('sessionSaved');
  }
});

function onResults(results) {
  canvas.width = results.image.width;
  canvas.height = results.image.height;
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width, 0); ctx.scale(-1, 1);
  ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
  ctx.restore();

  const lm = results.poseLandmarks;
  const now = Date.now();
  if (lm) {
    const map = currentSideMap();
    
    // Wrong Hand Detection
    const leftWrist = lm[map.left.w];
    const rightWrist = lm[map.right.w];
    const leftShoulder = lm[map.left.s];
    const rightShoulder = lm[map.right.s];

    if (configArm === 'left' && rightWrist && rightShoulder && rightWrist.visibility > 0.5 && rightShoulder.visibility > 0.5) {
      const dx = rightWrist.x - rightShoulder.x;
      const dy = rightWrist.y - rightShoulder.y;
      const rRad = Math.hypot(dx, dy);
      if (rRad > 0.15 && (!leftWrist || leftWrist.visibility < 0.3)) {
        if (now - lastWrongHandSpokenTime > 10000) {
          speak('wrongHand');
          lastWrongHandSpokenTime = now;
        }
      }
    } else if (configArm === 'right' && leftWrist && leftShoulder && leftWrist.visibility > 0.5 && leftShoulder.visibility > 0.5) {
      const dx = leftWrist.x - leftShoulder.x;
      const dy = leftWrist.y - leftShoulder.y;
      const lRad = Math.hypot(dx, dy);
      if (lRad > 0.15 && (!rightWrist || rightWrist.visibility < 0.3)) {
        if (now - lastWrongHandSpokenTime > 10000) {
          speak('wrongHand');
          lastWrongHandSpokenTime = now;
        }
      }
    }

    if (configArm === 'both' || configArm === 'auto' || configArm === 'left') {
      processSide(trackerL, lm[map.left.s], lm[map.left.w], now);
    } else {
      trackerL.notVisible();
    }
    if (configArm === 'both' || configArm === 'auto' || configArm === 'right') {
      processSide(trackerR, lm[map.right.s], lm[map.right.w], now);
    } else {
      trackerR.notVisible();
    }
    drawSkeleton(lm, map);
  } else { 
    trackerL.notVisible(); 
    trackerR.notVisible(); 
  }
  updateDashboard();
}

function processSide(tracker, shoulder, wrist, now) {
  if (!shoulder || !wrist) { tracker.notVisible(); return; }
  if (shoulder.visibility < CFG.minVisibility || wrist.visibility < CFG.minVisibility) { tracker.lostTracking(); return; }
  tracker.update(shoulder, wrist, now);
}

function drawSkeleton(lm, map) {
  const w = canvas.width, h = canvas.height;
  ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1);
  function pt(p) { return [p.x * w, p.y * h]; }
  function drawArm(sIdx, eIdx, wIdx, color, tracker) {
    const s = lm[sIdx], e = lm[eIdx], wr = lm[wIdx];
    if (!s || !e || !wr || s.visibility < CFG.minVisibility) return;
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    let [x1, y1] = pt(s), [x2, y2] = pt(e), [x3, y3] = pt(wr);
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
    [[x1, y1], [x2, y2], [x3, y3]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fillStyle = color; ctx.fill(); });
    if ((tracker.state === 'tracking' || tracker.state === 'locked') && tracker.referenceRadius) {
      ctx.beginPath(); ctx.setLineDash([5, 6]); ctx.strokeStyle = color; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.5;
      ctx.arc(x1, y1, tracker.referenceRadius * w, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    if (tracker.trail.length > 2) {
      ctx.beginPath(); ctx.strokeStyle = color; ctx.globalAlpha = 0.7; ctx.lineWidth = 2.5;
      tracker.trail.forEach((p, i) => { const px = p.x * w, py = p.y * h; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
  function getThemeColor(varName, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim() || fallback;
  }
  const leftColor = getThemeColor('--left', '#0284C7');
  const rightColor = getThemeColor('--right', '#EA580C');
  drawArm(map.left.s, map.left.e, map.left.w, leftColor, trackerL);
  drawArm(map.right.s, map.right.e, map.right.w, rightColor, trackerR);
  ctx.restore();
}

/* =========================================================================
   DASHBOARD (live, patient view)
   ========================================================================= */
function fmtAcc(v) { return (v === null || v === undefined) ? '—' : Math.round(v) + '%'; }
function stateLabel(t) {
  const labels = { idle: 'Waiting', calibrating: 'Calibrating…', locked: 'Ready', tracking: 'Tracking' };
  return t.message || labels[t.state] || t.state;
}

function updateDashboard() {
  document.getElementById('lFull').textContent = trackerL.stats.full;
  document.getElementById('lPartial').textContent = trackerL.stats.partial;
  document.getElementById('lCW').textContent = trackerL.stats.cw;
  document.getElementById('lCCW').textContent = trackerL.stats.ccw;
  document.getElementById('lBad').textContent = trackerL.stats.incorrect;
  document.getElementById('lAcc').textContent = fmtAcc(trackerL.avgAccuracy());
  
  const avgCircL = trackerL.stats.accCount ? Math.round(trackerL.stats.reps.filter(r => r.full).reduce((a, r) => a + r.circularityPct, 0) / trackerL.stats.accCount) : null;
  const avgSmoothL = trackerL.stats.accCount ? Math.round(trackerL.stats.reps.filter(r => r.full).reduce((a, r) => a + r.smoothnessPct, 0) / trackerL.stats.accCount) : null;
  document.getElementById('lCirc').textContent = fmtAcc(avgCircL);
  document.getElementById('lSmooth').textContent = fmtAcc(avgSmoothL);
  
  document.getElementById('dirBadgeL').textContent = stateLabel(trackerL);
  updateGauge(gaugeL, trackerL.currentAngleDisplay, trackerL.checkpointIndex);
  document.getElementById('topLeftLabel').textContent = 'LEFT: ' + (trackerL.state === 'tracking' ? 'ACTIVE' : trackerL.state === 'locked' ? 'READY' : trackerL.state === 'calibrating' ? 'CALIBRATING' : '—');

  document.getElementById('rFull').textContent = trackerR.stats.full;
  document.getElementById('rPartial').textContent = trackerR.stats.partial;
  document.getElementById('rCW').textContent = trackerR.stats.cw;
  document.getElementById('rCCW').textContent = trackerR.stats.ccw;
  document.getElementById('rBad').textContent = trackerR.stats.incorrect;
  document.getElementById('rAcc').textContent = fmtAcc(trackerR.avgAccuracy());
  
  const avgCircR = trackerR.stats.accCount ? Math.round(trackerR.stats.reps.filter(r => r.full).reduce((a, r) => a + r.circularityPct, 0) / trackerR.stats.accCount) : null;
  const avgSmoothR = trackerR.stats.accCount ? Math.round(trackerR.stats.reps.filter(r => r.full).reduce((a, r) => a + r.smoothnessPct, 0) / trackerR.stats.accCount) : null;
  document.getElementById('rCirc').textContent = fmtAcc(avgCircR);
  document.getElementById('rSmooth').textContent = fmtAcc(avgSmoothR);
  
  document.getElementById('dirBadgeR').textContent = stateLabel(trackerR);
  updateGauge(gaugeR, trackerR.currentAngleDisplay, trackerR.checkpointIndex);
  document.getElementById('topRightLabel').textContent = 'RIGHT: ' + (trackerR.state === 'tracking' ? 'ACTIVE' : trackerR.state === 'locked' ? 'READY' : trackerR.state === 'calibrating' ? 'CALIBRATING' : '—');

  const totFull = trackerL.stats.full + trackerR.stats.full;
  const totPartial = trackerL.stats.partial + trackerR.stats.partial;
  const totBad = trackerL.stats.incorrect + trackerR.stats.incorrect;
  const totCW = trackerL.stats.cw + trackerR.stats.cw;
  const totCCW = trackerL.stats.ccw + trackerR.stats.ccw;
  document.getElementById('totFull').textContent = totFull;
  document.getElementById('totPartial').textContent = totPartial;
  document.getElementById('totBad').textContent = totBad;
  document.getElementById('totCW').textContent = totCW;
  document.getElementById('totCCW').textContent = totCCW;
  const accs = [trackerL.avgAccuracy(), trackerR.avgAccuracy()].filter(v => v !== null);
  document.getElementById('totAcc').textContent = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) + '%' : '—';

  const activeSides = [];
  if (trackerL.state === 'tracking') activeSides.push('Left');
  if (trackerR.state === 'tracking') activeSides.push('Right');
  document.getElementById('totActive').textContent = activeSides.length ? activeSides.join(' + ') : 'None';

  if (sessionStartTime && running) {
    const secs = Math.floor((Date.now() - sessionStartTime) / 1000);
    document.getElementById('totTime').textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  }
}

/* =========================================================================
   SESSION RECORD / SUMMARY / PDF  (shared between live + historical views)
   ========================================================================= */
function armRecordFromTracker(t) {
  const repsFull = t.stats.reps.filter(r => r.full);
  const avgCircularity = t.stats.accCount ? Math.round(repsFull.reduce((sum, r) => sum + r.circularityPct, 0) / t.stats.accCount) : null;
  const avgSmoothness = t.stats.accCount ? Math.round(repsFull.reduce((sum, r) => sum + r.smoothnessPct, 0) / t.stats.accCount) : null;
  return {
    full: t.stats.full, partial: t.stats.partial, cw: t.stats.cw, ccw: t.stats.ccw,
    incorrect: t.stats.incorrect, avgAccuracy: t.avgAccuracy(),
    avgCircularity, avgSmoothness, repCount: t.stats.reps.length, reps: t.stats.reps
  };
}

function buildSessionRecord() {
  const durationSecs = sessionStartTime ? Math.floor((Date.now() - sessionStartTime) / 1000) : 0;
  const left = armRecordFromTracker(trackerL);
  const right = armRecordFromTracker(trackerR);
  const accs = [left.avgAccuracy, right.avgAccuracy].filter(v => v !== null);
  return {
    id: 'sess_' + Date.now(),
    patientId: currentPatient ? currentPatient.id : 'unknown',
    patientName: currentPatient ? currentPatient.name : 'Unknown',
    startedAt: sessionStartTime || Date.now(),
    endedAt: Date.now(),
    durationSecs,
    left, right,
    combined: {
      full: left.full + right.full, partial: left.partial + right.partial, incorrect: left.incorrect + right.incorrect,
      cw: left.cw + right.cw, ccw: left.ccw + right.ccw,
      accuracy: accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null
    }
  };
}

function armSummaryRows(a) {
  return [
    ['Full Rotations', a.full],
    ['Partial Rotations', a.partial],
    ['Clockwise Rotations', a.cw],
    ['Anti-clockwise Rotations', a.ccw],
    ['Incorrect Attempts', a.incorrect],
    ['Average Accuracy', fmtAcc(a.avgAccuracy)],
    ['Circularity (Shape)', fmtAcc(a.avgCircularity)],
    ['Smoothness (Speed)', fmtAcc(a.avgSmoothness)]
  ];
}

function renderSummary(targetId, record) {
  const mm = String(Math.floor(record.durationSecs / 60)).padStart(2, '0');
  const ss = String(record.durationSecs % 60).padStart(2, '0');
  document.getElementById(targetId).innerHTML = `
    <div class="arm-card left"><h3>Left Arm</h3>${armSummaryRows(record.left).map(([k, v]) => `<div class="row"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>
    <div class="arm-card right"><h3>Right Arm</h3>${armSummaryRows(record.right).map(([k, v]) => `<div class="row"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>
    <div class="combined-card">
      <div><div class="v">${record.combined.full}</div><div class="l">Total Full Rotations</div></div>
      <div><div class="v">${record.combined.partial}</div><div class="l">Total Partial Rotations</div></div>
      <div><div class="v">${record.combined.cw || 0}</div><div class="l">Total Clockwise</div></div>
      <div><div class="v">${record.combined.ccw || 0}</div><div class="l">Total Anti-Clockwise</div></div>
      <div><div class="v">${record.combined.incorrect}</div><div class="l">Total Incorrect Attempts</div></div>
      <div><div class="v">${mm}:${ss}</div><div class="l">Session Duration</div></div>
    </div>`;
}

function generatePDF(record) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  // Color Palette
  const tealColor = [13, 148, 136];
  const darkSlate = [15, 23, 42];
  const mutedGrey = [100, 110, 120];
  const borderLight = [220, 225, 230];
  const fillBg = [245, 248, 250];

  let y = 20;

  // 1. Header Banner & Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(tealColor[0], tealColor[1], tealColor[2]);
  doc.text('CLINICAL PERFORMANCE REPORT', 14, y);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(mutedGrey[0], mutedGrey[1], mutedGrey[2]);
  doc.text('ARC — CIRCULAR ROTATION TRACKER  |  PHYSIOTRACK AI SYSTEM', 14, y + 5);
  
  // Teal accent line
  doc.setDrawColor(tealColor[0], tealColor[1], tealColor[2]);
  doc.setLineWidth(1.5);
  doc.line(14, y + 8, 196, y + 8);
  y += 18;

  // 2. Patient / Session Metadata Card
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setFillColor(fillBg[0], fillBg[1], fillBg[2]);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, y, 182, 32, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  doc.text('Patient Name:', 20, y + 8);
  doc.text('Patient ID:', 20, y + 14);
  doc.text('Session Date:', 20, y + 20);
  doc.text('Physiotherapist:', 20, y + 26);

  doc.setFont('helvetica', 'normal');
  doc.text(record.patientName || 'Anonymous', 52, y + 8);
  doc.text(record.patientId || 'N/A', 52, y + 14);
  doc.text(new Date(record.endedAt).toLocaleString(), 52, y + 20);
  doc.text(currentTherapist ? currentTherapist.name : 'Self-Directed Exercise', 52, y + 26);

  const mm = String(Math.floor(record.durationSecs / 60)).padStart(2, '0');
  const ss = String(record.durationSecs % 60).padStart(2, '0');

  doc.setFont('helvetica', 'bold');
  doc.text('Duration:', 125, y + 8);
  doc.text('Total Reps Completed:', 125, y + 14);
  doc.text('Overall Accuracy:', 125, y + 20);
  doc.text('Voice Guidance:', 125, y + 26);

  doc.setFont('helvetica', 'normal');
  doc.text(`${mm}:${ss}`, 172, y + 8);
  doc.text(`${record.combined.full} Cycles`, 172, y + 14);
  doc.text(record.combined.accuracy === null ? '—' : `${record.combined.accuracy}%`, 172, y + 20);
  doc.text(configMuted ? 'Muted' : `Enabled (${configLanguage === 'ta' ? 'Tamil' : 'English'})`, 172, y + 26);

  y += 42;

  // 3. Clinical Data Comparison Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(tealColor[0], tealColor[1], tealColor[2]);
  doc.text('Session Statistics Details', 14, y);
  y += 4;

  // Draw table header
  doc.setFillColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  doc.rect(14, y, 182, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('EXERCISE METRIC', 18, y + 5);
  doc.text('LEFT ARM', 95, y + 5);
  doc.text('RIGHT ARM', 145, y + 5);
  y += 7;

  // Table rows
  const tableData = [
    ['Full Rotations Completed', record.left.full, record.right.full],
    ['Partial Rotations Completed', record.left.partial, record.right.partial],
    ['Incorrect/Non-circular Attempts', record.left.incorrect, record.right.incorrect],
    ['Clockwise Rotations (CW)', record.left.cw, record.right.cw],
    ['Anti-Clockwise Rotations (CCW)', record.left.ccw, record.right.ccw],
    ['Average Cycle Accuracy', record.left.avgAccuracy === null ? '—' : `${record.left.avgAccuracy}%`, record.right.avgAccuracy === null ? '—' : `${record.right.avgAccuracy}%`],
    ['Circularity Accuracy (Shape)', record.left.avgCircularity === null || record.left.avgCircularity === undefined ? '—' : `${record.left.avgCircularity}%`, record.right.avgCircularity === null || record.right.avgCircularity === undefined ? '—' : `${record.right.avgCircularity}%`],
    ['Movement Smoothness (Speed)', record.left.avgSmoothness === null || record.left.avgSmoothness === undefined ? '—' : `${record.left.avgSmoothness}%`, record.right.avgSmoothness === null || record.right.avgSmoothness === undefined ? '—' : `${record.right.avgSmoothness}%`]
  ];

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  
  tableData.forEach((row, index) => {
    // Zebra striping
    if (index % 2 === 1) {
      doc.setFillColor(fillBg[0], fillBg[1], fillBg[2]);
      doc.rect(14, y, 182, 7, 'F');
    }
    // Draw row bottom borders
    doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    doc.setLineWidth(0.3);
    doc.line(14, y + 7, 196, y + 7);

    doc.text(String(row[0]), 18, y + 5);
    doc.text(String(row[1]), 95, y + 5);
    doc.text(String(row[2]), 145, y + 5);
    y += 7;
  });

  y += 8;

  // 4. Analytical History: Accuracy Trend Chart
  doc.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
  doc.setFillColor(fillBg[0], fillBg[1], fillBg[2]);
  doc.roundedRect(14, y, 182, 62, 3, 3, 'FD');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
  doc.text('Analytical History: Overall Session Accuracy Trend', 20, y + 7);
  
  // Draw axes
  const chartX = 35;
  const chartY = y + 50;
  const chartW = 145;
  const chartH = 36;
  
  doc.setDrawColor(143, 167, 169);
  doc.setLineWidth(0.3);
  doc.line(chartX, chartY, chartX + chartW, chartY); // X axis
  doc.line(chartX, chartY, chartX, chartY - chartH); // Y axis
  
  // Draw Y Labels & helper lines
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(mutedGrey[0], mutedGrey[1], mutedGrey[2]);
  
  doc.text('100%', chartX - 10, chartY - chartH + 2);
  doc.line(chartX, chartY - chartH, chartX + chartW, chartY - chartH);
  
  doc.text('50%', chartX - 9, chartY - (chartH / 2) + 2);
  doc.line(chartX, chartY - (chartH / 2), chartX + chartW, chartY - (chartH / 2));
  
  doc.text('0%', chartX - 8, chartY + 2);
  
  // Try to load historical sessions for patient
  let sessions = [];
  try {
    const serialized = localStorage.getItem('shared:patient_sessions:' + record.patientId);
    if (serialized) sessions = JSON.parse(serialized);
  } catch (e) {}
  
  // Add current session if not present
  if (!sessions.find(s => s.id === record.id)) {
    sessions.push(record);
  }
  
  sessions.sort((a, b) => a.endedAt - b.endedAt);
  const displaySessions = sessions.slice(-8); // last 8 sessions
  
  if (displaySessions.length > 1) {
    const stepX = chartW / (displaySessions.length - 1);
    const points = displaySessions.map((s, idx) => {
      const x = chartX + idx * stepX;
      const acc = s.combined.accuracy || 0;
      const yVal = chartY - (acc / 100) * chartH;
      const date = new Date(s.endedAt).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' });
      return { x, y: yVal, acc, date };
    });
    
    // Draw line
    doc.setDrawColor(tealColor[0], tealColor[1], tealColor[2]);
    doc.setLineWidth(1.0);
    for (let i = 0; i < points.length - 1; i++) {
      doc.line(points[i].x, points[i].y, points[i+1].x, points[i+1].y);
    }
    
    // Draw dots & values
    points.forEach(pt => {
      doc.setFillColor(tealColor[0], tealColor[1], tealColor[2]);
      doc.circle(pt.x, pt.y, 1.2, 'F');
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(tealColor[0], tealColor[1], tealColor[2]);
      doc.text(pt.acc + '%', pt.x - 3, pt.y - 3);
      
      // X labels
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(mutedGrey[0], mutedGrey[1], mutedGrey[2]);
      doc.text(pt.date, pt.x - 5, chartY + 4);
    });
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(mutedGrey[0], mutedGrey[1], mutedGrey[2]);
    doc.text('Trend chart will display after completing multiple sessions.', chartX + 22, chartY - 18);
  }

  y += 70;

  // 5. Therapist Progress Assessment Notes Box
  let notes = '';
  try {
    notes = localStorage.getItem('shared:patient_notes:' + record.patientId) || '';
  } catch (e) {}

  if (notes) {
    doc.setDrawColor(255, 177, 61); // Amber
    doc.setFillColor(255, 252, 245);
    doc.roundedRect(14, y, 182, 22, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(199, 122, 27); // Dark Amber
    doc.text('Therapist Progress & Care Assessment Notes', 18, y + 6);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    const splitNotes = doc.splitTextToSize(notes, 172);
    doc.text(splitNotes, 18, y + 12);
  }

  doc.save(`arc-session-${record.patientId}-${record.id}.pdf`);
}

document.getElementById('pdfBtn').addEventListener('click', () => {
  generatePDF(window._lastLiveRecord || buildSessionRecord());
});

/* =========================================================================
   PERSISTENCE
   ========================================================================= */
async function saveSession(record) {
  window._lastLiveRecord = record;
  const key = 'patient_sessions:' + record.patientId;
  const sessions = (await Storage.get(key, true)) || [];
  sessions.push(record);
  await Storage.set(key, sessions, true);

  const index = (await Storage.get('patients_index', true)) || [];
  let entry = index.find(p => p.id === record.patientId);
  if (!entry) {
    entry = { id: record.patientId, name: record.patientName, createdAt: Date.now() };
    index.push(entry);
  }
  entry.name = record.patientName;
  entry.lastSessionAt = record.endedAt;
  entry.sessionCount = sessions.length;
  entry.lastAccuracy = record.combined.accuracy;
  entry.lastFull = record.combined.full;
  await Storage.set('patients_index', index, true);
}

/* =========================================================================
   THERAPIST DASHBOARD
   ========================================================================= */
async function loadDashboard() {
  const index = (await Storage.get('patients_index', true)) || [];
  index.sort((a, b) => (b.lastSessionAt || 0) - (a.lastSessionAt || 0));
  document.getElementById('patientCount').textContent = index.length;
  const wrap = document.getElementById('patientGridWrap');

  if (!index.length) {
    wrap.innerHTML = `<div class="empty-state"><h3>No patients yet</h3><p>Once a patient completes a session, they'll show up here automatically.</p></div>`;
    return;
  }

  wrap.innerHTML = `<div class="patient-grid">${index.map(p => `
    <div class="patient-card" data-id="${escapeHtml(p.id)}">
      <div class="phead">
        <div class="avatar">${escapeHtml(initials(p.name))}</div>
        <div>
          <div class="pname">${escapeHtml(p.name)}</div>
          <div class="pid mono">${escapeHtml(p.id)}</div>
        </div>
      </div>
      <div class="prow"><span>Sessions</span><b>${p.sessionCount || 0}</b></div>
      <div class="prow"><span>Last accuracy</span><b>${p.lastAccuracy === null || p.lastAccuracy === undefined ? '—' : p.lastAccuracy + '%'}</b></div>
      <div class="prow"><span>Last active</span><b>${p.lastSessionAt ? new Date(p.lastSessionAt).toLocaleDateString() : '—'}</b></div>
    </div>`).join('')}</div>`;

  wrap.querySelectorAll('.patient-card').forEach(card => {
    card.addEventListener('click', () => openPatientDetail(card.dataset.id));
  });
}

async function openPatientDetail(id) {
  currentDetailPatientId = id;
  const index = (await Storage.get('patients_index', true)) || [];
  const patient = index.find(p => p.id === id) || { id, name: id };
  const sessions = ((await Storage.get('patient_sessions:' + id, true)) || []).sort((a, b) => b.endedAt - a.endedAt);
  const notes = (await Storage.get('patient_notes:' + id, true)) || '';

  document.getElementById('detailName').textContent = patient.name;
  document.getElementById('detailId').textContent = 'ID: ' + patient.id;
  document.getElementById('notesInput').value = notes;
  document.getElementById('notesSaved').classList.remove('show');

  const totalFull = sessions.reduce((a, s) => a + s.combined.full, 0);
  const accs = sessions.map(s => s.combined.accuracy).filter(v => v !== null && v !== undefined);
  const avgAcc = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;
  document.getElementById('detailStats').innerHTML = `
    <div class="mini-stat" style="min-width:110px;"><div class="v">${sessions.length}</div><div class="l">Sessions</div></div>
    <div class="mini-stat" style="min-width:110px;"><div class="v">${totalFull}</div><div class="l">Total Full Reps</div></div>
    <div class="mini-stat" style="min-width:110px;"><div class="v">${avgAcc === null ? '—' : avgAcc + '%'}</div><div class="l">Avg Accuracy</div></div>
  `;

  renderTrendChart(sessions);

  const tbody = document.getElementById('sessionsTbody');
  document.getElementById('sessionDetailWrap').innerHTML = '';
  if (!sessions.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:var(--text-faint);text-align:center;padding:24px;">No sessions recorded yet.</td></tr>`;
  } else {
    tbody.innerHTML = sessions.map((s, i) => {
      const mm = String(Math.floor(s.durationSecs / 60)).padStart(2, '0');
      const ss = String(s.durationSecs % 60).padStart(2, '0');
      return `<tr class="session-row" data-idx="${i}">
        <td>${new Date(s.endedAt).toLocaleString()}</td>
        <td class="mono">${mm}:${ss}</td>
        <td>${s.left.full} / ${s.right.full}</td>
        <td>${s.combined.partial}</td>
        <td>${s.combined.incorrect}</td>
        <td>${s.combined.accuracy === null ? '—' : s.combined.accuracy + '%'}</td>
      </tr>`;
    }).join('');
    tbody.querySelectorAll('.session-row').forEach(row => {
      row.addEventListener('click', () => {
        const s = sessions[parseInt(row.dataset.idx, 10)];
        showSessionDetail(s);
      });
    });
  }

  document.getElementById('saveNotesBtn').onclick = async () => {
    await Storage.set('patient_notes:' + id, document.getElementById('notesInput').value, true);
    document.getElementById('notesSaved').classList.add('show');
    setTimeout(() => document.getElementById('notesSaved').classList.remove('show'), 2000);
  };

  showView('view-detail');
}

function showSessionDetail(record) {
  const wrap = document.getElementById('sessionDetailWrap');
  wrap.innerHTML = `
    <div class="summary-head" style="margin-top:18px;">
      <h2 style="font-size:14px;">Session — ${new Date(record.endedAt).toLocaleString()}</h2>
      <button class="btn btn-ghost" id="detailPdfBtn">Download PDF</button>
    </div>
    <div class="summary-grid" id="detailSummaryGrid"></div>
  `;
  renderSummary('detailSummaryGrid', record);
  document.getElementById('detailPdfBtn').addEventListener('click', () => generatePDF(record));
  wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderTrendChart(sessions) {
  const el = document.getElementById('trendChart');
  const asc = [...sessions].reverse();
  const accs = asc.map(s => s.combined.accuracy === null || s.combined.accuracy === undefined ? null : s.combined.accuracy);
  if (!accs.length || accs.every(v => v === null)) {
    el.innerHTML = `<div style="color:var(--text-faint);font-size:12px;padding:20px 0;text-align:center;">No accuracy data yet.</div>`;
    return;
  }
  const w = 600, h = 120, pad = 16;
  const valid = accs.map((v, i) => ({ v: v === null ? 0 : v, i })).filter(p => accs[p.i] !== null);
  const step = valid.length > 1 ? (w - pad * 2) / (valid.length - 1) : 0;
  const points = valid.map((p, idx) => {
    const x = pad + idx * step;
    const y = h - pad - (p.v / 100) * (h - pad * 2);
    return `${x},${y}`;
  });
  const dots = valid.map((p, idx) => {
    const x = pad + idx * step;
    const y = h - pad - (p.v / 100) * (h - pad * 2);
    return `<circle cx="${x}" cy="${y}" r="3.5" fill="#FFB13D"/>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:120px;">
    <polyline points="${points.join(' ')}" fill="none" stroke="#FFB13D" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
  </svg>`;
}

/* =========================================================================
   PATIENT DASHBOARD & SETUP WIRING
   ========================================================================= */

// Setup options selector handlers
document.getElementById('armToggleGroup').querySelectorAll('.toggle-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('armToggleGroup').querySelectorAll('.toggle-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    configArm = btn.dataset.value;
  });
});

document.getElementById('dirToggleGroup').querySelectorAll('.toggle-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('dirToggleGroup').querySelectorAll('.toggle-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    configDirection = btn.dataset.value;
  });
});

document.getElementById('repsDecBtn').addEventListener('click', () => {
  if (configTargetReps > 1) {
    configTargetReps--;
    document.getElementById('repsValText').textContent = configTargetReps;
  }
});
document.getElementById('repsIncBtn').addEventListener('click', () => {
  configTargetReps++;
  document.getElementById('repsValText').textContent = configTargetReps;
});

// Language selector toggles
document.getElementById('langToggleGroup').querySelectorAll('.toggle-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.getElementById('langToggleGroup').querySelectorAll('.toggle-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    configLanguage = btn.dataset.value;
    try { localStorage.setItem('arc_language', configLanguage); } catch (e) {}
    stopAllSpeech();
    speak(configLanguage === 'ta' ? 'langConfirmTamil' : 'langConfirmEnglish');
  });
});

// Voice active toggle checkbox listener
document.getElementById('voiceEnableCheck').addEventListener('change', (e) => {
  configMuted = !e.target.checked;
  try { localStorage.setItem('arc_muted', configMuted ? '1' : '0'); } catch (e) {}
  if (configMuted) {
    stopAllSpeech();
  } else {
    speak('welcome');
  }
  updateMuteHeaderUI();
});

// Setup navigation buttons
document.getElementById('startSetupBtn').addEventListener('click', () => {
  showView('view-patient-setup');
});

document.getElementById('setupBackBtn').addEventListener('click', () => {
  showView('view-patient-dashboard');
});

document.getElementById('patientLogoutBtn').addEventListener('click', () => {
  goHome();
});

// Initialize Camera from Setup view
document.getElementById('startCamBtn').addEventListener('click', () => {
  showView('view-tracker');
  
  // Hide/Show tracker side gauges based on selected arm
  const panelL = document.getElementById('gaugeWrapL').parentElement;
  const panelR = document.getElementById('gaugeWrapR').parentElement;
  
  if (configArm === 'left') {
    panelL.style.display = 'flex';
    panelR.style.display = 'none';
  } else if (configArm === 'right') {
    panelL.style.display = 'none';
    panelR.style.display = 'flex';
  } else {
    panelL.style.display = 'flex';
    panelR.style.display = 'flex';
  }
  
  // Trigger start camera immediately
  document.getElementById('startBtn').click();
});

// Go back to Patient Dashboard from Tracker Summary view
document.getElementById('trackerDashboardBtn').addEventListener('click', async () => {
  stopCameraIfRunning();
  await loadPatientDashboard();
  showView('view-patient-dashboard');
});

async function loadPatientDashboard() {
  if (!currentPatient) return;
  const id = currentPatient.id;
  const sessions = ((await Storage.get('patient_sessions:' + id, true)) || []).sort((a, b) => b.endedAt - a.endedAt);
  
  document.getElementById('patientGreeting').textContent = `Welcome back, ${currentPatient.name}!`;

  // Compute Today's completed reps
  const todayStr = new Date().toDateString();
  const todayReps = sessions
    .filter(s => new Date(s.endedAt).toDateString() === todayStr)
    .reduce((acc, s) => acc + s.combined.full, 0);

  const goalTarget = 70;
  document.getElementById('goalCompleted').textContent = todayReps;
  document.getElementById('goalTarget').textContent = goalTarget;
  
  const pct = Math.min(Math.round((todayReps / goalTarget) * 100), 100);
  document.getElementById('goalPercentText').textContent = `${pct}%`;
  
  const strokeOffset = 314.16 - (314.16 * pct) / 100;
  document.getElementById('goalRingFill').style.strokeDashoffset = strokeOffset;

  // Streak calculation
  const streak = calculateStreak(sessions);
  document.getElementById('goalStreak').textContent = `${streak} Day${streak === 1 ? '' : 's'}`;

  // Aggregate stats calculation
  const totalSessions = sessions.length;
  const totalFull = sessions.reduce((acc, s) => acc + s.combined.full, 0);
  const totalPartial = sessions.reduce((acc, s) => acc + s.combined.partial, 0);
  const totalCw = sessions.reduce((acc, s) => acc + (s.combined.cw || 0), 0);
  const totalCcw = sessions.reduce((acc, s) => acc + (s.combined.ccw || 0), 0);
  
  const accs = sessions.map(s => s.combined.accuracy).filter(v => v !== null && v !== undefined);
  const avgAcc = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;
  
  document.getElementById('patStatSessions').textContent = totalSessions;
  document.getElementById('patStatFull').textContent = totalFull;
  document.getElementById('patStatPartial').textContent = totalPartial;
  document.getElementById('patStatAccuracy').textContent = avgAcc === null ? '—' : `${avgAcc}%`;
  document.getElementById('patStatCw').textContent = totalCw;
  document.getElementById('patStatCcw').textContent = totalCcw;

  // Render weekly compliance vertical bars
  renderPatientWeeklyChart(sessions);

  // Render recent sessions list
  const tbody = document.getElementById('patSessionsTbody');
  document.getElementById('patSessionDetailWrap').innerHTML = '';
  if (!sessions.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:var(--text-faint);text-align:center;padding:24px;">No sessions recorded yet.</td></tr>`;
  } else {
    tbody.innerHTML = sessions.slice(0, 5).map((s, i) => {
      const mm = String(Math.floor(s.durationSecs / 60)).padStart(2, '0');
      const ss = String(s.durationSecs % 60).padStart(2, '0');
      return `<tr class="session-row" data-idx="${i}">
        <td>${new Date(s.endedAt).toLocaleString()}</td>
        <td class="mono">${mm}:${ss}</td>
        <td>${s.left.full} / ${s.right.full}</td>
        <td>${s.combined.partial}</td>
        <td>${s.combined.incorrect}</td>
        <td>${s.combined.accuracy === null ? '—' : s.combined.accuracy + '%'}</td>
      </tr>`;
    }).join('');
    
    tbody.querySelectorAll('.session-row').forEach(row => {
      row.addEventListener('click', () => {
        const s = sessions[parseInt(row.dataset.idx, 10)];
        showPatientSessionDetail(s);
      });
    });
  }
}

function renderPatientWeeklyChart(sessions) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  
  // Get last 7 days starting from today back to 6 days ago
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(now.getDate() - i);
    last7Days.push({
      dateStr: d.toDateString(),
      dayLabel: days[d.getDay()],
      reps: 0
    });
  }
  
  sessions.forEach(s => {
    const sDateStr = new Date(s.endedAt).toDateString();
    const dayObj = last7Days.find(d => d.dateStr === sDateStr);
    if (dayObj) {
      dayObj.reps += s.combined.full;
    }
  });
  
  const maxReps = Math.max(...last7Days.map(d => d.reps), 10);
  const wrap = document.getElementById('weeklyChartWrap');
  if (wrap) {
    wrap.innerHTML = last7Days.map(d => {
      const pct = Math.round((d.reps / maxReps) * 100);
      return `
        <div class="chart-bar-col">
          <span class="chart-bar-val">${d.reps}</span>
          <div class="chart-bar-inner">
            <div class="chart-bar-fill" style="height: ${pct}%;"></div>
          </div>
          <span class="chart-bar-label">${d.dayLabel}</span>
        </div>
      `;
    }).join('');
  }
}

function calculateStreak(sessions) {
  if (!sessions.length) return 0;
  
  const dates = sessions
    .map(s => new Date(s.endedAt).toDateString())
    .filter((v, i, self) => self.indexOf(v) === i);
    
  let streak = 0;
  let today = new Date();
  today.setHours(0,0,0,0);
  
  let currentCheck = new Date(today);
  
  const todayStr = currentCheck.toDateString();
  const yesterdayCheck = new Date(today);
  yesterdayCheck.setDate(yesterdayCheck.getDate() - 1);
  const yesterdayStr = yesterdayCheck.toDateString();
  
  if (!dates.includes(todayStr) && !dates.includes(yesterdayStr)) {
    return 0;
  }
  
  if (!dates.includes(todayStr) && dates.includes(yesterdayStr)) {
    currentCheck = yesterdayCheck;
  }
  
  while (true) {
    if (dates.includes(currentCheck.toDateString())) {
      streak++;
      currentCheck.setDate(currentCheck.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function showPatientSessionDetail(record) {
  const wrap = document.getElementById('patSessionDetailWrap');
  wrap.innerHTML = `
    <div class="summary-head" style="margin-top:18px;">
      <h2 style="font-size:14px;">Session Details — ${new Date(record.endedAt).toLocaleString()}</h2>
      <button class="btn btn-primary" id="patDetailPdfBtn">Download PDF Report</button>
    </div>
    <div class="summary-grid" id="patDetailSummaryGrid"></div>
  `;
  renderSummary('patDetailSummaryGrid', record);
  document.getElementById('patDetailPdfBtn').addEventListener('click', () => generatePDF(record));
  wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* UI Theme & Mute Synchronization Functions */
function updateThemeUI() {
  const isDark = configTheme === 'dark';
  document.documentElement.classList.toggle('dark-theme', isDark);

  const themeIcon = document.getElementById('themeIcon');
  if (themeIcon) {
    if (isDark) {
      themeIcon.innerHTML = `<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>`;
      document.getElementById('themeBtn').title = "Switch to Light Theme";
    } else {
      themeIcon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
      document.getElementById('themeBtn').title = "Switch to Dark Theme";
    }
  }
}

function updateMuteHeaderUI() {
  const muteIcon = document.getElementById('muteIcon');
  if (muteIcon) {
    if (configMuted) {
      muteIcon.innerHTML = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`;
      document.getElementById('muteBtn').title = "Unmute Voice Guidance";
    } else {
      muteIcon.innerHTML = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>`;
      document.getElementById('muteBtn').title = "Mute Voice Guidance";
    }
  }
}

function initSettingsUI() {
  updateThemeUI();
  updateMuteHeaderUI();

  const check = document.getElementById('voiceEnableCheck');
  if (check) check.checked = !configMuted;

  const langGroup = document.getElementById('langToggleGroup');
  if (langGroup) {
    langGroup.querySelectorAll('.toggle-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === configLanguage);
    });
  }
}

// Bind header action events
document.getElementById('themeBtn').addEventListener('click', () => {
  configTheme = configTheme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('arc_theme', configTheme); } catch (e) {}
  updateThemeUI();
});

document.getElementById('muteBtn').addEventListener('click', () => {
  configMuted = !configMuted;
  try { localStorage.setItem('arc_muted', configMuted ? '1' : '0'); } catch (e) {}
  if (configMuted) {
    stopAllSpeech();
  } else {
    speak('welcome');
  }
  updateMuteHeaderUI();
  const check = document.getElementById('voiceEnableCheck');
  if (check) check.checked = !configMuted;
});

/* init */
updateRoleBadge();
initSettingsUI();
speak('welcome');
