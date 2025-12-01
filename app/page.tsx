'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type Scene = {
  id: string;
  type: 'text' | 'gradient' | 'particles' | 'waves';
  duration: number;
  config: any;
};

export default function Home() {
  const [scenes, setScenes] = useState<Scene[]>([
    {
      id: '1',
      type: 'gradient',
      duration: 3,
      config: { colors: ['#6366f1', '#a855f7', '#ec4899'] }
    },
    {
      id: '2',
      type: 'text',
      duration: 2,
      config: { text: 'AI Video Generator', fontSize: 72 }
    },
    {
      id: '3',
      type: 'particles',
      duration: 3,
      config: { count: 50, color: '#60a5fa' }
    },
    {
      id: '4',
      type: 'waves',
      duration: 3,
      config: { amplitude: 50, frequency: 2 }
    }
  ]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const addScene = (type: Scene['type']) => {
    const newScene: Scene = {
      id: Date.now().toString(),
      type,
      duration: 3,
      config: getDefaultConfig(type)
    };
    setScenes([...scenes, newScene]);
  };

  const getDefaultConfig = (type: Scene['type']) => {
    switch (type) {
      case 'text':
        return { text: 'Your Text Here', fontSize: 64 };
      case 'gradient':
        return { colors: ['#' + Math.floor(Math.random()*16777215).toString(16), '#' + Math.floor(Math.random()*16777215).toString(16)] };
      case 'particles':
        return { count: 50, color: '#60a5fa' };
      case 'waves':
        return { amplitude: 50, frequency: 2 };
      default:
        return {};
    }
  };

  const removeScene = (id: string) => {
    setScenes(scenes.filter(s => s.id !== id));
  };

  const generateVideo = async () => {
    if (!canvasRef.current) return;

    setIsGenerating(true);
    setProgress(0);
    setVideoUrl(null);
    chunksRef.current = [];

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 1920;
    canvas.height = 1080;

    const stream = canvas.captureStream(60);
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 8000000
    });

    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      setIsGenerating(false);
      setProgress(100);
    };

    mediaRecorder.start();

    let currentTime = 0;
    const totalDuration = scenes.reduce((acc, scene) => acc + scene.duration, 0);
    const fps = 60;
    let frame = 0;

    const animate = () => {
      if (currentTime >= totalDuration) {
        mediaRecorder.stop();
        return;
      }

      let sceneTime = 0;
      let currentScene: Scene | null = null;

      for (const scene of scenes) {
        if (currentTime < sceneTime + scene.duration) {
          currentScene = scene;
          break;
        }
        sceneTime += scene.duration;
      }

      if (currentScene) {
        renderScene(ctx, canvas, currentScene, currentTime - sceneTime);
      }

      setProgress((currentTime / totalDuration) * 100);
      currentTime += 1 / fps;
      frame++;

      requestAnimationFrame(animate);
    };

    animate();
  };

  const renderScene = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, scene: Scene, time: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    switch (scene.type) {
      case 'gradient':
        renderGradient(ctx, canvas, scene.config, time);
        break;
      case 'text':
        renderText(ctx, canvas, scene.config, time);
        break;
      case 'particles':
        renderParticles(ctx, canvas, scene.config, time);
        break;
      case 'waves':
        renderWaves(ctx, canvas, scene.config, time);
        break;
    }
  };

  const renderGradient = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, config: any, time: number) => {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    const colors = config.colors || ['#6366f1', '#a855f7'];

    colors.forEach((color: string, i: number) => {
      gradient.addColorStop(i / (colors.length - 1), color);
    });

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const renderText = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, config: any, time: number) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const scale = Math.min(1, time * 2);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#fff';
    ctx.font = `bold ${config.fontSize || 64}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.text || 'Text', 0, 0);

    ctx.restore();
  };

  const renderParticles = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, config: any, time: number) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const count = config.count || 50;
    ctx.fillStyle = config.color || '#60a5fa';

    for (let i = 0; i < count; i++) {
      const x = (Math.sin(time * 2 + i) * 0.5 + 0.5) * canvas.width;
      const y = (Math.cos(time * 3 + i * 0.5) * 0.5 + 0.5) * canvas.height;
      const size = Math.sin(time * 4 + i) * 5 + 10;

      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const renderWaves = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, config: any, time: number) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const amplitude = config.amplitude || 50;
    const frequency = config.frequency || 2;

    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 4;

    for (let wave = 0; wave < 5; wave++) {
      ctx.beginPath();
      for (let x = 0; x < canvas.width; x += 5) {
        const y = canvas.height / 2 + Math.sin((x / canvas.width) * Math.PI * 2 * frequency + time * 2 + wave) * amplitude;
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
  };

  const downloadVideo = () => {
    if (videoUrl) {
      const a = document.createElement('a');
      a.href = videoUrl;
      a.download = 'generated-video.webm';
      a.click();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-6xl font-bold text-white mb-8 text-center bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600"
        >
          AI Video Generator
        </motion.h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Control Panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700"
          >
            <h2 className="text-2xl font-bold text-white mb-4">Scenes</h2>

            <div className="space-y-4 mb-6">
              {scenes.map((scene, index) => (
                <motion.div
                  key={scene.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gray-700/50 rounded-lg p-4 flex justify-between items-center"
                >
                  <div>
                    <span className="text-white font-semibold">Scene {index + 1}: </span>
                    <span className="text-blue-400 capitalize">{scene.type}</span>
                    <span className="text-gray-400 ml-2">({scene.duration}s)</span>
                  </div>
                  <button
                    onClick={() => removeScene(scene.id)}
                    className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg transition-colors"
                  >
                    Remove
                  </button>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                onClick={() => addScene('gradient')}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-4 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
              >
                + Gradient
              </button>
              <button
                onClick={() => addScene('text')}
                className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white px-4 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
              >
                + Text
              </button>
              <button
                onClick={() => addScene('particles')}
                className="bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white px-4 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
              >
                + Particles
              </button>
              <button
                onClick={() => addScene('waves')}
                className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white px-4 py-3 rounded-lg font-semibold transition-all transform hover:scale-105"
              >
                + Waves
              </button>
            </div>

            <button
              onClick={generateVideo}
              disabled={isGenerating || scenes.length === 0}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-700 text-white px-6 py-4 rounded-lg font-bold text-lg transition-all transform hover:scale-105 disabled:scale-100"
            >
              {isGenerating ? 'Generating...' : 'Generate Video'}
            </button>

            {isGenerating && (
              <div className="mt-4">
                <div className="bg-gray-700 rounded-full h-4 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-gradient-to-r from-purple-500 to-blue-500"
                  />
                </div>
                <p className="text-center text-white mt-2">{Math.round(progress)}%</p>
              </div>
            )}

            {videoUrl && (
              <motion.button
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={downloadVideo}
                className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white px-6 py-4 rounded-lg font-bold text-lg transition-all transform hover:scale-105"
              >
                Download Video
              </motion.button>
            )}
          </motion.div>

          {/* Preview */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700"
          >
            <h2 className="text-2xl font-bold text-white mb-4">Preview</h2>

            <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain hidden"
              />

              {videoUrl ? (
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  loop
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <svg className="w-24 h-24 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <p className="text-lg">Add scenes and generate video</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 text-gray-400 text-sm">
              <p className="mb-2"><strong>Tips:</strong></p>
              <ul className="list-disc list-inside space-y-1">
                <li>Add multiple scenes to create dynamic videos</li>
                <li>Each scene type has unique animations</li>
                <li>Videos render at 60 FPS for smooth playback</li>
                <li>Download in high-quality WebM format</li>
              </ul>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8 text-center text-gray-400"
        >
          <p className="text-sm">Built with Next.js, React, and Canvas API • High-Performance Video Generation</p>
        </motion.div>
      </div>
    </div>
  );
}
