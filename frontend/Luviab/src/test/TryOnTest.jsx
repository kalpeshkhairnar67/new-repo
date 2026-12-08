
import React, { useEffect, useRef, useState } from "react";
import {
  FaceLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

const SHADES = [
  {
    sku: "LIP-01",
    name: "Rouge Icon",
    hex: "#A91F3D",
    finish: "Satin",
    opacity: 0.68,
    price: "₹1,299",
  },
  {
    sku: "LIP-02",
    name: "Cafe Nude",
    hex: "#A96D5D",
    finish: "Matte",
    opacity: 0.65,
    price: "₹1,299",
  },
  {
    sku: "LIP-03",
    name: "Rose Atelier",
    hex: "#C56A79",
    finish: "Satin",
    opacity: 0.65,
    price: "₹1,299",
  },
  {
    sku: "LIP-04",
    name: "Berry Muse",
    hex: "#70243E",
    finish: "Matte",
    opacity: 0.72,
    price: "₹1,299",
  },
  {
    sku: "LIP-05",
    name: "Coral Crush",
    hex: "#E16E60",
    finish: "Gloss",
    opacity: 0.58,
    price: "₹1,299",
  },
  {
    sku: "LIP-06",
    name: "Plum Velvet",
    hex: "#813A55",
    finish: "Velvet",
    opacity: 0.68,
    price: "₹1,299",
  },
];

// MediaPipe outer lip contour
const OUTER_LIP = [
  61, 185, 40, 39, 37, 0,
  267, 269, 270, 409, 291,
  375, 321, 405, 314, 17,
  84, 181, 91, 146,
];

// Inner lip contour: preserves mouth opening and teeth
const INNER_LIP = [
  78, 191, 80, 81, 82, 13,
  312, 311, 310, 415, 308,
  324, 318, 402, 317, 14,
  87, 178, 88, 95,
];

const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";

function createLipPath(ctx, landmarks, indices, width, height) {
  const points = indices.map((index) => landmarks[index]);

  if (points.some((point) => !point)) return false;

  const midpoint = (a, b) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  const first = midpoint(
    points[points.length - 1],
    points[0]
  );

  ctx.moveTo(first.x * width, first.y * height);

  for (let i = 0; i < points.length; i++) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    const mid = midpoint(current, next);

    ctx.quadraticCurveTo(
      current.x * width,
      current.y * height,
      mid.x * width,
      mid.y * height
    );
  }

  ctx.closePath();
  return true;
}

function renderLipstick(ctx, landmarks, width, height, shade, intensity) {
  if (!landmarks || landmarks.length < 468) return;

  const strength = Math.min(
    1,
    Math.max(0, shade.opacity * intensity)
  );

  if (strength <= 0) return;

  ctx.save();

  // Create a smooth lip mask with an inner mouth cutout.
  ctx.beginPath();

  const outerValid = createLipPath(
    ctx, landmarks, OUTER_LIP, width, height
  );

  const innerValid = createLipPath(
    ctx, landmarks, INNER_LIP, width, height
  );

  if (!outerValid || !innerValid) {
    ctx.restore();
    return;
  }

  // Base pigment
  ctx.fillStyle = shade.hex;
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = strength * 0.65;
  ctx.filter = "blur(0.5px)";
  ctx.fill("evenodd");

  // Preserve natural colour variation and lip texture.
  ctx.beginPath();

  createLipPath(ctx, landmarks, OUTER_LIP, width, height);
  createLipPath(ctx, landmarks, INNER_LIP, width, height);

  ctx.globalCompositeOperation = "color";
  ctx.globalAlpha = strength * 0.28;
  ctx.filter = "none";
  ctx.fillStyle = shade.hex;
  ctx.fill("evenodd");

  // Finish-specific shine
  if (
    shade.finish === "Gloss" ||
    shade.finish === "Satin"
  ) {
    const left = landmarks[61];
    const right = landmarks[291];
    const upper = landmarks[13];
    const lower = landmarks[14];

    if (left && right && upper && lower) {
      const centerX =
        ((left.x + right.x) / 2) * width;

      const centerY =
        ((upper.y + lower.y) / 2) * height;

      const radiusX = Math.max(
        5,
        Math.abs(right.x - left.x) * width * 0.25
      );

      const radiusY = Math.max(
        2,
        Math.abs(lower.y - upper.y) * height * 0.8
      );

      // Clip highlights to lip boundaries.
      ctx.save();

      ctx.beginPath();
      createLipPath(ctx, landmarks, OUTER_LIP, width, height);
      createLipPath(ctx, landmarks, INNER_LIP, width, height);
      ctx.clip("evenodd");

      const gradient = ctx.createRadialGradient(
        centerX,
        centerY - radiusY * 0.3,
        1,
        centerX,
        centerY,
        radiusX
      );

      gradient.addColorStop(
        0,
        shade.finish === "Gloss"
          ? "rgba(255,255,255,0.25)"
          : "rgba(255,255,255,0.12)"
      );

      gradient.addColorStop(
        1,
        "rgba(255,255,255,0)"
      );

      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 1;
      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.ellipse(
        centerX,
        centerY,
        radiusX,
        radiusY,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    }
  }

  ctx.restore();
}

export default function TryOnTest() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const landmarkerRef = useRef(null);
  const streamRef = useRef(null);
  const animationRef = useRef(null);

  const selectedShadeRef = useRef(SHADES[0]);
  const intensityRef = useRef(1);

  const smoothLandmarksRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);

  const [isOpen, setIsOpen] = useState(false);
  const [shade, setShade] = useState(SHADES[0]);
  const [intensity, setIntensity] = useState(1);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [fps, setFps] = useState(0);

  const handleShadeChange = (item) => {
    selectedShadeRef.current = item;
    setShade(item);
  };

  const handleIntensityChange = (value) => {
    intensityRef.current = value;
    setIntensity(value);
  };

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    let frameCount = 0;
    let fpsStart = performance.now();

    const cleanup = () => {
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });

        streamRef.current = null;
      }

      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }

      smoothLandmarksRef.current = null;
      lastVideoTimeRef.current = -1;
    };

    const renderLoop = (now) => {
      if (cancelled) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        canvas &&
        landmarker &&
        video.readyState >= 2
      ) {
        const width = video.videoWidth;
        const height = video.videoHeight;

        if (width && height) {
          if (
            canvas.width !== width ||
            canvas.height !== height
          ) {
            canvas.width = width;
            canvas.height = height;
          }

          const ctx = canvas.getContext("2d");

          if (ctx) {
            ctx.save();

            // Mirror camera and face coordinates together.
            ctx.translate(width, 0);
            ctx.scale(-1, 1);

            // Draw original camera frame.
            ctx.drawImage(video, 0, 0, width, height);

            // Detect only when a new video frame arrives.
            if (video.currentTime !== lastVideoTimeRef.current) {
              lastVideoTimeRef.current = video.currentTime;

              try {
                const result = landmarker.detectForVideo(
                  video,
                  now
                );

                const face = result.faceLandmarks?.[0];

                if (face) {
                  const previous = smoothLandmarksRef.current;
                  const alpha = 0.65;

                  // Smooth face movement to reduce jitter.
                  smoothLandmarksRef.current = previous
                    ? face.map((point, index) => ({
                        x:
                          previous[index].x +
                          alpha * (point.x - previous[index].x),
                        y:
                          previous[index].y +
                          alpha * (point.y - previous[index].y),
                        z:
                          previous[index].z +
                          alpha * (point.z - previous[index].z),
                      }))
                    : face.map((point) => ({ ...point }));
                } else {
                  smoothLandmarksRef.current = null;
                }
              } catch (detectionError) {
                console.warn(
                  "Face detection error:",
                  detectionError
                );
              }
            }

            // Render latest smoothed landmarks.
            if (smoothLandmarksRef.current) {
              renderLipstick(
                ctx,
                smoothLandmarksRef.current,
                width,
                height,
                selectedShadeRef.current,
                intensityRef.current
              );
            }

            ctx.restore();
          }
        }
      }

      frameCount++;

      if (now - fpsStart >= 1000) {
        setFps(
          Math.round(
            (frameCount * 1000) / (now - fpsStart)
          )
        );

        frameCount = 0;
        fpsStart = now;
      }

      animationRef.current = requestAnimationFrame(renderLoop);
    };

    async function startTryOn() {
      try {
        setError("");

        if (
          !window.isSecureContext ||
          !navigator.mediaDevices?.getUserMedia
        ) {
          throw new Error(
            "Camera requires HTTPS or localhost."
          );
        }

        setStatus("Loading face tracking...");

        const vision = await FilesetResolver.forVisionTasks(
          WASM_URL
        );

        if (cancelled) return;

        setStatus("Loading face model...");

        const options = {
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.55,
          minFacePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        };

        let landmarker;

        // Prefer GPU; use CPU if GPU initialization fails.
        try {
          landmarker = await FaceLandmarker.createFromOptions(
            vision,
            {
              ...options,
              baseOptions: {
                modelAssetPath: "/face_landmarker.task",
                delegate: "GPU",
              },
            }
          );
        } catch (gpuError) {
          console.warn(
            "GPU unavailable. Falling back to CPU.",
            gpuError
          );

          landmarker = await FaceLandmarker.createFromOptions(
            vision,
            {
              ...options,
              baseOptions: {
                modelAssetPath: "/face_landmarker.task",
                delegate: "CPU",
              },
            }
          );
        }

        if (cancelled) {
          landmarker.close();
          return;
        }

        landmarkerRef.current = landmarker;

        setStatus("Requesting camera permission...");

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "user" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const video = videoRef.current;

        if (!video) {
          throw new Error("Camera video element unavailable.");
        }

        video.srcObject = stream;

        await video.play();

        if (cancelled) return;

        setStatus("Camera active");

        animationRef.current =
          requestAnimationFrame(renderLoop);

      } catch (err) {
        console.error("Try-on initialization error:", err);

        if (!cancelled) {
          setError(
            err.name === "NotAllowedError"
              ? "Camera permission denied. Please allow camera access."
              : err.message || "Unable to start virtual try-on."
          );

          setStatus("");
        }

        cleanup();
      }
    }

    startTryOn();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [isOpen]);

  return (
    <div style={styles.page}>
      <style>{`
        .tryon-shade:hover {
          transform: translateY(-3px);
          border-color: #a91f3d !important;
        }

        .tryon-start:hover {
          background: #862038 !important;
        }

        .tryon-shade {
          transition: all .2s ease;
        }

        @media(max-width:600px) {
          .tryon-layout {
            grid-template-columns: 1fr !important;
          }
          .tryon-shades {
            grid-template-columns: repeat(3, 1fr) !important;
          }
        }
      `}</style>

      <header style={styles.header}>
        <div style={styles.logo}>
          MAISON <span style={{ color: "#A91F3D" }}>ROUGE</span>
        </div>
        <span style={styles.headerLabel}>
          VIRTUAL BEAUTY STUDIO
        </span>
      </header>

      <main style={styles.container}>
        <div style={styles.heading}>
          <span style={styles.eyebrow}>
            THE ART OF YOUR SHADE
          </span>

          <h1 style={styles.title}>
            Find your <em>signature</em> lip.
          </h1>

          <p style={styles.subtitle}>
            Discover your perfect lipstick shade with our
            live virtual try-on experience.
          </p>
        </div>

        <div className="tryon-layout" style={styles.layout}>
          {/* CAMERA PREVIEW */}

          <section style={styles.previewCard}>
            <div style={styles.previewHeader}>
              <span>
                {isOpen ? "LIVE TRY-ON" : "YOUR BEAUTY MIRROR"}
              </span>

              {isOpen && (
                <span style={{ color: "#23875B" }}>
                  ● {fps} FPS
                </span>
              )}
            </div>

            <div style={styles.cameraStage}>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                style={styles.hiddenVideo}
              />

              <canvas
                ref={canvasRef}
                style={styles.canvas}
              />

              {!isOpen && (
                <div style={styles.placeholder}>
                  <div style={styles.cameraIcon}>◉</div>

                  <h3>Your shade, your moment.</h3>

                  <p>
                    Start your camera to see lipstick shades on you.
                  </p>
                </div>
              )}
            </div>

            {status && (
              <p style={styles.status}>{status}</p>
            )}

            {error && (
              <p role="alert" style={styles.error}>
                {error}
              </p>
            )}

            {!isOpen ? (
              <button
                className="tryon-start"
                style={styles.startButton}
                onClick={() => {
                  setError("");
                  setIsOpen(true);
                }}
              >
                Start Virtual Try-On
              </button>
            ) : (
              <button
                style={styles.stopButton}
                onClick={() => setIsOpen(false)}
              >
                Stop Camera
              </button>
            )}

            <p style={styles.privacy}>
              Camera frames are processed locally in this demo.
            </p>
          </section>

          {/* LIPSTICK CONTROLS */}

          <section style={styles.controls}>
            <span style={styles.eyebrow}>
              THE COLOUR EDIT
            </span>

            <h2 style={styles.sectionTitle}>
              Choose your <em>mood.</em>
            </h2>

            <div className="tryon-shades" style={styles.shades}>
              {SHADES.map((item) => (
                <button
                  key={item.sku}
                  className="tryon-shade"
                  onClick={() => handleShadeChange(item)}
                  aria-pressed={shade.sku === item.sku}
                  style={{
                    ...styles.shadeButton,
                    border:
                      shade.sku === item.sku
                        ? "2px solid #A91F3D"
                        : "1px solid #e8ddd7",
                  }}
                >
                  <span
                    style={{
                      ...styles.swatch,
                      background: item.hex,
                    }}
                  />

                  <strong style={styles.shadeName}>
                    {item.name}
                  </strong>

                  <small style={styles.shadeFinish}>
                    {item.finish}
                  </small>
                </button>
              ))}
            </div>

            <div style={styles.selectedProduct}>
              <span style={styles.eyebrow}>
                SELECTED LIPSTICK
              </span>

              <div style={styles.selectedRow}>
                <div
                  style={{
                    ...styles.selectedSwatch,
                    background: shade.hex,
                  }}
                />

                <div style={{ flex: 1 }}>
                  <strong>{shade.name}</strong>
                  <p style={styles.selectedMeta}>
                    {shade.finish} Finish · {shade.sku}
                  </p>
                </div>

                <strong>{shade.price}</strong>
              </div>
            </div>

            <div style={styles.intensityBox}>
              <div style={styles.intensityHeading}>
                <label htmlFor="lip-intensity">
                  Colour intensity
                </label>

                <strong>
                  {Math.round(intensity * 100)}%
                </strong>
              </div>

              <input
                id="lip-intensity"
                type="range"
                min="0.35"
                max="1.35"
                step="0.05"
                value={intensity}
                onChange={(e) =>
                  handleIntensityChange(Number(e.target.value))
                }
                style={styles.slider}
              />

              <div style={styles.sliderLabels}>
                <span>Sheer</span>
                <span>Natural</span>
                <span>Full pigment</span>
              </div>
            </div>

            <p style={styles.disclaimer}>
              Virtual colour is an approximation. Actual shades
              may vary with lighting, camera and natural lip colour.
            </p>
          </section>
        </div>
      </main>

      <footer style={styles.footer}>
        MAISON ROUGE · VIRTUAL LIP STUDIO
      </footer>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#F7F3EF",
    color: "#302724",
    fontFamily: "Arial, sans-serif",
    paddingBottom: 30,
  },

  header: {
    height: 72,
    borderBottom: "1px solid #E9DED7",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0 5%",
  },

  logo: {
    fontWeight: 800,
    letterSpacing: 3,
    fontSize: 17,
  },

  headerLabel: {
    fontSize: 10,
    letterSpacing: 2,
    color: "#907D74",
  },

  container: {
    maxWidth: 1150,
    margin: "auto",
    padding: "35px 20px",
  },

  heading: {
    textAlign: "center",
    marginBottom: 35,
  },

  eyebrow: {
    color: "#A91F3D",
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: 700,
  },

  title: {
    fontFamily: "Georgia, serif",
    fontSize: "clamp(34px, 5vw, 53px)",
    fontWeight: 400,
    margin: "12px 0",
  },

  subtitle: {
    color: "#87766F",
    fontSize: 13,
    lineHeight: 1.7,
  },

  layout: {
    display: "grid",
    gridTemplateColumns: "1.1fr 0.9fr",
    gap: 28,
    alignItems: "start",
  },

  previewCard: {
    background: "#fff",
    padding: 14,
    border: "1px solid #EDE3DD",
    borderRadius: 8,
  },

  previewHeader: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 10,
    letterSpacing: 1.5,
    padding: "8px 2px 15px",
    color: "#77665F",
  },

  cameraStage: {
    position: "relative",
    width: "100%",
    aspectRatio: "4 / 3",
    background: "#E8DAD1",
    overflow: "hidden",
    borderRadius: 5,
  },

  hiddenVideo: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
    pointerEvents: "none",
  },

  canvas: {
    width: "100%",
    height: "100%",
    display: "block",
    objectFit: "contain",
  },

  placeholder: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    padding: 20,
    color: "#705B51",
    background: "linear-gradient(145deg,#F4E9E2,#E5D3C9)",
  },

  cameraIcon: {
    fontSize: 35,
    marginBottom: 10,
    color: "#A91F3D",
  },

  status: {
    fontSize: 12,
    color: "#287B59",
    textAlign: "center",
  },

  error: {
    fontSize: 12,
    color: "#B42335",
    background: "#FFF0EF",
    padding: 10,
    borderRadius: 5,
  },

  startButton: {
    width: "100%",
    padding: 15,
    marginTop: 15,
    border: 0,
    borderRadius: 5,
    background: "#A91F3D",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },

  stopButton: {
    width: "100%",
    padding: 14,
    marginTop: 15,
    border: "1px solid #ddd",
    borderRadius: 5,
    background: "#F2ECE8",
    cursor: "pointer",
  },

  privacy: {
    fontSize: 10,
    textAlign: "center",
    color: "#998A82",
    marginTop: 12,
  },

  controls: {
    background: "#fff",
    padding: 22,
    border: "1px solid #EDE3DD",
    borderRadius: 8,
  },

  sectionTitle: {
    fontFamily: "Georgia, serif",
    fontSize: 29,
    fontWeight: 400,
    margin: "10px 0 20px",
  },

  shades: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 9,
  },

  shadeButton: {
    background: "#fff",
    padding: "12px 5px",
    borderRadius: 5,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    flexDirection: "column",
    gap: 7,
    minWidth: 0,
  },

  swatch: {
    width: 34,
    height: 34,
    borderRadius: "50%",
  },

  shadeName: {
    fontSize: 10,
    textAlign: "center",
  },

  shadeFinish: {
    color: "#98867E",
    fontSize: 9,
  },

  selectedProduct: {
    borderTop: "1px solid #EEE5DF",
    borderBottom: "1px solid #EEE5DF",
    marginTop: 20,
    padding: "16px 0",
  },

  selectedRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
    fontSize: 12,
  },

  selectedSwatch: {
    width: 38,
    height: 38,
    borderRadius: "50%",
  },

  selectedMeta: {
    color: "#99877E",
    fontSize: 10,
    margin: "5px 0 0",
  },

  intensityBox: {
    marginTop: 22,
  },

  intensityHeading: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 12,
    marginBottom: 12,
  },

  slider: {
    width: "100%",
    accentColor: "#A91F3D",
    cursor: "pointer",
  },

  sliderLabels: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 9,
    color: "#99877F",
  },

  disclaimer: {
    fontSize: 10,
    color: "#9A8980",
    lineHeight: 1.6,
    marginTop: 22,
  },

  footer: {
    textAlign: "center",
    borderTop: "1px solid #E9DED7",
    padding: 22,
    color: "#9A8980",
    fontSize: 9,
    letterSpacing: 2,
  },
};
