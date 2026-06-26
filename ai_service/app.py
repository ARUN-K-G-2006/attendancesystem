import cv2
import face_recognition
import numpy as np
import requests
import time
import os
import json
import threading
import datetime
import pickle
from flask import Flask, Response, jsonify, request
from flask_cors import CORS
from skimage import feature # Required for LBP Texture Analysis

# Import the new training module
import train_faces

app = Flask(__name__)
CORS(app)

# Original UI live-state endpoint
NODE_API_URL = "http://localhost:5000/api/ai/trigger"
# New Phase 4 Attendance marking controller endpoint
ATTENDANCE_API_URL = "http://localhost:5000/api/attendance/mark"

# =========================================================
# HARDWARE CONFIGURATION: ESP32-CAM NETWORK STREAM
# =========================================================
# IP dynamically assigned by the router via Arduino IDE Output
# Port 81 is the default MJPEG stream port for app_httpd.cpp
ESP32_STREAM_URL = "http://10.12.105.39:81/stream"

# ---------------------------------------------------------
# PHASE 4: Status Cache Directory Setup & Management
# ---------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PHOTOS_DIR = os.path.join(BASE_DIR, 'photos')
CACHE_DIR = os.path.join(BASE_DIR, 'cache')
os.makedirs(CACHE_DIR, exist_ok=True)
STATUS_FILE = os.path.join(CACHE_DIR, 'status.json')
ENCODINGS_FILE = os.path.join(CACHE_DIR, 'face_encodings.pkl')

reset_timer = None

def write_status(data):
    """Writes dictionary data securely to status.json"""
    try:
        with open(STATUS_FILE, 'w') as f:
            json.dump(data, f)
    except Exception as e:
        print(f"[CACHE ERROR] Failed writing to status cache: {e}")

def reset_status():
    """Resets cache back to idle state"""
    write_status({"type": "IDLE"})

def set_status_with_timer(data):
    """Writes status and triggers a background thread to auto-clear after 4 seconds"""
    global reset_timer
    write_status(data)
    
    # Cancel any existing timer to avoid race conditions
    if reset_timer is not None:
        reset_timer.cancel()
        
    # Start a fresh 4-second countdown in a background thread
    reset_timer = threading.Timer(4.0, reset_status)
    reset_timer.start()

# Initialize cache securely on boot
reset_status()

# ---------------------------------------------------------
# Core AI Arrays
# ---------------------------------------------------------
known_face_encodings = []
known_face_roll_numbers = []

# Cooldown Tracker & Global Frame Memory
last_trigger_time = 0
COOLDOWN_SECONDS = 3
latest_frame_for_ai = None  # Safely holds the newest frame for the background worker

# =========================================================
# NEW: DUAL-LAYER PASSIVE LIVENESS (TEXTURE + FOCUS)
# =========================================================
# Real skin has a specific texture range.
# Flat Paper = Too Low (< 2.4)
# Mobile Screens (Pixel Grids) = Too High (> 3.2)
MIN_ENTROPY = 2.4
MAX_ENTROPY = 3.2

# Phones/Photos held up close to the camera are usually out of focus.
MIN_FOCUS_SCORE = 60.0 

def analyze_face_liveness(face_image_gray):
    """
    Computes both Laplacian Variance (Blur) and LBP (Texture).
    Returns (True/False, "Reasoning String")
    """
    try:
        # 1. DEPTH/FOCUS CHECK (Laplacian Variance)
        focus_score = cv2.Laplacian(face_image_gray, cv2.CV_64F).var()
        
        # 2. TEXTURE CHECK (Local Binary Pattern)
        radius = 1
        n_points = 8 * radius
        lbp = feature.local_binary_pattern(face_image_gray, n_points, radius, method="uniform")
        (hist, _) = np.histogram(lbp.ravel(), bins=np.arange(0, n_points + 3), range=(0, n_points + 2))
        hist = hist.astype("float")
        hist /= (hist.sum() + 1e-7)
        entropy = -np.sum(hist * np.log2(hist + 1e-7))
        
        # Print metrics to terminal so you can calibrate if needed!
        print(f"[LIVENESS METRICS] Focus: {focus_score:.1f} | Texture Entropy: {entropy:.2f}")
        
        # 3. EVALUATE SECURITY RULES
        if focus_score < MIN_FOCUS_SCORE:
            return False, f"Too Blurry ({focus_score:.1f}) - Possible 2D Photo Attack"
            
        if entropy < MIN_ENTROPY:
            return False, f"Texture Flat ({entropy:.2f}) - Printed Paper Attack"
            
        if entropy > MAX_ENTROPY:
            return False, f"Texture Noisy ({entropy:.2f}) - Mobile Screen Attack"
            
        return True, "Live Human Detected"
        
    except Exception as e:
        print(f"[LIVENESS ERROR] Analysis failed: {e}")
        return False, "Analysis Error"
# =========================================================

def load_cached_encodings():
    """Reads the pre-trained Pickle cache instantly into memory."""
    global known_face_encodings, known_face_roll_numbers
    
    if not os.path.exists(ENCODINGS_FILE):
        print("[AI ENGINE] First Boot Detected! Running automatic model training...")
        train_faces.train_models()
        
    print("[AI ENGINE] Loading pre-compiled face embeddings from local cache...")
    
    try:
        with open(ENCODINGS_FILE, 'rb') as f:
            data = pickle.load(f)
            known_face_encodings = data.get('encodings', [])
            known_face_roll_numbers = data.get('roll_numbers', [])
            
        print(f"[AI ENGINE] Boot complete. Total model profiles active: {len(known_face_encodings)}")
    except Exception as e:
        print(f"[CRITICAL] Failed to load trained cache array: {e}")

# Build baseline dataset vectors instantly on startup
load_cached_encodings()

# ---------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------

@app.route('/api/status', methods=['GET'])
def get_status():
    """NEW PHASE 4: Polled by React Camera Dashboard every 2 seconds"""
    try:
        with open(STATUS_FILE, 'r') as f:
            data = json.load(f)
        return jsonify(data)
    except Exception:
        return jsonify({"type": "IDLE"})

@app.route('/api/ai/reload', methods=['POST'])
def reload_database():
    """
    Hot-reload vector space array. 
    Accepts JSON body to incrementally add or remove students 
    to avoid full system re-training.
    """
    global known_face_encodings, known_face_roll_numbers
    data = request.get_json()
    
    # CASE: Incremental Add
    if data and data.get('action') == 'add':
        roll = data.get('roll_number')
        path_str = data.get('photo_path', '').lstrip('/')
        full_path = os.path.join(BASE_DIR, 'photos', path_str)
        
        if os.path.exists(full_path):
            img = face_recognition.load_image_file(full_path)
            encs = face_recognition.face_encodings(img)
            if len(encs) > 0:
                known_face_encodings.append(encs[0])
                known_face_roll_numbers.append(roll)
                # Sync cache file
                with open(ENCODINGS_FILE, 'wb') as f:
                    pickle.dump({'encodings': known_face_encodings, 'roll_numbers': known_face_roll_numbers}, f)
                return jsonify({"success": True, "message": f"Added {roll} to memory."})
    
    # CASE: Incremental Remove
    elif data and data.get('action') == 'remove':
        roll = data.get('roll_number')
        if roll in known_face_roll_numbers:
            idx = known_face_roll_numbers.index(roll)
            known_face_roll_numbers.pop(idx)
            known_face_encodings.pop(idx)
            # Sync cache file
            with open(ENCODINGS_FILE, 'wb') as f:
                pickle.dump({'encodings': known_face_encodings, 'roll_numbers': known_face_roll_numbers}, f)
            return jsonify({"success": True, "message": f"Removed {roll} from memory."})

    # CASE: Full retrain (Fallback)
    print("[AI ENGINE] Full re-training requested...")
    train_faces.train_models()
    load_cached_encodings()
    return jsonify({"success": True, "message": "Face array re-trained & synchronized cleanly."})

# ---------------------------------------------------------
# NEW: True Background AI Worker (Saves the Camera Feed)
# ---------------------------------------------------------
def ai_background_worker():
    """
    Runs continuously in the background. Grabs the latest frame, processes the heavy math, 
    and talks to Node without ever touching the video stream loop.
    """
    global latest_frame_for_ai, last_trigger_time
    
    while True:
        # Sleep for a tiny fraction of a second to prevent 100% CPU usage
        time.sleep(0.15)
        
        # If the camera hasn't turned on yet, wait.
        if latest_frame_for_ai is None:
            continue
            
        current_time = time.time()
        
        # Only evaluate if the cooldown has passed
        if current_time - last_trigger_time > COOLDOWN_SECONDS:
            
            # Make a safe copy of the frame so the video stream isn't interrupted
            frame_to_process = latest_frame_for_ai.copy()
            
            # OPTIMIZATION: Shrink image by 4x strictly to find the face locations fast
            small_frame = cv2.resize(frame_to_process, (0, 0), fx=0.25, fy=0.25)
            rgb_small_frame = cv2.cvtColor(small_frame, cv2.COLOR_BGR2RGB)
            
            # Look for faces in the small frame
            face_locations_small = face_recognition.face_locations(rgb_small_frame)

            if len(face_locations_small) > 0:
                print(f"[AI ENGINE] Detected {len(face_locations_small)} face(s) in background. Analyzing Liveness...")
                
                # Scale the locations back up to normal size so we extract the FULL details
                face_locations = []
                for (top, right, bottom, left) in face_locations_small:
                    face_locations.append((top * 4, right * 4, bottom * 4, left * 4))
                
                # Extract full-res RGB frame for maximum accuracy during encoding
                rgb_frame = cv2.cvtColor(frame_to_process, cv2.COLOR_BGR2RGB)
                
                # ====================================================================
                # NEW ANTI-SPOOFING LOGIC: DUAL LAYER LIVENESS
                # ====================================================================
                # Grab the first face found in the frame
                top, right, bottom, left = face_locations[0]
                
                # Crop the face out of the frame and convert to grayscale
                face_crop = rgb_frame[top:bottom, left:right]
                face_gray = cv2.cvtColor(face_crop, cv2.COLOR_RGB2GRAY)
                
                # Run the Dual Liveness analysis
                is_live, spoof_reason = analyze_face_liveness(face_gray)
                
                if not is_live:
                    print(f"[SECURITY ALERT] SPOOF DETECTED: {spoof_reason}")
                    set_status_with_timer({
                        "type": "SPOOF_WARNING",
                        "message": spoof_reason
                    })
                    # Skip the attendance marking process completely!
                    last_trigger_time = time.time() - 1.5 # Shorten cooldown so they can try again quickly
                    continue
                # ====================================================================

                # If the texture passes the LBP check, proceed to facial recognition
                face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)

                # Process the detected faces
                for face_encoding in face_encodings:
                    status = "UNKNOWN"
                    roll_number = None
                    confidence = 0.0

                    if len(known_face_encodings) > 0:
                        # High-precision tolerance to prevent false positives while camera focuses
                        matches = face_recognition.compare_faces(known_face_encodings, face_encoding, tolerance=0.48)
                        face_distances = face_recognition.face_distance(known_face_encodings, face_encoding)
                        
                        if len(face_distances) > 0:
                            best_match_index = np.argmin(face_distances)
                            
                            if matches[best_match_index]:
                                roll_number = known_face_roll_numbers[best_match_index]
                                status = "KNOWN"
                                confidence = round(((1.0 - face_distances[best_match_index]) * 100), 2)

                    # Baseline payload for legacy node route updates
                    legacy_payload = {
                        "status": status,
                        "roll_number": roll_number,
                        "confidence": confidence if status == "KNOWN" else 0.0
                    }
                    
                    try:
                        if status == "KNOWN":
                            # Hit the new synchronized controller
                            mark_payload = {
                                "roll_number": roll_number,
                                "confidence": confidence
                            }
                            
                            response = requests.post(ATTENDANCE_API_URL, json=mark_payload, timeout=2)
                            
                            if response.status_code == 200:
                                requests.post(NODE_API_URL, json=legacy_payload, timeout=2)
                                last_trigger_time = time.time()
                                print(f"[AI ENGINE] Verification Result: {status} | Roll No: {roll_number} | Valid Entry")
                                
                            elif response.status_code == 409:
                                msg = response.json().get("message", "⚠ Duplicate Entry Detected")
                                set_status_with_timer({
                                    "type": "DUPLICATE",
                                    "message": msg,
                                    "student": roll_number,
                                    "timestamp": datetime.datetime.now().isoformat()
                                })
                                last_trigger_time = time.time()
                                print(f"[AI ENGINE] Blocked Duplicate Entry for {roll_number}")
                                
                            elif response.status_code == 423:
                                set_status_with_timer({
                                    "type": "OUTSIDE_HOURS",
                                    "message": " Outside School Hours or Break — Attendance Marking is Paused"
                                })
                                last_trigger_time = time.time()
                                print("[AI ENGINE] Blocked Entry - Outside System Hours")
                        else:
                            # UNKNOWN face
                            def notify_unknown(payload, c_time):
                                global last_trigger_time
                                try:
                                    requests.post(NODE_API_URL, json=payload, timeout=2)
                                    last_trigger_time = c_time
                                except: pass

                            threading.Thread(target=notify_unknown, args=(legacy_payload, time.time())).start()
                            print("[AI ENGINE] Verification Result: UNKNOWN")
                            
                        # Break after one face to avoid race conditions
                        break 
                        
                    except Exception as e:
                        print(f"[API ERROR] Node backend communication failure: {e}")

# Start the background AI worker daemon immediately
threading.Thread(target=ai_background_worker, daemon=True).start()

# ---------------------------------------------------------
# Core Video Stream (Custom Byte Reader for ESP32)
# ---------------------------------------------------------
def generate_frames():
    """
    Manually fetches raw JPEG bytes from the ESP32-CAM HTTP stream.
    This bypasses cv2.VideoCapture() issues on network streams.
    """
    global latest_frame_for_ai
    
    # We maintain a separate session to keep the network connection persistent
    while True:
        try:
            # Connect to ESP32 stream
            stream = requests.get(ESP32_STREAM_URL, stream=True, timeout=5)
            bytes_buffer = b''
            
            # Loop through the incoming binary stream chunks
            for chunk in stream.iter_content(chunk_size=4096):
                bytes_buffer += chunk
                
                # Look for the start and end of a JPEG image
                a = bytes_buffer.find(b'\xff\xd8') # JPEG Start
                b = bytes_buffer.find(b'\xff\xd9') # JPEG End
                
                if a != -1 and b != -1:
                    # Extract the full JPEG image
                    jpg = bytes_buffer[a:b+2]
                    
                    # ====================================================================
                    # LOGIC FIX: AGGRESSIVE BUFFER FLUSH (Eliminates Stream Lag)
                    # ====================================================================
                    bytes_buffer = b''
                    
                    # Convert raw OpenCV frame
                    frame = cv2.imdecode(np.frombuffer(jpg, dtype=np.uint8), cv2.IMREAD_COLOR)
                    
                    if frame is not None:
                        # Update AI worker frame
                        latest_frame_for_ai = frame.copy()
                        
                        # Encode back to JPEG for the React dashboard
                        ret, buffer = cv2.imencode('.jpg', frame)
                        yield (b'--frame\r\n'
                               b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')
        
        except Exception as e:
            # If the stream crashes (e.g. WiFi drop), wait 2 seconds and auto-reconnect
            print(f"[STREAM ERROR] Connection failed: {e}. Retrying ESP32-CAM stream...")
            time.sleep(2)

@app.route('/video_feed')
def video_feed():
    # Uses our manual byte-stream generator instead of relying on cv2.VideoCapture
    return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, threaded=True)