import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Terminal, Skull } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SPEED = 150;

const TRACKS = [
  { id: 1, title: 'SYNTH_WAVE_01 // AI_GEN', url: 'https://actions.google.com/sounds/v1/science_fiction/alien_spaceship_engine.ogg' },
  { id: 2, title: 'CYBER_PUNK_02 // ML_MODEL', url: 'https://actions.google.com/sounds/v1/science_fiction/spaceship_engine.ogg' },
  { id: 3, title: 'NEURAL_NET_03 // TENSOR', url: 'https://actions.google.com/sounds/v1/science_fiction/sci_fi_hover_craft.ogg' },
];

type Point = { x: number; y: number };

export default function App() {
  // Snake State
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Point>({ x: 0, y: -1 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);

  // Audio State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Direction ref to prevent quick reverse deaths
  const directionRef = useRef(direction);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  const generateFood = useCallback((): Point => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      if (!snake.some((segment) => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, [snake]);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setDirection({ x: 0, y: -1 });
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    setFood(generateFood());
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStarted) return;
      if (gameOver && e.key === 'Enter') {
        resetGame();
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          e.preventDefault();
          if (directionRef.current.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          e.preventDefault();
          if (directionRef.current.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          e.preventDefault();
          if (directionRef.current.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          e.preventDefault();
          if (directionRef.current.x === 0) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver]);

  // Game Loop
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y,
        };

        // Collision Check (Walls)
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Collision Check (Self)
        if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food Check
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => s + 100);
          setFood(generateFood());
        } else {
          newSnake.pop(); // Remove tail
        }

        return newSnake;
      });
    };

    const speed = Math.max(50, INITIAL_SPEED - Math.floor(score / 500) * 10);
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [gameStarted, gameOver, food, generateFood, score]);

  // Audio Controls
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const skipTrack = (forward = true) => {
    const newIndex = forward
      ? (currentTrackIndex + 1) % TRACKS.length
      : (currentTrackIndex - 1 + TRACKS.length) % TRACKS.length;
    setCurrentTrackIndex(newIndex);
    setIsPlaying(true);
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  useEffect(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrackIndex]);


  return (
    <div className="relative min-h-screen bg-[#050505] text-white font-sans overflow-hidden flex flex-col lg:grid lg:grid-cols-[300px_1fr] lg:grid-rows-[70px_1fr] p-6 gap-6 box-border font-sans">
      {/* Background Blurs */}
      <div className="absolute -top-[100px] -left-[100px] w-[500px] h-[500px] rounded-full filter blur-[80px] z-0 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(0, 255, 255, 0.15) 0%, transparent 70%)' }}></div>
      <div className="absolute -bottom-[50px] -right-[50px] w-[600px] h-[600px] rounded-full filter blur-[100px] z-0 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(255, 0, 255, 0.15) 0%, transparent 70%)' }}></div>
      
      {/* Hidden Audio */}
      <audio
        ref={audioRef}
        src={TRACKS[currentTrackIndex].url}
        onEnded={() => skipTrack(true)}
        loop={false}
      />

      <header className="glass lg:col-span-2 flex justify-between items-center px-6 py-0 relative z-10 w-full h-full">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gradient flex items-center gap-4 uppercase">
            NEON SYNC
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs uppercase tracking-widest text-white/50">Score</span>
          <p className="text-2xl font-bold text-cyan drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]">
            {score.toString().padStart(5, '0')}
          </p>
        </div>
      </header>
      
      {/* Left Column: Media Player / Sidebar */}
      <aside className="glass p-6 flex flex-col relative z-10 lg:h-full lg:col-span-1">
        <div className="text-sm font-semibold text-white/70 mb-4 uppercase">Audio System</div>
        
        <div className="flex-1 flex flex-col justify-center">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.08] border border-magenta/30 mb-6 relative overflow-hidden group">
            <div className="w-11 h-11 rounded-lg bg-[#111] flex flex-shrink-0 items-center justify-center text-lg text-cyan">
              ◈
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium m-0 truncate">
                {TRACKS[currentTrackIndex].title}
              </p>
              <p className="text-xs opacity-50 m-0 truncate">AI Weaver</p>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-cyan/10 opacity-10 group-hover:opacity-20 transition-opacity"></div>
          </div>

          <div className="flex items-center justify-center gap-6">
            <button 
              onClick={() => skipTrack(false)}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            
            <button 
              onClick={togglePlay}
              className="w-14 h-14 rounded-full flex items-center justify-center bg-white text-black border-none hover:bg-white/90 transition-colors"
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
            </button>
            
            <button 
              onClick={() => skipTrack(true)}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
          </div>
          
          <div className="mt-6 flex justify-center">
            <button onClick={toggleMute} className="text-white/50 hover:text-white transition-colors">
               {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Equalizer */}
          <div className="flex items-end justify-center gap-1 h-8 mt-8 opacity-70">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="w-1 bg-cyan rounded-full"
                style={{
                  height: '10%',
                  animation: isPlaying ? `equalizer ${0.2 + (i % 3) * 0.15}s infinite alternate` : 'none',
                  animationDelay: `${i * 0.05}s`
                }}
              ></div>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Column: Game Canvas */}
      <main className="glass flex items-center justify-center p-4 lg:p-0 relative z-10 overflow-hidden lg:h-full lg:col-span-1 border border-white/10 min-h-[400px]">
        <div className="game-viewport w-full h-full flex flex-col items-center justify-center pt-8 lg:pt-0">
          <div 
            className="relative bg-black/40 border-2 border-white/10 max-w-[500px] max-h-[500px]"
            style={{
              width: '100%',
              aspectRatio: '1',
              display: 'grid',
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
            }}
          >

            {/* Render Food */}
            <div
              className="absolute bg-magenta rounded-full shadow-[0_0_12px_rgba(255,0,255,1)]"
              style={{
                width: `calc(100% / ${GRID_SIZE})`,
                height: `calc(100% / ${GRID_SIZE})`,
                left: `${(food.x / GRID_SIZE) * 100}%`,
                top: `${(food.y / GRID_SIZE) * 100}%`,
                animation: 'pulse-food 1s infinite'
              }}
            />

            {/* Render Snake */}
            {snake.map((segment, index) => {
              const isHead = index === 0;
              return (
                <div
                  key={`${segment.x}-${segment.y}-${index}`}
                  className="absolute transition-all duration-75"
                  style={{
                    width: `calc(100% / ${GRID_SIZE})`,
                    height: `calc(100% / ${GRID_SIZE})`,
                    left: `${(segment.x / GRID_SIZE) * 100}%`,
                    top: `${(segment.y / GRID_SIZE) * 100}%`,
                    backgroundColor: isHead ? '#fff' : '#00ffff',
                    boxShadow: isHead 
                      ? '0 0 12px #fff' 
                      : '0 0 8px #00ffff',
                    borderRadius: isHead ? '4px' : '2px',
                    zIndex: isHead ? 2 : 1,
                  }}
                />
              );
            })}

            {/* Overlays */}
            {!gameStarted && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-center z-20">
                <Skull className="w-12 h-12 text-cyan mb-4 opacity-80" />
                <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider">SYSTEM READY</h3>
                <button 
                  onClick={resetGame}
                  className="px-6 py-3 bg-white text-black font-bold hover:bg-white/90 transition-colors uppercase rounded-lg shadow-[0_0_15px_rgba(255,255,255,0.4)]"
                >
                  INITIALIZE
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-center z-20">
                <h3 className="text-2xl font-bold text-gradient mb-2 uppercase">FATAL ERROR</h3>
                <p className="text-cyan mb-8 font-medium">SCORE: {score}</p>
                <button 
                  onClick={resetGame}
                  className="px-6 py-3 border-2 border-magenta text-magenta font-bold hover:bg-magenta hover:text-white transition-colors uppercase rounded-lg shadow-[0_0_15px_rgba(255,0,255,0.3)]"
                >
                  REBOOT SYSTEM
                </button>
              </div>
            )}

          </div>

          <div className="mt-8 relative lg:absolute bottom-6 left-6 text-[11px] text-white/30 uppercase tracking-widest font-medium text-center w-full lg:text-left">
            WASD TO STEER | ENTER TO RESTART
          </div>
        </div>
      </main>
    </div>
  );
}
