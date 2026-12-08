
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

/*
  TryOnTest.jsx
  - Single-file virtual lipstick try-on prototype
  - MediaPipe Face Landmarker + WebGL2 fragment shader
  - 2D Canvas fallback if WebGL2 is unavailable
  - Keep mounted only on /tryon-test while testing

  Required model:
  public/face_landmarker.task

  Install:
  npm install @mediapipe/tasks-vision@0.10.14
*/

const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";

const MODEL_URL = "/face_landmarker.task";

const SHADES = [
  { id: "ruby", name: "Ruby Red", hex: "#B51232", finish: "Satin" },
  { id: "rose", name: "Rose Nude", hex: "#B76E79", finish: "Cream" },
  { id: "berry", name: "Berry Wine", hex: "#70243D", finish: "Velvet" },
  { id: "coral", name: "Coral Crush", hex: "#F05A5A", finish: "Gloss" },
  { id: "mocha", name: "Mocha Nude", hex: "#985B50", finish: "Matte" },
  { id: "pink", name: "Soft Pink", hex: "#D986A0", finish: "Satin" },
  { id: "plum", name: "Deep Plum", hex: "#54213F", finish: "Velvet" },
  { id: "cherry", name: "Cherry Pop", hex: "#D7193F", finish: "Gloss" },
];

const OUTER_LIP = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409,
  291, 375, 321, 405, 314, 17, 84, 181, 91, 146,
];

const INNER_LIP = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415,
  308, 324, 318, 402, 317, 14, 87, 178, 88, 95,
];

const VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
out vec2 vUv;

void main() {
  vUv = (aPosition + 1.0) * 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform sampler2D uVideo;
uniform vec2 uOuter[20];
uniform vec2 uInner[20];
uniform int uOuterCount;
uniform int uInnerCount;
uniform vec3 uLipColor;
uniform float uOpacity;
uniform float uGloss;
uniform float uMirror;
uniform float uHasFace;

bool insidePolygon(vec2 p, vec2 points[20], int count) {
  bool inside = false;

  for (int i = 0; i < 20; i++) {
    if (i < count) {
      int j = i == 0 ? count - 1 : i - 1;

      vec2 a = points[i];
      vec2 b = points[j];

      bool crosses =
        ((a.y > p.y) != (b.y > p.y)) &&
        (p.x < (b.x - a.x) * (p.y - a.y) /
        (b.y - a.y + 0.000001) + a.x);

      if (crosses) inside = !inside;
    }
  }

  return inside;
}

float edgeDistance(vec2 p, vec2 points[20], int count) {
  float nearest = 1000.0;

  for (int i = 0; i < 20; i++) {
    if (i < count) {
      int j = i == 0 ? count - 1 : i - 1;

      vec2 a = points[i];
      vec2 b = points[j];
      vec2 ab = b - a;

      float t = clamp(dot(p - a, ab) / (dot(ab, ab) + 0.000001), 0.0, 1.0);
      float d = length(p - (a + t * ab));

      nearest = min(nearest, d);
    }
  }

  return nearest;
}

void main() {
  // vUv is bottom-left based; landmark coordinates are top-left based.
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);

  // Mirror the camera preview without changing the source video.
  vec2 videoUv = vec2(
    mix(screenUv.x, 1.0 - screenUv.x, uMirror),
    screenUv.y
  );

  vec4 camera = texture(uVideo, videoUv);

  if (uHasFace < 0.5 || uOuterCount < 3 || uInnerCount < 3) {
    outColor = camera;
    return;
  }

  vec2 maskPoint = screenUv;

  // Landmark positions are mirrored to match the preview.
  if (uMirror > 0.5) {
    maskPoint.x = 1.0 - maskPoint.x;
  }

  bool inOuter = insidePolygon(maskPoint, uOuter, uOuterCount);
  bool inInner = insidePolygon(maskPoint, uInner, uInnerCount);

  float outerEdge = edgeDistance(maskPoint, uOuter, uOuterCount);
  float innerEdge = edgeDistance(maskPoint, uInner, uInnerCount);

  float aa = max(fwidth(maskPoint.x) * 1.7, 0.0015);
  float outerSoft = smoothstep(0.0, aa * 2.0, outerEdge);
  float innerSoft = smoothstep(0.0, aa * 2.0, innerEdge);

  float lipMask = float(inOuter && !inInner);
  lipMask *= outerSoft;
  lipMask *= 1.0 - innerSoft;
  lipMask = clamp(lipMask, 0.0, 1.0);

  // Preserve some original pixel detail and natural lip shading.
  float luminance = dot(camera.rgb, vec3(0.299, 0.587, 0.114));
  float shading = clamp(0.68 + luminance * 0.62, 0.62, 1.12);

  vec3 pigment = uLipColor * shading;

  // A subtle gloss response based on the source image brightness.
  float highlight = smoothstep(0.48, 0.88, luminance) * uGloss;
  pigment = mix(pigment, vec3(1.0), highlight * 0.16);

  float amount = lipMask * uOpacity;
  vec3 result = mix(camera.rgb, pigment, amount);

  outColor = vec4(result, camera.a);
}`;

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255,
  ];
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message || "Shader compilation failed.");
  }

  return shader;
}

function createWebGLRenderer(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  });

  if (!gl) return null;

  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || "WebGL program failed.");
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

  const positionLocation = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uniforms = {
    video: gl.getUniformLocation(program, "uVideo"),
    outer: gl.getUniformLocation(program, "uOuter[0]"),
    inner: gl.getUniformLocation(program, "uInner[0]"),
    outerCount: gl.getUniformLocation(program, "uOuterCount"),
    innerCount: gl.getUniformLocation(program, "uInnerCount"),
    lipColor: gl.getUniformLocation(program, "uLipColor"),
    opacity: gl.getUniformLocation(program, "uOpacity"),
    gloss: gl.getUniformLocation(program, "uGloss"),
    mirror: gl.getUniformLocation(program, "uMirror"),
    hasFace: gl.getUniformLocation(program, "uHasFace"),
  };

  gl.useProgram(program);
  gl.uniform1i(uniforms.video, 0);

  return {
    gl,
    program,
    vao,
    texture,
    uniforms,
    render({ video, width, height, outer, inner, shade, opacity, mirror }) {
      if (!video.videoWidth || !video.videoHeight) return;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

      // Upload the latest camera frame as a GPU texture.
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        video
      );

      const outerData = new Float32Array(40);
      const innerData = new Float32Array(40);

      outer.forEach((point, index) => {
        outerData[index * 2] = point.x;
        outerData[index * 2 + 1] = point.y;
      });

      inner.forEach((point, index) => {
        innerData[index * 2] = point.x;
        innerData[index * 2 + 1] = point.y;
      });

      gl.uniform2fv(uniforms.outer, outerData);
      gl.uniform2fv(uniforms.inner, innerData);
      gl.uniform1i(uniforms.outerCount, outer.length);
      gl.uniform1i(uniforms.innerCount, inner.length);
      gl.uniform3fv(uniforms.lipColor, hexToRgb(shade.hex));
      gl.uniform1f(uniforms.opacity, opacity);
      gl.uniform1f(uniforms.gloss, shade.finish === "Gloss" ? 1 : 0.25);
      gl.uniform1f(uniforms.mirror, mirror ? 1 : 0);
      gl.uniform1f(uniforms.hasFace, outer.length >= 3 ? 1 : 0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}

function drawFallback2D({
  canvas,
  video,
  width,
  height,
  outer,
  inner,
  shade,
  opacity,
  mirror,
}) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !video.videoWidth) return;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  ctx.clearRect(0, 0, width, height);

  ctx.save();

  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(video, 0, 0, width, height);

  if (outer.length >= 3 && inner.length >= 3) {
    const path = new Path2D();

    outer.forEach((point, index) => {
      const x = point.x * width;
      const y = point.y * height;
      if (index === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    path.closePath();

    inner.forEach((point, index) => {
      const x = point.x * width;
      const y = point.y * height;
      if (index === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    path.closePath();

    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = opacity;
    ctx.fillStyle = shade.hex;
    ctx.fill(path, "evenodd");

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  ctx.restore();
}

function getLipPoints(landmarks, indices, previous, smoothing = 0.58) {
  return indices.map((landmarkIndex, index) => {
    const point = landmarks[landmarkIndex];
    const old = previous?.[index];

    if (!old) return { x: point.x, y: point.y };

    return {
      x: old.x * smoothing + point.x * (1 - smoothing),
      y: old.y * smoothing + point.y * (1 - smoothing),
    };
  });
}

export default function TryOnTest1() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const detectorRef = useRef(null);
  const streamRef = useRef(null);
  const animationRef = useRef(null);
  const rendererRef = useRef(null);
  const previousOuterRef = useRef(null);
  const previousInnerRef = useRef(null);
  const lastDetectionRef = useRef(0);
  const mountedRef = useRef(false);

  const [selectedShade, setSelectedShade] = useState(SHADES[0]);
  const [opacity, setOpacity] = useState(0.84);
  const [mirror, setMirror] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState("Ready to start");
  const [error, setError] = useState("");
  const [rendererMode, setRendererMode] = useState("WebGL2");
  const [faceDetected, setFaceDetected] = useState(false);

  const stopCamera = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    if (rendererRef.current) {
      rendererRef.current.destroy();
      rendererRef.current = null;
    }

    detectorRef.current?.close();
    detectorRef.current = null;

    previousOuterRef.current = null;
    previousInnerRef.current = null;
    setFaceDetected(false);
    setIsRunning(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    if (isStarting || isRunning) return;

    setError("");
    setIsStarting(true);
    setStatus("Requesting camera access...");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access is unavailable. Use HTTPS or localhost in a supported browser."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 },
        },
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error("Could not load camera video."));
      });

      await video.play();

      setStatus("Loading face tracking model...");

      const vision = await FilesetResolver.forVisionTasks(WASM_URL);

      let detector;

      try {
        detector = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.55,
          minFacePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
      } catch {
        // CPU fallback for devices where MediaPipe GPU delegate fails.
        detector = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.55,
          minFacePresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
      }

      if (!mountedRef.current) {
        detector.close();
        return;
      }

      detectorRef.current = detector;

      const canvas = canvasRef.current;

      try {
        const renderer = createWebGLRenderer(canvas);

        if (renderer) {
          rendererRef.current = renderer;
          setRendererMode("WebGL2 GPU");
        } else {
          setRendererMode("2D fallback");
        }
      } catch (webglError) {
        console.warn("WebGL2 initialization failed:", webglError);
        setRendererMode("2D fallback");
      }

      setIsRunning(true);
      setStatus("Position your face inside the frame");

      const renderFrame = () => {
        if (!mountedRef.current || !videoRef.current || !detectorRef.current) {
          return;
        }

        const currentVideo = videoRef.current;

        if (
          currentVideo.readyState >= 2 &&
          currentVideo.videoWidth &&
          currentVideo.videoHeight
        ) {
          const now = performance.now();

          // Face tracking at a practical mobile-friendly rate.
          if (now - lastDetectionRef.current >= 33) {
            lastDetectionRef.current = now;

            try {
              const result = detectorRef.current.detectForVideo(currentVideo, now);
              const landmarks = result.faceLandmarks?.[0];

              if (landmarks) {
                const outer = getLipPoints(
                  landmarks,
                  OUTER_LIP,
                  previousOuterRef.current
                );
                const inner = getLipPoints(
                  landmarks,
                  INNER_LIP,
                  previousInnerRef.current
                );

                previousOuterRef.current = outer;
                previousInnerRef.current = inner;

                setFaceDetected(true);

                const canvasWidth = Math.min(currentVideo.videoWidth, 1280);
                const scale = canvasWidth / currentVideo.videoWidth;
                const width = Math.round(currentVideo.videoWidth * scale);
                const height = Math.round(currentVideo.videoHeight * scale);

                const renderArgs = {
                  video: currentVideo,
                  width,
                  height,
                  outer,
                  inner,
                  shade: selectedShadeRef.current,
                  opacity: opacityRef.current,
                  mirror: mirrorRef.current,
                };

                if (rendererRef.current) {
                  rendererRef.current.render(renderArgs);
                } else {
                  drawFallback2D({
                    ...renderArgs,
                    canvas: canvasRef.current,
                  });
                }
              } else {
                previousOuterRef.current = null;
                previousInnerRef.current = null;
                setFaceDetected(false);

                const width = Math.min(currentVideo.videoWidth, 1280);
                const height = Math.round(
                  currentVideo.videoHeight *
                    (width / currentVideo.videoWidth)
                );

                const renderArgs = {
                  video: currentVideo,
                  width,
                  height,
                  outer: [],
                  inner: [],
                  shade: selectedShadeRef.current,
                  opacity: opacityRef.current,
                  mirror: mirrorRef.current,
                };

                if (rendererRef.current) {
                  rendererRef.current.render(renderArgs);
                } else {
                  drawFallback2D({
                    ...renderArgs,
                    canvas: canvasRef.current,
                  });
                }
              }
            } catch (frameError) {
              console.warn("Face tracking frame failed:", frameError);
            }
          }
        }

        animationRef.current = requestAnimationFrame(renderFrame);
      };

      animationRef.current = requestAnimationFrame(renderFrame);
    } catch (err) {
      console.error(err);
      stopCamera();
      setError(err?.message || "Unable to start the virtual try-on.");
      setStatus("Camera could not start");
    } finally {
      if (mountedRef.current) setIsStarting(false);
    }
  };

  // Refs keep live rendering callbacks in sync without restarting the camera.
  const selectedShadeRef = useRef(selectedShade);
  const opacityRef = useRef(opacity);
  const mirrorRef = useRef(mirror);

  useEffect(() => {
    selectedShadeRef.current = selectedShade;
  }, [selectedShade]);

  useEffect(() => {
    opacityRef.current = opacity;
  }, [opacity]);

  useEffect(() => {
    mirrorRef.current = mirror;
  }, [mirror]);

  const resetTryOn = () => {
    setSelectedShade(SHADES[0]);
    setOpacity(0.84);
  };

  return (
    <div className="tryon-page">
      <style>{`
        .tryon-page {
          min-height: 100vh;
          padding: 28px 18px 44px;
          color: #241b20;
          background:
            radial-gradient(circle at 12% 0%, #f9e9ee 0, transparent 34%),
            #fbf8f7;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
          box-sizing: border-box;
        }
        .tryon-page * { box-sizing: border-box; }
        .tryon-shell { max-width: 1120px; margin: 0 auto; }
        .tryon-header { margin-bottom: 22px; }
        .tryon-eyebrow {
          color: #a34d68;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .16em;
          text-transform: uppercase;
          margin-bottom: 9px;
        }
        .tryon-title {
          margin: 0;
          font-size: clamp(28px, 5vw, 42px);
          line-height: 1.08;
          letter-spacing: -.045em;
        }
        .tryon-subtitle {
          color: #786b71;
          font-size: 14px;
          margin: 10px 0 0;
          line-height: 1.55;
        }
        .tryon-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.55fr) minmax(280px, .8fr);
          gap: 18px;
          align-items: start;
        }
        .tryon-panel {
          background: rgba(255,255,255,.88);
          border: 1px solid #f0e5e8;
          border-radius: 22px;
          box-shadow: 0 12px 38px rgba(65, 30, 43, .06);
          overflow: hidden;
        }
        .tryon-preview-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 15px 17px;
          border-bottom: 1px solid #f3e9ec;
        }
        .tryon-preview-label { font-size: 13px; font-weight: 750; }
        .tryon-status {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #887982;
          font-size: 11px;
        }
        .tryon-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #c7b9bf;
        }
        .tryon-dot.live { background: #39a879; box-shadow: 0 0 0 3px #e6f6ee; }
        .tryon-stage {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 3;
          min-height: 260px;
          max-height: 660px;
          background: #211c20;
          overflow: hidden;
        }
        .tryon-stage canvas {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        .tryon-video { display: none; }
        .tryon-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 24px;
          text-align: center;
          color: white;
          pointer-events: none;
        }
        .tryon-overlay.hidden { display: none; }
        .tryon-camera-icon {
          width: 58px;
          height: 58px;
          border: 1px solid rgba(255,255,255,.35);
          border-radius: 50%;
          display: grid;
          place-items: center;
          font-size: 25px;
          margin-bottom: 13px;
          background: rgba(255,255,255,.08);
        }
        .tryon-overlay strong { font-size: 16px; }
        .tryon-overlay span {
          max-width: 260px;
          margin-top: 7px;
          color: rgba(255,255,255,.72);
          font-size: 12px;
          line-height: 1.5;
        }
        .tryon-preview-foot {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          padding: 12px 16px;
          color: #8b7b83;
          font-size: 11px;
        }
        .tryon-side { padding: 19px; }
        .tryon-section-title {
          margin: 0 0 13px;
          font-size: 14px;
          font-weight: 800;
        }
        .tryon-shades {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px 8px;
        }
        .tryon-shade {
          border: 0;
          background: transparent;
          padding: 3px 2px 5px;
          cursor: pointer;
          color: inherit;
          text-align: center;
          min-width: 0;
          border-radius: 12px;
        }
        .tryon-shade:focus-visible, .tryon-button:focus-visible,
        .tryon-toggle:focus-visible {
          outline: 3px solid #d98aa2;
          outline-offset: 3px;
        }
        .tryon-swatch {
          width: 39px;
          height: 39px;
          display: block;
          margin: 0 auto 7px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 0 0 1px #e8dce1;
        }
        .tryon-shade.selected .tryon-swatch {
          box-shadow: 0 0 0 2px #a34d68, 0 3px 10px rgba(80,30,50,.15);
        }
        .tryon-shade-name {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 10px;
          font-weight: 700;
        }
        .tryon-shade-finish {
          display: block;
          margin-top: 3px;
          color: #9a8b92;
          font-size: 9px;
        }
        .tryon-divider { height: 1px; background: #f1e7ea; margin: 19px 0; }
        .tryon-control-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
          font-size: 12px;
          font-weight: 700;
        }
        .tryon-control-value { color: #a34d68; font-variant-numeric: tabular-nums; }
        .tryon-range { width: 100%; accent-color: #a34d68; cursor: pointer; }
        .tryon-toggle-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 18px;
          font-size: 12px;
          font-weight: 700;
        }
        .tryon-toggle {
          border: 1px solid #eadce1;
          background: white;
          color: #6f5c65;
          padding: 8px 12px;
          border-radius: 999px;
          cursor: pointer;
          font-size: 11px;
          font-weight: 700;
        }
        .tryon-toggle.active { background: #f8eaf0; color: #9d4562; border-color: #e9cbd6; }
        .tryon-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 20px; }
        .tryon-button {
          min-height: 43px;
          border: 0;
          border-radius: 12px;
          padding: 10px 13px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 800;
        }
        .tryon-button.primary { color: white; background: #a34d68; }
        .tryon-button.primary:disabled { opacity: .55; cursor: wait; }
        .tryon-button.secondary { color: #765e69; background: #f5edf0; }
        .tryon-error {
          margin-top: 12px;
          border-radius: 10px;
          padding: 10px 12px;
          color: #9b3545;
          background: #fff0f1;
          font-size: 11px;
          line-height: 1.5;
        }
        .tryon-note {
          margin-top: 16px;
          color: #95858d;
          font-size: 10px;
          line-height: 1.55;
        }
        @media (max-width: 760px) {
          .tryon-page { padding: 20px 12px 32px; }
          .tryon-layout { grid-template-columns: 1fr; }
          .tryon-stage { min-height: 240px; aspect-ratio: 4 / 3; }
          .tryon-side { padding: 17px; }
          .tryon-shades { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        @media (max-width: 380px) {
          .tryon-shade-name { font-size: 9px; }
          .tryon-swatch { width: 35px; height: 35px; }
        }
      `}</style>

      <div className="tryon-shell">
        <header className="tryon-header">
          <div className="tryon-eyebrow">Virtual beauty studio</div>
          <h1 className="tryon-title">Find your perfect lip colour.</h1>
          <p className="tryon-subtitle">
            Try lipstick shades live with GPU-powered rendering.
          </p>
        </header>

        <main className="tryon-layout">
          <section className="tryon-panel">
            <div className="tryon-preview-head">
              <span className="tryon-preview-label">Live try-on</span>
              <span className="tryon-status">
                <span className={`tryon-dot ${isRunning ? "live" : ""}`} />
                {faceDetected ? "Face detected" : status}
              </span>
            </div>

            <div className="tryon-stage">
              <video
                ref={videoRef}
                className="tryon-video"
                autoPlay
                muted
                playsInline
              />
              <canvas ref={canvasRef} />

              <div className={`tryon-overlay ${isRunning ? "hidden" : ""}`}>
                <div className="tryon-camera-icon">◉</div>
                <strong>Ready for your shade test?</strong>
                <span>
                  Start your camera and look toward the screen. Your lipstick
                  preview will appear here.
                </span>
              </div>
            </div>

            <div className="tryon-preview-foot">
              <span>Renderer: {rendererMode}</span>
              <span>Camera processing stays in this browser</span>
            </div>
          </section>

          <aside className="tryon-panel tryon-side">
            <h2 className="tryon-section-title">Choose your shade</h2>

            <div className="tryon-shades">
              {SHADES.map((shade) => (
                <button
                  key={shade.id}
                  type="button"
                  className={`tryon-shade ${
                    selectedShade.id === shade.id ? "selected" : ""
                  }`}
                  onClick={() => setSelectedShade(shade)}
                  aria-pressed={selectedShade.id === shade.id}
                  title={`${shade.name} · ${shade.finish}`}
                >
                  <span
                    className="tryon-swatch"
                    style={{ background: shade.hex }}
                  />
                  <span className="tryon-shade-name">{shade.name}</span>
                  <span className="tryon-shade-finish">{shade.finish}</span>
                </button>
              ))}
            </div>

            <div className="tryon-divider" />

            <div className="tryon-control-row">
              <label htmlFor="lip-opacity">Colour intensity</label>
              <span className="tryon-control-value">
                {Math.round(opacity * 100)}%
              </span>
            </div>
            <input
              id="lip-opacity"
              className="tryon-range"
              type="range"
              min="0.2"
              max="1"
              step="0.01"
              value={opacity}
              onChange={(event) => setOpacity(Number(event.target.value))}
            />

            <div className="tryon-toggle-row">
              <span>Mirror preview</span>
              <button
                type="button"
                className={`tryon-toggle ${mirror ? "active" : ""}`}
                onClick={() => setMirror((value) => !value)}
                aria-pressed={mirror}
              >
                {mirror ? "On" : "Off"}
              </button>
            </div>

            <div className="tryon-actions">
              <button
                type="button"
                className="tryon-button primary"
                onClick={isRunning ? stopCamera : startCamera}
                disabled={isStarting}
              >
                {isStarting
                  ? "Starting..."
                  : isRunning
                  ? "Stop camera"
                  : "Start camera"}
              </button>

              <button
                type="button"
                className="tryon-button secondary"
                onClick={resetTryOn}
              >
                Reset shade
              </button>
            </div>

            {error && <div className="tryon-error">{error}</div>}

            <p className="tryon-note">
              Preview quality depends on lighting, camera quality, face angle,
              and tracking stability. This test uses facial landmarks rather
              than a dedicated lip-segmentation model.
            </p>
          </aside>
        </main>
      </div>
    </div>
  );
}
