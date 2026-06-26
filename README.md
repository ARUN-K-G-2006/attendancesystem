# AI Enabled Face Recognition Based Attendance System

## About the Project

AI Enabled Face Recognition Based Attendance System is an automated attendance management solution that uses real-time face recognition to mark student attendance. The system utilizes an ESP32-CAM for live video streaming, a Python-based AI engine for face recognition and liveness verification, a Node.js backend for attendance processing, and a React dashboard for monitoring and administration.

## Hardware Used

ESP32-CAM (AI Thinker Module)

## Tech Stack

* **AI Service:** Python, Flask, OpenCV, Face Recognition Library
* **Backend:** Node.js, Express.js, MySQL
* **Frontend:** React.js, Tailwind CSS
* **Firmware:** Arduino IDE (ESP32-CAM)

## Project Structure

```
ATTENDANCE_SYSTEM
│
├── ai_service
│   ├── __pycache__
│   │   └── train_faces.cpython-310.pyc
│   ├── cache
│   │   └── face_encodings.pkl
│   ├── photos\registered_students\
│   ├── results
│   │   ├── AI_Metrics_Report.txt
│   │   ├── ai_model_analysis.png
│   │   ├── decision_boundary.png
│   │   ├── epochs_evaluation.png
│   │   └── system_performance_report.txt
│   ├── venv\
│   ├── ai_models.py
│   ├── app.py
│   ├── auto_evaluate.py
│   ├── train_faces.py
│   └── requirements.txt
│
├── backend
│   ├── node_modules\
│   ├── src\controllers
│   │   └── attendanceController.js
│   ├── package-lock.json
│   ├── package.json
│   ├── seed_db.js
│   └── server.js
│
├── esp32_hardware\CameraWebServer
│   ├── CameraWebServer.ino
│   ├── app_httpd.cpp
│   ├── camera_pins.h
│   └── camera_index.h
│
├── frontend
│   ├── node_modules\
│   ├── public
│   │   ├── register_students\
│   │   ├── attendance.png
│   │   ├── index.html
│   │   └── sece-logo.jpg
│   ├── src
│   │   ├── components
│   │   │   ├── Login.jsx
│   │   │   ├── StudentDetail.jsx
│   │   │   └── StudentLedger.jsx
│   │   ├── pages
│   │   │   ├── CameraDashboard.jsx
│   │   │   ├── ModifyRecord.jsx
│   │   │   ├── Register.jsx
│   │   │   └── RemoveStudent.jsx
│   │   ├── App.js
│   │   └── index.css
│   ├── package-lock.json
│   ├── package.json
│   ├── postcss.config.js
│   └── tailwind.config.js
│
├── README.md
└── .gitignore
```

---

## How to Run This Project

### 1. Setup the Backend

```
cd backend
npm install
node server.js
```

### 2. Setup the Frontend

```bash
cd frontend
npm install
npm start
```

### 3. Upload ESP32-CAM Firmware

1. Open `CameraWebServer.ino` in Arduino IDE.
2. Configure Wi-Fi credentials.
3. Upload the firmware to ESP32-CAM.
4. Update the ESP32 stream URL in `app.py`.

### 4. Setup the AI Service

```bash
cd ai_service
pip install -r requirements.txt
python app.py
```
