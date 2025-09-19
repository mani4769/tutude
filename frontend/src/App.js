import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as faceDetection from '@tensorflow-models/face-detection';
import Papa from 'papaparse';
import './App.css';

function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isRecording, setIsRecording] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [faceDetector, setFaceDetector] = useState(null);
  const [cocoModel, setCocoModel] = useState(null);
  const [lastFaceTime, setLastFaceTime] = useState(Date.now());
  const [lookingAwayStart, setLookingAwayStart] = useState(null);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const [lastAlertTime, setLastAlertTime] = useState(0);
  const [stream, setStream] = useState(null);

  const addAlert = useCallback(async (message) => {
    const event = {
      type: message.includes('looking away') ? 'focus_loss' : message.includes('No face') ? 'no_face' : 'object_detected',
      message,
      timestamp: new Date(),
    };
    setAlerts(prev => [...prev, event]);
    try {
      const response = await fetch('http://localhost:5000/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
      if (!response.ok) {
        console.warn('Failed to log event to backend:', response.status);
      }
    } catch (err) {
      console.warn('Backend not available, event logged locally only:', err.message);
    }
  }, []);

    const onFaceResults = useCallback(async (faces) => {
    const now = Date.now();
    if (faces.length > 1) {
      if (now - lastAlertTime > 5000) {
        addAlert('Multiple faces detected');
        setLastAlertTime(now);
      }
    } else if (faces.length === 1) {
      setLastFaceTime(now);
      // Simple focus check
      const face = faces[0];
      const centerX = 0.5;
      const threshold = 0.2;
      if (Math.abs(face.box.xMin / videoRef.current.videoWidth - centerX) > threshold) {
        if (!lookingAwayStart) {
          setLookingAwayStart(now);
        } else if (now - lookingAwayStart > 5000 && now - lastAlertTime > 5000) {
          addAlert('User looking away for more than 5 seconds');
          setLastAlertTime(now);
          setLookingAwayStart(null);
        }
      } else {
        setLookingAwayStart(null);
      }
    } else {
      if (now - lastFaceTime > 10000 && now - lastAlertTime > 5000) {
        addAlert('No face detected for more than 10 seconds');
        setLastAlertTime(now);
        setLastFaceTime(now);
      }
    }
  }, [lastFaceTime, lookingAwayStart, addAlert, lastAlertTime]);

  useEffect(() => {
    // Load models
    const loadModels = async () => {
      try {
        const detector = await faceDetection.createDetector(
          faceDetection.SupportedModels.MediaPipeFaceDetector,
          { runtime: 'tfjs' }
        );
        setFaceDetector(detector);
      } catch (err) {
        console.error('Face detector failed:', err);
      }

      const model = await cocoSsd.load();
      setCocoModel(model);
    };
    loadModels();
  }, []);

  const startRecording = async () => {
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }
      const recorder = new MediaRecorder(newStream);
      recorder.ondataavailable = (event) => {
        console.log('Data available:', event.data.size);
        if (event.data.size > 0) {
          setRecordedChunks(prev => [...prev, event.data]);
        }
      };
      recorder.onstop = () => {
        console.log('Recording stopped, chunks:', recordedChunks.length);
        if (recordedChunks.length > 0) {
          const blob = new Blob(recordedChunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'interview.webm';
          document.body.appendChild(a); // Ensure it's in DOM
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          setRecordedChunks([]);
        }
      };
      recorder.start(1000); // Collect data every 1 second
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      console.error('Error starting recording:', err);
    }
  };  useEffect(() => {
    if (faceDetector && cocoModel && videoRef.current && canvasRef.current && isRecording) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const detect = async () => {
        if (videoRef.current.readyState === 4) {
          canvas.width = videoRef.current.videoWidth;
          canvas.height = videoRef.current.videoHeight;
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          
          const faces = await faceDetector.estimateFaces(videoRef.current);
          await onFaceResults(faces);
          
          const predictions = await cocoModel.detect(canvas);
          predictions.forEach(prediction => {
            if (['cell phone', 'book', 'laptop', 'remote', 'tv', 'keyboard', 'mouse', 'microwave', 'oven', 'toaster', 'sink', 'refrigerator', 'clock', 'scissors', 'hair drier', 'toothbrush'].includes(prediction.class) && prediction.score > 0.5) {
              const now = Date.now();
              if (now - lastAlertTime > 5000) { // Throttle to once per 5 seconds
                addAlert(`${prediction.class} detected`);
                setLastAlertTime(now);
              }
            }
          });
        }
      };
      const interval = setInterval(detect, 500); // Every 500ms to reduce lag
      return () => clearInterval(interval);
    }
  }, [faceDetector, cocoModel, isRecording, onFaceResults, addAlert, lastAlertTime]);

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setMediaRecorder(null);
      setIsRecording(false);
      
      // Stop camera tracks
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
      
      // Reset states
      setLastFaceTime(Date.now());
      setLookingAwayStart(null);
      setLastAlertTime(0);
      
      // Download CSV
      const csv = Papa.unparse(alerts.map(alert => ({
        Timestamp: alert.timestamp.toISOString(),
        Message: alert.message,
        Type: alert.type
      })));
      const csvBlob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const csvUrl = URL.createObjectURL(csvBlob);
      const csvA = document.createElement('a');
      csvA.href = csvUrl;
      csvA.download = 'proctoring_report.csv';
      csvA.click();
      URL.revokeObjectURL(csvUrl);
    }
  };

  return (
    <div className="App">
      <h1>Video Proctoring System</h1>
      <div className="video-container">
        <video ref={videoRef} autoPlay muted />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>
      <div className="controls">
        <button onClick={startRecording} disabled={isRecording}>Start Interview</button>
        <button onClick={stopRecording} disabled={!isRecording}>Stop Interview</button>
      </div>
      <div className="alerts">
        <h2>Real-time Alerts</h2>
        <ul>
          {alerts.map((alert, index) => (
            <li key={index}>{alert.timestamp.toLocaleTimeString()}: {alert.message}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default App;
