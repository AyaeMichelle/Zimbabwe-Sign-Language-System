import React, { useState, useRef, useEffect, useCallback } from "react";
import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";
import { drawConnectors, drawLandmarks } from "@mediapipe/drawing_utils";
import { HAND_CONNECTIONS } from "@mediapipe/hands";
import Webcam from "react-webcam";
import { SignImageData } from "../src/assets/SignImages";
import { useSelector, useDispatch } from "react-redux";
import ProgressBar from "../components/ProgressBar";
import { addSignData } from "../redux/actions/signdataaction";
import Spinner from "../components/Spinner";

let startTime = "";
let lastSpokenRef = { current: "" };

// ============= TRANSLATION DICTIONARIES =============
const translations = {
  // Common words
  hello: { en: "hello", sn: "mhoro", nd: "sawubona" },
  goodbye: { en: "goodbye", sn: "chisarai", nd: "sala kahle" },
  thank: { en: "thank you", sn: "ndatenda", nd: "ngiyabonga" },
  please: { en: "please", sn: "ndapota", nd: "ngicela" },
  yes: { en: "yes", sn: "hongu", nd: "yebo" },
  no: { en: "no", sn: "kwete", nd: "cha" },
  help: { en: "help", sn: "batsira", nd: "siza" },
  sorry: { en: "sorry", sn: "ndine urombo", nd: "ngiyaxolisa" },
  love: { en: "love", sn: "rudo", nd: "uthando" },
  good: { en: "good", sn: "zvakanaka", nd: "kuhle" },
  bad: { en: "bad", sn: "zvakaipa", nd: "kubi" },
  water: { en: "water", sn: "mvura", nd: "amanzi" },
  food: { en: "food", sn: "chikafu", nd: "ukudla" },
  home: { en: "home", sn: "kumba", nd: "ekhaya" },
  school: { en: "school", sn: "chikoro", nd: "isikole" },
  friend: { en: "friend", sn: "shamwari", nd: "umngane" },
  family: { en: "family", sn: "mhuri", nd: "umndeni" },
  money: { en: "money", sn: "mari", nd: "imali" },
  time: { en: "time", sn: "nguva", nd: "isikhathi" },
  day: { en: "day", sn: "zuva", nd: "usuku" },
};

const translateWord = (word, targetLang) => {
  const lowercaseWord = word.toLowerCase();
  if (translations[lowercaseWord]) {
    return translations[lowercaseWord][targetLang] || word;
  }
  return word;
};

const translateSentence = (sentence, targetLang) => {
  if (targetLang === "en") return sentence;
  const words = sentence.split(" ");
  return words.map(word => translateWord(word, targetLang)).join(" ");
};

// ============= SENTENCE BUILDER =============
const PAUSE_THRESHOLD = 2000; // 2 seconds pause to end sentence
const MIN_CONFIDENCE = 50;
const COOLDOWN = 800; // 0.8 seconds between same gestures

const Detect = () => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const requestRef = useRef();
  const videoRef = useRef(null);
  const videoCanvasRef = useRef(null);

  const [webcamRunning, setWebcamRunning] = useState(false);
  const [gestureOutput, setGestureOutput] = useState("");
  const [gestureRecognizer, setGestureRecognizer] = useState(null);
  const [runningMode, setRunningMode] = useState("IMAGE");
  const [progress, setProgress] = useState(0);
  const [currentImage, setCurrentImage] = useState(null);
  const [gestureHistory, setGestureHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [webcamReady, setWebcamReady] = useState(false);

  const [lastGesture, setLastGesture] = useState("");
  const lastDetectedTimeRef = useRef(0);

  // ============= NEW: SENTENCE CONSTRUCTION =============
  const [gestureBuffer, setGestureBuffer] = useState([]);
  const [currentSentence, setCurrentSentence] = useState("");
  const [completedSentences, setCompletedSentences] = useState([]);
  const [language, setLanguage] = useState("en");
  const lastGestureTimeRef = useRef(Date.now());
  const sentenceTimeoutRef = useRef(null);

  // ============= NEW: VIDEO UPLOAD =============
  const [uploadedVideo, setUploadedVideo] = useState(null);
  const [videoProcessing, setVideoProcessing] = useState(false);
  const [videoResults, setVideoResults] = useState([]);
  const videoFileRef = useRef(null);

  const { accessToken } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  // Speak detected gesture
  useEffect(() => {
    if (!gestureOutput || lastSpokenRef.current === gestureOutput) return;
    if (progress < MIN_CONFIDENCE) return;

    const timer = setTimeout(() => {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(gestureOutput);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
      lastSpokenRef.current = gestureOutput;
    }, 100);

    return () => clearTimeout(timer);
  }, [gestureOutput, progress]);

  // ============= NEW: SENTENCE TIMEOUT HANDLER =============
  useEffect(() => {
    if (gestureBuffer.length === 0) return;

    if (sentenceTimeoutRef.current) {
      clearTimeout(sentenceTimeoutRef.current);
    }

    sentenceTimeoutRef.current = setTimeout(() => {
      if (gestureBuffer.length > 0) {
        finalizeSentence();
      }
    }, PAUSE_THRESHOLD);

    return () => {
      if (sentenceTimeoutRef.current) {
        clearTimeout(sentenceTimeoutRef.current);
      }
    };
  }, [gestureBuffer]);

  const finalizeSentence = useCallback(() => {
    if (gestureBuffer.length === 0) return;

    const sentence = gestureBuffer.map(g => g.gesture).join(" ");
    const translatedSentence = translateSentence(sentence, language);
    
    setCurrentSentence(translatedSentence);
    setCompletedSentences(prev => [...prev, { 
      original: sentence, 
      translated: translatedSentence, 
      language, 
      timestamp: Date.now() 
    }]);

    // Speak the sentence
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(translatedSentence);
    utterance.lang = language === "en" ? "en-US" : "en-GB";
    window.speechSynthesis.speak(utterance);

    setGestureBuffer([]);
    lastGestureTimeRef.current = Date.now();
  }, [gestureBuffer, language]);

  // Load gesture recognizer
  useEffect(() => {
    let recognizer;
    const loadRecognizer = async () => {
      try {
        setLoading(true);
        setError("");

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "/Trained_Model/gesture_recognizer_2025.task",
          },
          numHands: 2,
          runningMode: "IMAGE",
        });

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
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // Rotate practice images
  useEffect(() => {
    const intervalId = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * SignImageData.length);
      setCurrentImage(SignImageData[randomIndex]);
    }, 5000);
    return () => clearInterval(intervalId);
  }, []);

  // ============= CONTINUOUS PREDICTION WITH SENTENCE BUILDING =============
  const predictWebcam = useCallback(() => {
    if (!gestureRecognizer || !webcamRef.current?.video) return;

    const video = webcamRef.current.video;
    if (video.readyState !== 4 || video.videoWidth === 0 || video.videoHeight === 0)
      return;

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
          drawConnectors(ctx, landmarks, HAND_CONNECTIONS, { color: "#00FF00", lineWidth: 4 });
          drawLandmarks(ctx, landmarks, { color: "#FF0000", lineWidth: 2, radius: 4 });
        });

        ctx.restore();
      }

      if (results.gestures && results.gestures.length > 0 && results.gestures[0].length > 0) {
        const gesture = results.gestures[0][0];
        const confidence = Math.round(gesture.score * 100);
        const gestureName = gesture.categoryName;

        setGestureOutput(gestureName);
        setProgress(confidence);

        if (gestureName) {
          setGestureHistory((prev) => {
            const filtered = prev.filter((item) => item.gesture !== gestureName);
            const newHistory = [{ gesture: gestureName, confidence, timestamp: Date.now() }, ...filtered];
            return newHistory.slice(0, 5);
          });
        }

        // ============= CONTINUOUS RECOGNITION WITH COOLDOWN =============
        // ✅ ONLY ADD TO SENTENCE IF LANDMARKS ARE DETECTED
        const now = Date.now();
        const hasLandmarks = results.landmarks && results.landmarks.length > 0;
        
        if (gestureName !== lastGesture && now - lastDetectedTimeRef.current > COOLDOWN && confidence > MIN_CONFIDENCE) {
          dispatch(addSignData(gestureName));
          
          // Add to sentence buffer ONLY if landmarks were drawn
          if (hasLandmarks) {
            setGestureBuffer(prev => [...prev, { gesture: gestureName, confidence, timestamp: now }]);
            lastGestureTimeRef.current = now;
          }
          
          setLastGesture(gestureName);
          lastDetectedTimeRef.current = now;
        }

      } else {
        setGestureOutput("");
        setProgress(0);
      }
    } catch (err) {
      console.error("Error during prediction:", err);
    }
  }, [gestureRecognizer, runningMode, lastGesture, dispatch]);

  const animate = useCallback(() => {
    if (!webcamRunning) return;
    predictWebcam();
    requestRef.current = requestAnimationFrame(animate);
  }, [predictWebcam, webcamRunning]);

  useEffect(() => {
    if (webcamRunning && webcamReady) {
      requestRef.current = requestAnimationFrame(animate);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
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

    setWebcamRunning((prev) => !prev);
    if (webcamRunning) {
      setGestureOutput("");
      setProgress(0);
      setGestureHistory([]);
      setLastGesture("");
      lastDetectedTimeRef.current = 0;
      setGestureBuffer([]);
      setCurrentSentence("");
    } else {
      startTime = new Date();
    }
  }, [gestureRecognizer, webcamRunning]);

  // ============= NEW: VIDEO UPLOAD HANDLER =============
  const handleVideoUpload = useCallback((event) => {
    const file = event.target.files[0];
    if (!file) return;

    const videoURL = URL.createObjectURL(file);
    setUploadedVideo(videoURL);
    setVideoResults([]);
    
    if (videoFileRef.current) {
      videoFileRef.current = null;
    }
  }, []);

  // ============= NEW: PROCESS UPLOADED VIDEO =============
  const processVideo = useCallback(async () => {
    if (!uploadedVideo || !gestureRecognizer) return;

    setVideoProcessing(true);
    setVideoResults([]);

    const video = videoRef.current;
    const canvas = videoCanvasRef.current;
    const ctx = canvas.getContext("2d");

    try {
      // Switch to VIDEO mode
      if (runningMode === "IMAGE") {
        await gestureRecognizer.setOptions({ runningMode: "VIDEO" });
        setRunningMode("VIDEO");
      }

      const detectedGestures = [];
      let lastDetected = "";
      let lastDetectedTime = 0;

      const processFrame = () => {
        if (video.paused || video.ended) {
          // Finalize results
          const sentence = detectedGestures.map(g => g.gesture).join(" ");
          const translatedSentence = translateSentence(sentence, language);
          
          setVideoResults([{
            original: sentence,
            translated: translatedSentence,
            gestures: detectedGestures,
            language
          }]);

          // Speak the result
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(translatedSentence);
          utterance.lang = language === "en" ? "en-US" : "en-GB";
          window.speechSynthesis.speak(utterance);

          setVideoProcessing(false);
          return;
        }

        if (video.readyState === 4) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          const nowInMs = Date.now();
          const results = gestureRecognizer.recognizeForVideo(video, nowInMs);

          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          if (results.landmarks && results.landmarks.length > 0) {
            results.landmarks.forEach((landmarks) => {
              drawConnectors(ctx, landmarks, HAND_CONNECTIONS, { color: "#00FF00", lineWidth: 4 });
              drawLandmarks(ctx, landmarks, { color: "#FF0000", lineWidth: 2, radius: 4 });
            });
          }

          if (results.gestures && results.gestures.length > 0 && results.gestures[0].length > 0) {
            const gesture = results.gestures[0][0];
            const confidence = Math.round(gesture.score * 100);
            const gestureName = gesture.categoryName;

            // ✅ ONLY ADD TO RESULTS IF LANDMARKS ARE DETECTED
            const hasLandmarks = results.landmarks && results.landmarks.length > 0;

            if (gestureName !== lastDetected && 
                nowInMs - lastDetectedTime > COOLDOWN && 
                confidence > MIN_CONFIDENCE &&
                hasLandmarks) {
              detectedGestures.push({ gesture: gestureName, confidence, timestamp: nowInMs });
              lastDetected = gestureName;
              lastDetectedTime = nowInMs;
            }
          }
        }

        requestAnimationFrame(processFrame);
      };

      video.play();
      processFrame();

    } catch (err) {
      console.error("Error processing video:", err);
      setError(`Video processing failed: ${err.message}`);
      setVideoProcessing(false);
    }
  }, [uploadedVideo, gestureRecognizer, runningMode, language]);

  const clearSentences = useCallback(() => {
    setCompletedSentences([]);
    setCurrentSentence("");
    setGestureBuffer([]);
  }, []);

  const handleWebcamLoad = useCallback(() => setWebcamReady(true), []);
  const handleWebcamError = useCallback((err) => {
    console.error(err);
    setError("Failed to access webcam");
    setWebcamReady(false);
  }, []);

  if (loading) return <Spinner />;
  if (error) return <div className="min-h-[90vh] flex items-center justify-center">Error: {error}</div>;

  return (
    <div className="min-h-[90vh] flex flex-col justify-center items-start gap-6 px-4 lg:px-8 py-8">
      {accessToken ? (
        <>
          {/* Language Selector */}
          <div className="w-full flex justify-center gap-4">
            <button
              onClick={() => setLanguage("en")}
              className={`px-6 py-2 rounded-lg font-semibold ${language === "en" ? "bg-primary text-black" : "bg-gray-700 text-white"}`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage("sn")}
              className={`px-6 py-2 rounded-lg font-semibold ${language === "sn" ? "bg-primary text-black" : "bg-gray-700 text-white"}`}
            >
              Shona
            </button>
            <button
              onClick={() => setLanguage("nd")}
              className={`px-6 py-2 rounded-lg font-semibold ${language === "nd" ? "bg-primary text-black" : "bg-gray-700 text-white"}`}
            >
              Ndebele
            </button>
          </div>

          <div className="flex flex-col lg:flex-row w-full gap-8">
            {/* Left: Webcam Section */}
            <div className="flex flex-col items-center w-full lg:w-2/3">
              <div className="relative w-full max-w-4xl bg-black rounded-xl overflow-hidden shadow-2xl" style={{ width: "640px", height: "480px" }}>
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  mirrored={true}
                  screenshotFormat="image/jpeg"
                  videoConstraints={{ width: 640, height: 480, facingMode: "user" }}
                  onUserMedia={handleWebcamLoad}
                  onUserMediaError={handleWebcamError}
                  className="w-full h-full object-cover"
                />
                <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full pointer-events-none" />
              </div>

              <div className="mt-6 space-y-4 text-center w-full max-w-2xl">
                <button
                  onClick={enableCam}
                  className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 ${webcamRunning ? "bg-red-600 hover:bg-red-500 text-white shadow-lg" : "bg-primary hover:bg-secondary text-black shadow-lg"}`}
                >
                  {webcamRunning ? "Stop Detection" : "Start Detection"}
                </button>

                {(gestureOutput || progress > 0) && (
                  <div className="bg-gray-800 rounded-xl p-6 shadow-lg">
                    {gestureOutput && <p className="text-4xl font-bold text-green-400 mb-3">{gestureOutput}</p>}
                    <ProgressBar progress={progress} />
                    <p className="text-lg text-gray-300 mt-2">Confidence: {progress}%</p>
                  </div>
                )}

                {/* ============= NEW: CURRENT SENTENCE DISPLAY ============= */}
                {gestureBuffer.length > 0 && (
                  <div className="bg-blue-900 rounded-xl p-6 shadow-lg">
                    <h3 className="text-lg font-bold text-primary mb-2">Building Sentence...</h3>
                    <p className="text-2xl text-white">
                      {gestureBuffer.map(g => g.gesture).join(" ")}
                    </p>
                    <p className="text-sm text-gray-300 mt-2">
                      ({gestureBuffer.length} gesture{gestureBuffer.length > 1 ? "s" : ""} detected)
                    </p>
                  </div>
                )}

                {/* ============= NEW: COMPLETED SENTENCES ============= */}
                {completedSentences.length > 0 && (
                  <div className="bg-green-900 rounded-xl p-6 shadow-lg">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-lg font-bold text-primary">Completed Sentences</h3>
                      <button
                        onClick={clearSentences}
                        className="px-3 py-1 bg-red-600 text-white rounded-lg text-sm"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {completedSentences.map((sent, idx) => (
                        <div key={idx} className="bg-gray-800 p-3 rounded-lg">
                          <p className="text-xl text-white font-semibold">{sent.translated}</p>
                          <p className="text-sm text-gray-400 mt-1">Original: {sent.original}</p>
                          <p className="text-xs text-gray-500">Language: {sent.language.toUpperCase()}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {gestureHistory.length > 0 && (
                  <div className="bg-gray-800 rounded-xl p-4 shadow-lg">
                    <h3 className="text-lg font-bold text-primary mb-3">Recent Gestures</h3>
                    <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto">
                      {gestureHistory.map((item, index) => (
                        <div key={index} className="flex justify-between items-center bg-gray-700 px-3 py-2 rounded">
                          <span className="text-green-400 font-medium">{item.gesture}</span>
                          <span className="text-gray-300 text-sm">{item.confidence}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Practice Image + Video Upload */}
            <div className="flex flex-col items-center w-full lg:w-1/3 space-y-6">
              <h3 className="text-5xl font-bold bg-primary-gradient text-transparent bg-clip-text">Practice Images</h3>
              <div className="w-full h-[500px] bg-gray-900 rounded-xl shadow-2xl flex items-center justify-center overflow-hidden">
                {currentImage ? (
                  <img src={currentImage.url} alt="Practice" className="w-full h-full object-contain p-4" />
                ) : (
                  <div className="text-center p-8">
                    <p className="text-gray-400 text-lg">Practice images will appear here.</p>
                  </div>
                )}
              </div>
              <div className="bg-primary rounded-lg p-4 text-center">
                <p className="text-black text-lg">Images change every 5 seconds • Keep hands visible</p>
              </div>

              {/* ============= NEW: VIDEO UPLOAD SECTION ============= */}
              <div className="w-full bg-gray-800 rounded-xl p-6 shadow-lg">
                <h3 className="text-2xl font-bold text-primary mb-4">Upload Video</h3>
                <input
                  type="file"
                  accept="video/mp4,video/avi,video/mov"
                  onChange={handleVideoUpload}
                  className="w-full mb-4 text-white"
                />
                
                {uploadedVideo && (
                  <>
                    <video
                      ref={videoRef}
                      src={uploadedVideo}
                      className="w-full h-48 bg-black rounded-lg mb-4"
                      controls
                    />
                    <canvas
                      ref={videoCanvasRef}
                      className="w-full h-48 bg-black rounded-lg mb-4"
                    />
                    <button
                      onClick={processVideo}
                      disabled={videoProcessing}
                      className={`w-full px-6 py-3 rounded-lg font-semibold ${videoProcessing ? "bg-gray-600 cursor-not-allowed" : "bg-primary hover:bg-secondary"} text-black`}
                    >
                      {videoProcessing ? "Processing..." : "Process Video"}
                    </button>
                  </>
                )}

                {videoResults.length > 0 && (
                  <div className="mt-4 bg-green-900 rounded-lg p-4">
                    <h4 className="text-lg font-bold text-white mb-2">Video Results</h4>
                    {videoResults.map((result, idx) => (
                      <div key={idx} className="bg-gray-800 p-3 rounded-lg">
                        <p className="text-xl text-white font-semibold">{result.translated}</p>
                        <p className="text-sm text-gray-400 mt-1">Original: {result.original}</p>
                        <p className="text-xs text-gray-500">Gestures detected: {result.gestures.length}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="w-full text-center py-16">
          <h1 className="text-5xl font-bold bg-primary-gradient text-transparent bg-clip-text mb-6">Please Login!</h1>
          <p className="text-gray-400 text-xl">Login to track your progress and save detection data.</p>
        </div>
      )}
    </div>
  );
};

export default Detect;