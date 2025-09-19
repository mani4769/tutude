# Tutude Video Proctoring System

A real-time video proctoring system that detects focus loss and unauthorized objects during online interviews.

## Features

- Real-time video capture from webcam
- Face detection and gaze tracking using MediaPipe Face Mesh
- Object detection for phones, books, and other devices using TensorFlow.js COCO-SSD
- Alerts for focus loss, no face detection, multiple faces, and suspicious objects
- Backend API for logging events and generating reports
- Proctoring report with integrity score

## Tech Stack

- **Frontend**: React, TensorFlow.js, MediaPipe
- **Backend**: Node.js, Express, MongoDB
- **AI/ML**: MediaPipe Face Mesh, COCO-SSD

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- Webcam access

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file with your MongoDB URI:
   ```
   MONGODB_URI=mongodb://localhost:27017/tutude
   ```

4. Start the backend server:
   ```bash
   npm start
   ```
   The server will run on http://localhost:5000

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```
   The app will open at http://localhost:3000

## Usage

1. Open the frontend in your browser
2. Grant camera permissions
3. Click "Start Interview" to begin proctoring
4. The system will automatically detect faces, gaze, and objects
5. Alerts will appear in real-time for any suspicious activity
6. Click "Stop Interview" to end and generate a report

## API Endpoints

- `POST /api/events` - Log a proctoring event
- `GET /api/events` - Retrieve all logged events
- `GET /api/reports` - Generate a proctoring report

## Deployment

- **Frontend**: Deploy to Vercel or Netlify
- **Backend**: Deploy to Heroku or Railway
- **Database**: Use MongoDB Atlas for cloud database

## Demo

[Live Demo Link](https://tutude-proctoring.vercel.app) (placeholder)

## Sample Report

The system generates reports including:
- Candidate Name
- Interview Duration
- Number of focus losses
- Suspicious events count
- Final Integrity Score (100 - deductions)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT License
