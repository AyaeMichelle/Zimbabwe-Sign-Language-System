/* eslint-disable no-unused-vars */
import React, { useState, useRef, useEffect, useCallback } from "react";
import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";
import { drawConnectors, drawLandmarks } from "@mediapipe/drawing_utils";
import { HAND_CONNECTIONS } from "@mediapipe/hands";
import Webcam from "react-webcam";
import { SignImageData } from "../src/assets/SignImages";
import { useSelector } from "react-redux";
import ProgressBar from "../components/ProgressBar";
import { auth, db } from "../firebase";
import { doc, setDoc, increment, serverTimestamp } from "firebase/firestore";
import { toast } from "react-toastify";

let startTime = "";
let lastSavedGesture = "";
let lastSavedTime = 0;

const Detect = () => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const requestRef = useRef();

  const [webcamRunning, setWebcamRunning] = useState(false);
  const [gestureOutput, setGestureOutput] = useState("");
  const [gestureRecognizer, setGestureRecognizer] = useState(null);
  const [runningMode, setRunningMode] = useState("IMAGE");
  const [progress, setProgress] = useState(0);
  const [currentImage, setCurrentImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [webcamReady, setWebcamReady] = useState(false);
  const [gestureHistory, setGestureHistory] = useState([]);

  const { accessToken } = useSelector((state) => state.auth);

  // 🔹 Save detected sign to Firestore
  const saveSignToFirestore = async (gestureName) => {
    try {
      const user = auth.currentUser;
      if (!user || !user.uid) {
        console.error("No authenticated user");
        return;
      }
      if (!gestureName || gestureName.trim() === "") {
        console.error("Invalid gesture name");
        return;
      }

      const now = Date.now();
      if (lastSavedGesture === gestureName && now - lastSavedTime < 3000) return; // prevent duplicates
      lastSavedGesture = gestureName;
      lastSavedTime = now;

      const signDocRef = doc(db, "users", user.uid, "signData", gestureName);

      // Use setDoc with merge to safely create/update
      await setDoc(
        signDocRef,
        {
          SignDetected: gestureName,
          lastUpdated: serverTimestamp(),
          count: increment(1),
        },
        { merge: true }
      );

      const userRef = doc(db, "users", user.uid);

      // Create user document if it doesn’t exist
      await setDoc(userRef, { totalSigns: increment(1) }, { merge: true });

      console.log(`Gesture "${gestureName}" saved successfully`);
    } catch (err) {
      console.error("Error saving gesture:", err);
    }
  };

  // Load gesture recognizer
  useEffect(() => {
    let recognizer;
    const loadRecognizer = async () => {
      try {
        setLoading(true);
        setError("");

        console.log("Loading gesture recognizer...");

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        console.log("Vision tasks resolver loaded");

        recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "/Trained_Model/gesture_recognizer.task",
          },
          numHands: 2,
          runningMode: "IMAGE",
        });

        console.log("Gesture recognizer loaded successfully");
        setGestureRecognizer(recognizer);
      } catch (err) {
        console.error("Failed to load gesture recognizer:", err);
        setError(`Failed to load model: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    loadRecognizer();

    return () => {
      if (recognizer) {
        recognizer.close();
      }
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  // Rotate practice images every 5 seconds
  useEffect(() => {
    if (!webcamRunning) return;

    const intervalId = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * SignImageData.length);
      setCurrentImage(SignImageData[randomIndex]);
    }, 5000);

    return () => clearInterval(intervalId);
  }, [webcamRunning]);

  // Predict gestures from webcam
  const predictWebcam = useCallback(() => {
    if (!gestureRecognizer || !webcamRef.current?.video) return;

    const video = webcamRef.current.video;

    if (video.readyState !== 4 || video.videoWidth === 0 || video.videoHeight === 0) return;

    try {
      if (runningMode === "IMAGE") {
        gestureRecognizer.setOptions({ runningMode: "VIDEO" });
        setRunningMode("VIDEO");
      }

      const nowInMs = Date.now();
      const results = gestureRecognizer.recognizeForVideo(video, nowInMs);

      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const width = video.videoWidth;
      const height = video.videoHeight;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      ctx.clearRect(0, 0, width, height);

      if (results.landmarks && results.landmarks.length > 0) {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.translate(-width, 0);

        results.landmarks.forEach((landmarks) => {
          const mirroredLandmarks = landmarks.map((landmark) => ({
            ...landmark,
            x: width - landmark.x,
          }));

          drawConnectors(ctx, mirroredLandmarks, HAND_CONNECTIONS, {
            color: "#00FF00",
            lineWidth: 4,
          });
          drawLandmarks(ctx, mirroredLandmarks, {
            color: "#FF0000",
            lineWidth: 2,
            radius: 4,
          });
        });

        ctx.restore();
      }

      // Gesture recognition results
      if (results.gestures && results.gestures.length > 0 && results.gestures[0].length > 0) {
        const gesture = results.gestures[0][0];
        const confidence = Math.round(gesture.score * 100);
        const gestureName = gesture.categoryName;

        setGestureOutput(gestureName);
        setProgress(confidence);

        // Save to Firestore if confident enough (e.g. > 70%)
        if (confidence > 70) {
          saveSignToFirestore(gestureName);
        }

        setGestureHistory((prev) => [
          { gesture: gestureName, confidence, timestamp: Date.now() },
          ...prev.slice(0, 9),
        ]);
      } else {
        if (gestureOutput) {
          setGestureOutput("");
          setProgress(0);
        }
      }
    } catch (err) {
      console.error("Error during prediction:", err);
    }
  }, [gestureRecognizer, runningMode, gestureOutput]);

  const animate = useCallback(() => {
    if (!webcamRunning) return;
    predictWebcam();
    if (webcamRunning) requestRef.current = requestAnimationFrame(animate);
  }, [predictWebcam, webcamRunning]);

  useEffect(() => {
    if (webcamRunning && webcamReady) {
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [webcamRunning, webcamReady, animate]);

  const enableCam = useCallback(() => {
    if (!gestureRecognizer) {
      alert("Gesture recognizer not loaded yet. Please wait...");
      return;
    }

    if (webcamRunning) {
      setWebcamRunning(false);
      setCurrentImage(null);
      setGestureOutput("");
      setProgress(0);
      setGestureHistory([]);
    } else {
      setWebcamRunning(true);
      startTime = new Date();
    }
  }, [gestureRecognizer, webcamRunning]);

  const handleWebcamLoad = useCallback(() => {
    setWebcamReady(true);
  }, []);

  const handleWebcamError = useCallback((error) => {
    console.error("Webcam error:", error);
    setError("Failed to access webcam. Please check permissions.");
    setWebcamReady(false);
  }, []);

  if (loading) {
    return (
      <div className="min-h-[90vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading gesture recognizer...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[90vh] flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <p className="text-xl text-red-400 mb-2">Error</p>
          <p className="text-sm text-gray-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-yellow-600 hover:bg-yellow-500 text-white px-4 py-2 rounded-lg transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[90vh] flex flex-col lg:flex-row justify-center items-start lg:items-stretch gap-8 px-4 lg:px-8 py-8">
      {accessToken ? (
        <>
          {/* Left: Webcam and Canvas */}
          <div className="flex flex-col items-center w-full lg:w-2/3">
            <div className="relative w-full max-w-4xl bg-black rounded-xl overflow-hidden shadow-2xl" style={{ width: "640px", height: "480px" }}>
              <Webcam
                ref={webcamRef}
                audio={false}
                screenshotFormat="image/jpeg"
                videoConstraints={{
                  width: 640,
                  height: 480,
                  facingMode: "user",
                }}
                onUserMedia={handleWebcamLoad}
                onUserMediaError={handleWebcamError}
                className="w-full h-full object-cover"
                mirrored={true}
              />
              <canvas
                ref={canvasRef}
                className="absolute top-0 left-0 w-full h-full pointer-events-none"
                style={{ zIndex: 10 }}
              />

              {webcamRunning && !gestureOutput && (
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-70 text-white px-4 py-2 rounded-lg">
                  <p className="text-sm">Show your hand to the camera</p>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-4 text-center w-full max-w-2xl">
              <button
                onClick={enableCam}
                className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 ${
                  webcamRunning
                    ? "bg-red-600 hover:bg-red-500 text-white shadow-lg"
                    : "bg-yellow-600 hover:bg-yellow-500 text-white shadow-lg"
                }`}
              >
                {webcamRunning ? "Stop Detection" : "Start Detection"}
              </button>

              {(gestureOutput || progress > 0) && (
                <div className="bg-gray-800 rounded-xl p-6 shadow-lg">
                  {gestureOutput && (
                    <p className="text-4xl font-bold text-green-400 mb-3">
                      {gestureOutput}
                    </p>
                  )}
                  <ProgressBar progress={progress} />
                  <p className="text-lg text-gray-300 mt-2">
                    Confidence: {progress}%
                  </p>
                </div>
              )}

              {gestureHistory.length > 0 && (
                <div className="bg-gray-800 rounded-xl p-4 shadow-lg">
                  <h3 className="text-lg font-bold text-yellow-400 mb-3">
                    Recent Gestures
                  </h3>
                  <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                    {gestureHistory.map((item, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center bg-gray-700 px-3 py-2 rounded"
                      >
                        <span className="text-green-400 font-medium">
                          {item.gesture}
                        </span>
                        <span className="text-gray-300 text-sm">
                          {item.confidence}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Practice Images */}
          <div className="flex flex-col items-center w-full lg:w-1/3 space-y-6">
            <h2 className="text-3xl font-bold text-yellow-400 text-center">
              Practice Image
            </h2>

            <div className="w-full h-[500px] bg-gray-900 rounded-xl shadow-2xl flex items-center justify-center overflow-hidden">
              {currentImage ? (
                <img
                  src={currentImage.url}
                  alt="sign language practice"
                  className="w-full h-full object-contain p-4"
                />
              ) : (
                <div className="text-center p-8">
                  <p className="text-gray-400 text-lg">
                    Click "Start Detection" to begin practicing with images.
                  </p>
                </div>
              )}
            </div>

            {webcamRunning && (
              <div className="bg-blue-900 bg-opacity-50 rounded-lg p-4 text-center">
                <p className="text-blue-300 text-sm">
                  Images change every 5 seconds • Keep your hands visible
                </p>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="w-full text-center py-16">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-pink-400 to-yellow-500 text-transparent bg-clip-text mb-6">
            Please Login!
          </h1>
          <p className="text-gray-400 text-xl">
            Login to track your progress and save detection data.
          </p>
        </div>
      )}
    </div>
  );
};

export default Detect;
