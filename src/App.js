import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
// Import RainbowKit hooks
import { useAccount, useBalance, useDisconnect, useSendTransaction, useWaitForTransactionReceipt, useSwitchChain } from 'wagmi';
import { polygon } from 'wagmi/chains';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { parseEther, formatUnits } from 'viem';
import QRCode from 'qrcode';
import { WalletProvider } from './WalletProvider';

const isMobileDevice = () => {
  return (
    window.innerWidth <= 768 || 
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  );
};

// SystemCheck Component with Fast Initial Boot
const SystemCheck = ({ onComplete }) => {
  const [displayedInitialInfo, setDisplayedInitialInfo] = useState([]);
  const [currentLine, setCurrentLine] = useState(0);
  const [currentChar, setCurrentChar] = useState(0);
  const [showContinue, setShowContinue] = useState(false);
  const [blinkContinue, setBlinkContinue] = useState(true);
  const [waitingForInput, setWaitingForInput] = useState(false);
  const [showInitialInfo, setShowInitialInfo] = useState(true);
  const [startMainSequence, setStartMainSequence] = useState(false);
  
  // For spinning indicator
  const spinChars = useMemo(() => ['|', '/', '-', '\\'], []);
  const [spinIndex, setSpinIndex] = useState(0);
  
  // Track which lines are completely typed
  const [lineCompletionStates, setLineCompletionStates] = useState([]);
  // Track which lines are in "processing" mode (showing spinner)
  const [lineProcessingStates, setLineProcessingStates] = useState([]);
  // Track which lines are finished and showing final status
  const [lineFinishedStates, setLineFinishedStates] = useState([]);
  
  // Added to enable skipping the initial system check
  const skipToEnd = useCallback(() => {
    if (showInitialInfo) {
      setShowInitialInfo(false);
      setStartMainSequence(true);
      setDisplayedLines([]);
    } else if (startMainSequence) {
      onComplete(); // Skip directly to the next screen
    }
  }, [showInitialInfo, startMainSequence, onComplete]);
  
  const initialSystemInfo = useMemo(() => [
    "PIXL-OS v2.6.9 - Environmental Monitoring System",
    "Copyright (C) 2021-2026, PIXLNAUTS Foundation",
    "--------------------------------------------",
    "CPU Type    : PIXL-CORE 1024 @ 3800 MHz",
    "Memory      : 8192 MB OK",
    "Storage     : 1024 TB OK",
    "\u00A0", // Non-breaking space for empty line
    "Boot Sequence Initialized - Application v0.0.1",
    "Copyright (C) 2026 PIXLNAUTS",
    "   Detecting Core Components",
    "   Initializing Plant Monitoring Modules",
    "   Activating Environmental Sensors OK",
    "\u00A0", // Non-breaking space for empty line
    "PIXL Device Detection...",
    "\u00A0", // Non-breaking space for empty line
    "Zone    ID      Status      Class",
    "--------------------------------------------",
    "1       PL01    Active      PX512",
    "1       PL02    Active      PX512",
    "2       TR01    Active      PX350",
    "2       TR02    Active      PX350",
    "3       FL01    Standby     PX128",
    "0       SYS     Master      PX999"
  ], []);
  
  // Modified system check messages with just processing indicators
  const systemLines = useMemo(() => [
    { text: "INITIALIZING PIXLNAUTS SYSTEM v0.0.2", processing: false, status: "" },
    { text: "CHECKING MEMORY ALLOCATION", processing: true, status: "[OK]" },
    { text: "LOADING CORE MODULES", processing: true, status: "[OK]" },
    { text: "ESTABLISHING CONNECTIONS", processing: true, status: "[OK]" },
    { text: "CALIBRATING DISPLAY PARAMETERS", processing: true, status: "[OK]" },
    { text: "OPTIMIZING PERFORMANCE METRICS", processing: true, status: "[OK]" },
    { text: "VERIFYING PIXEL INTEGRITY", processing: true, status: "[OK]" },
    { text: "SCANNING FOR UPDATES", processing: true, status: "[COMPLETE]" }
  ], []);
  
  // Was the second terminal block, shown after PRESS ANY KEY. Now skipped --
  // the click goes straight to the loading bar. Kept for reference.
  // const secondSetLines = useMemo(() => [
  //   { text: "ALMOST", processing: true, status: "[THERE]" },
  //   { text: "INITIALIZING DATABASE CONNECTIONS", processing: true, status: "[OK]" },
  //   { text: "ALL SYSTEMS NOMINAL. LAUNCHING INTERFACE", processing: false, status: "" }
  // ], []);
    
  const [lines] = useState(systemLines);
  const [displayedLines, setDisplayedLines] = useState([]);
  
  // Initialize state arrays for tracking line status
  useEffect(() => {
    if (startMainSequence && lines.length > 0) {
      setLineCompletionStates(Array(lines.length).fill(false));
      setLineProcessingStates(Array(lines.length).fill(false));
      setLineFinishedStates(Array(lines.length).fill(false));
    }
  }, [startMainSequence, lines.length]);
  
  // Animate the spinning indicator
  useEffect(() => {
    if (!startMainSequence) return;
    
    const spinTimer = setInterval(() => {
      setSpinIndex((prev) => (prev + 1) % spinChars.length);
    }, 150);
    
    return () => clearInterval(spinTimer);
  }, [startMainSequence, spinChars]);
  
  useEffect(() => {
    if (!showInitialInfo) return;
    
    // Reset previous state and clear any previous content
    setDisplayedInitialInfo([]);
    
    // Start with a clean slate
    let mounted = true;
    
    // Show the header (first 3 lines) immediately
    setDisplayedInitialInfo([
      initialSystemInfo[0],
      initialSystemInfo[1],
      initialSystemInfo[2]
    ]);
    
    // Start after a delay to ensure header is displayed
    setTimeout(() => {
      if (!mounted) return;
      
      // Current line index (start after header)
      let lineIndex = 3;
      
      // Function to display the next line
      const displayNextLine = () => {
        if (!mounted) return;
        
        if (lineIndex < initialSystemInfo.length) {
          // Add the current line to display
          setDisplayedInitialInfo(prevLines => [...prevLines, initialSystemInfo[lineIndex]]);
          
          // Move to next line
          lineIndex++;
          
          // Schedule next line display
          setTimeout(displayNextLine, 100);
        } else {
          // All lines displayed, proceed to next phase
          setTimeout(() => {
            if (!mounted) return;
            setShowInitialInfo(false);
            setStartMainSequence(true);
            setDisplayedLines([]);
          }, 1000);
        }
      };
      
      // Start displaying lines
      displayNextLine();
    }, 500);
    
    // Cleanup function
    return () => {
      mounted = false;
    };
  }, [showInitialInfo, initialSystemInfo]);
  
  // Handle keyboard/mouse input to continue or skip
  useEffect(() => {
    const handleInput = (e) => {
      // If waiting for specific input to continue
      if (waitingForInput) {
        // Straight to the loading bar. The second terminal block used to run
        // here; skipping it puts one screen fewer between the click and the site.
        setWaitingForInput(false);
        setShowContinue(false);
        onComplete();
      } else {
        // Allow skipping with any key or click
        if (e.key === 'Escape' || e.key === ' ' || e.type === 'click') {
          skipToEnd();
        }
      }
    };
    
    window.addEventListener('keydown', handleInput);
    window.addEventListener('click', handleInput);
    
    return () => {
      window.removeEventListener('keydown', handleInput);
      window.removeEventListener('click', handleInput);
    };
  }, [waitingForInput, skipToEnd, onComplete]);
  
  // MODIFIED: Fast boot sequence for first screen (systemLines)
  useEffect(() => {
    if (!startMainSequence || !lines.length || lines !== systemLines) return;
    
    let mounted = true;
    
    // Function to type out a single line with its own timer
    const typeOutLine = (lineIndex, delay) => {
      if (!mounted) return;
      
      let lineText = lines[lineIndex].text;
      let currentTypedChars = 0;
      
      // Start displaying this line after the specified delay
      setTimeout(() => {
        if (!mounted) return;
        
        // Create an initial empty line
        setDisplayedLines(prev => {
          const newLines = [...prev];
          while (newLines.length <= lineIndex) newLines.push('');
          return newLines;
        });
        
        // Typing timer for this specific line
        const typingInterval = setInterval(() => {
          if (!mounted) {
            clearInterval(typingInterval);
            return;
          }
          
          if (currentTypedChars < lineText.length) {
            currentTypedChars++;
            
            // Update just this line in the display
            setDisplayedLines(prev => {
              const newLines = [...prev];
              newLines[lineIndex] = lineText.substring(0, currentTypedChars);
              return newLines;
            });
          } else {
            clearInterval(typingInterval);
            
            // Mark this line as fully typed
            setLineCompletionStates(prev => {
              const newStates = [...prev];
              newStates[lineIndex] = true;
              return newStates;
            });
            
            // If this line should show processing animation
            if (lines[lineIndex].processing) {
              // Start processing animation
              setLineProcessingStates(prev => {
                const newStates = [...prev];
                newStates[lineIndex] = true;
                return newStates;
              });
              
              // Show processing for a short time
              const processingTime = 300 + Math.random() * 1500; // 300-1000ms
              setTimeout(() => {
                if (!mounted) return;
                
                // End processing
                setLineProcessingStates(prev => {
                  const newStates = [...prev];
                  newStates[lineIndex] = false;
                  return newStates;
                });
                
                // Show final status
                setLineFinishedStates(prev => {
                  const newStates = [...prev];
                  newStates[lineIndex] = true;
                  return newStates;
                });
                
                // If this is the last line, prepare for next phase
                if (lineIndex === lines.length - 1) {
                  setTimeout(() => {
                    if (!mounted) return;
                    setWaitingForInput(true);
                    setShowContinue(true);
                  }, 500);
                }
              }, processingTime);
            } else {
              // For lines without processing, just mark as finished
              setLineFinishedStates(prev => {
                const newStates = [...prev];
                newStates[lineIndex] = true;
                return newStates;
              });
              
              // If this is the last line, prepare for next phase
              if (lineIndex === lines.length - 1) {
                setTimeout(() => {
                  if (!mounted) return;
                  setWaitingForInput(true);
                  setShowContinue(true);
                }, 500);
              }
            }
          }
        }, Math.random() * 20 + 10); // Slightly random typing speed
      }, delay);
    };
    
    // Start typing each line with staggered delays
    // Each line starts after a fixed delay from the beginning
    lines.forEach((line, index) => {
      // First line appears immediately, subsequent lines appear with staggered delays
      const baseDelay = index * 400; // Delay between starting each new line
      typeOutLine(index, baseDelay);
    });
    
    return () => {
      mounted = false;
    };
  }, [startMainSequence, lines, systemLines]);
  
  // Original typewriter effect for second screen (not the systemLines)
  useEffect(() => {
    if (!startMainSequence || !lines.length || lines === systemLines) return;
    
    if (currentLine < lines.length) {
      // First, check if this line is already being processed or completed
      if (lineCompletionStates[currentLine]) return;
      
      // Type out the current line character by character
      const typeTimer = setTimeout(() => {
        if (currentChar < lines[currentLine].text.length) {
          setCurrentChar(prevChar => prevChar + 1);
          
          setDisplayedLines(prev => {
            const newLines = [...prev];
            while (newLines.length <= currentLine) newLines.push('');
            newLines[currentLine] = lines[currentLine].text.substring(0, currentChar + 1);
            return newLines;
          });
        } else {
          // Mark this line as completely typed
          setLineCompletionStates(prev => {
            const newStates = [...prev];
            newStates[currentLine] = true;
            return newStates;
          });
          
          // If this line should show processing animation
          if (lines[currentLine].processing) {
            // Start processing animation for this line
            setLineProcessingStates(prev => {
              const newStates = [...prev];
              newStates[currentLine] = true;
              return newStates;
            });
            
            // After a random delay, finish this line and move to the next
            const processingTime = Math.random() * 1000 + 350;
            setTimeout(() => {
              // Mark processing as done
              setLineProcessingStates(prev => {
                const newStates = [...prev];
                newStates[currentLine] = false;
                return newStates;
              });
              
              // Mark as finished with final status
              setLineFinishedStates(prev => {
                const newStates = [...prev];
                newStates[currentLine] = true;
                return newStates;
              });
              
              // Move to next line or finish sequence
              setTimeout(() => {
                // Reset for next line
                setCurrentChar(0);
                
                // Check for completion
                if (currentLine === lines.length - 1) {
                  if (lines === systemLines) {
                    setTimeout(() => {
                      setWaitingForInput(true);
                      setShowContinue(true);
                    }, 1000);
                  } else {
                    setTimeout(() => {
                      onComplete();
                    }, 1000);
                  }
                } else {
                  // Move to next line
                  setCurrentLine(prev => prev + 1);
                }
              }, 300);
            }, processingTime);
          } else {
            // For lines without processing, just mark as finished and move on
            setLineFinishedStates(prev => {
              const newStates = [...prev];
              newStates[currentLine] = true;
              return newStates;
            });
            
            // Move to next line after a short delay
            setTimeout(() => {
              setCurrentChar(0);
              
              // Check for completion
              if (currentLine === lines.length - 1) {
                if (lines === systemLines) {
                  setTimeout(() => {
                    setWaitingForInput(true);
                    setShowContinue(true);
                  }, 1000);
                } else {
                  setTimeout(() => {
                    onComplete();
                  }, 1000);
                }
              } else {
                // Move to next line
                setCurrentLine(prev => prev + 1);
              }
            }, 500);
          }
        }
      }, Math.random() * 10 + 5); // Random typing speed
      
      return () => clearTimeout(typeTimer);
    }
  }, [currentLine, currentChar, lines, onComplete, startMainSequence, systemLines, lineCompletionStates]);
  
  // Blinking "Press any key to continue" effect
  useEffect(() => {
    if (!showContinue) return;
    
    const blinkTimer = setInterval(() => {
      setBlinkContinue(prev => !prev);
    }, 500);
    
    return () => clearInterval(blinkTimer);
  }, [showContinue]);
  
  return (
    <div className="system-check">
      <div className="terminal">
        {showInitialInfo ? (
          // For initial info, use the dedicated state variable
          displayedInitialInfo.map((line, index) => (
            <div key={`initial-${index}`} className="terminal-line">
              <span className="pre-formatted">{line}</span>
            </div>
          ))
        ) : (
          // For main sequence lines with animated status
          displayedLines.map((line, index) => (
            <div key={`main-${index}`} className="terminal-line">
              <span className="terminal-prompt">&gt;</span> {line}
              
              {/* Show spinning indicator for lines in processing state */}
              {lineProcessingStates[index] && (
                <span className="spinning-status">{spinChars[spinIndex]}</span>
              )}
              
              {/* Show final status for completed lines */}
              {lineFinishedStates[index] && lines[index]?.status && (
                <span className="status-text">{lines[index].status}</span>
              )}
            </div>
          ))
        )}
        {showContinue && blinkContinue && (
          <div className="continue-prompt">PRESS ANY KEY TO CONTINUE...</div>
        )}
        {showContinue && !blinkContinue && (
          <div className="continue-prompt-empty">&nbsp;</div>
        )}
        <div className="skip-prompt"></div>
      </div>
    </div>
  );
};

// Component for the text scrambling animation
const ScrambleText = ({ text, speed = 50, finalDelay = 1000, intensity = 1.0, color, compact = false }) => {
  const [displayText, setDisplayText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [progress, setProgress] = useState(0);
  
  // Different character sets for more variety
  const primaryChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const symbolChars = '!@#$%^&*()_+-=[]{}|;:,.<>?/';
  const pixelChars = '■□▢▣▤▥▦▧▨▩▪▫▬▲△▴▵▸▹►▻▼▽▾▿◂◃◄◅◆◇◈◉◊○●◌●◙◚◛◦◬◭◮◰◱◲◳◴◵◶◷';
  
  // Clean up text by trimming and preventing null
  const cleanText = text?.trim() || '';
  
  // Memoize the character selection function
  const getRandomChar = useCallback(() => {
    // Compact mode scrambles with letters/numbers only. The wide block and
    // symbol glyphs make the line wider than the final text, which can force
    // an extra wrap mid-animation and shove the content below up and down.
    if (compact) {
      return primaryChars.charAt(Math.floor(Math.random() * primaryChars.length));
    }
    const r = Math.random();
    if (r < 0.6) return primaryChars.charAt(Math.floor(Math.random() * primaryChars.length));
    if (r < 0.8) return symbolChars.charAt(Math.floor(Math.random() * symbolChars.length));
    return pixelChars.charAt(Math.floor(Math.random() * pixelChars.length));
  }, [compact]);

  useEffect(() => {
    if (!cleanText) return;
    
    let textArray = Array(cleanText.length).fill('');
    let completedIndices = new Set();
    // Removed unused 'iteration' variable
    let startTime = Date.now();
    let duration = cleanText.length * speed * 2; // Total animation duration
    
    // Initial fill with random characters
    for (let i = 0; i < cleanText.length; i++) {
      if (cleanText[i] === ' ') {
        textArray[i] = ' ';
        completedIndices.add(i);
      } else {
        textArray[i] = getRandomChar();
      }
    }
    setDisplayText(textArray.join(''));
    
    const interval = setInterval(() => {
      // Calculate progress for transition effects
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min(1, elapsed / duration);
      setProgress(newProgress);
      
      // If all characters are complete, clear interval
      if (completedIndices.size === cleanText.length) {
        clearInterval(interval);
        setTimeout(() => setIsComplete(true), finalDelay);
        return;
      }
      
      // Pick a random index to update if not already complete
      let availableIndices = Array.from(Array(cleanText.length).keys())
        .filter(index => !completedIndices.has(index) && cleanText[index] !== ' ');
        
      if (availableIndices.length === 0) return;
      
      // Determine how many characters to update this iteration (increases over time)
      const charsToUpdate = Math.max(1, Math.floor(availableIndices.length * (newProgress * 0.3)));
      
      // Update multiple characters per iteration
      for (let i = 0; i < charsToUpdate; i++) {
        if (availableIndices.length === 0) break;
        
        const randomIdx = Math.floor(Math.random() * availableIndices.length);
        const randomIndex = availableIndices[randomIdx];
        availableIndices.splice(randomIdx, 1);
        
        // After certain progress threshold, start finalizing characters
        if (newProgress > 0.4 && Math.random() < 0.3 * newProgress * intensity) {
          textArray[randomIndex] = cleanText[randomIndex];
          completedIndices.add(randomIndex);
        } else {
          // Otherwise show random character with increasing probability of matching final char
          const matchProb = newProgress * 0.5;
          if (Math.random() < matchProb) {
            textArray[randomIndex] = cleanText[randomIndex];
          } else {
            textArray[randomIndex] = getRandomChar();
          }
        }
      }
      
      setDisplayText(textArray.join(''));
    }, speed);

    return () => clearInterval(interval);
  }, [cleanText, speed, finalDelay, getRandomChar, intensity]);

  // If text is empty, don't render anything
  if (!cleanText) return null;

  return (
    <span 
      className={`scramble-text ${isComplete ? 'completed' : ''}`} 
      style={{
        filter: isComplete ? 'none' : `blur(${(1 - progress) * 0.5}px)`,
        opacity: 0.5 + progress * 0.5,
        color: color // Use custom color if provided
      }}
    >
      {displayText || cleanText}
    </span>
  );
};

// ANSI art arriving down a noisy line: a band of garbage sweeps left to right,
// Every cell it touches starts aging: it CANNOT settle before `minAge` frames,
// MUST settle by `maxAge`, and in between its chance ramps from 0 to certain --
// so the trailing edge dissolves raggedly instead of snapping to a straight
// line. The garbage only re-rolls every `scrambleEvery` frames, so it churns
// slowly rather than strobing.
const GARBAGE = '#@%&$*=+-:.^~!?/\\|';
const rnd = () => GARBAGE[Math.floor(Math.random() * GARBAGE.length)];

const AsciiReveal = ({
  art,
  tick = 20,          // ms per frame
  minAge = 8,         // cooldown: frames as noise before a cell MAY settle
  maxAge = 150,        // frames after which it MUST settle
  scrambleEvery = 4,  // re-roll a noise character every N frames
}) => {
  const lines = useMemo(() => art.split('\n'), [art]);
  const width = useMemo(() => Math.max(...lines.map((l) => l.length)), [lines]);
  const rows = lines.length;

  const [s, setS] = useState(() => ({
    col: 0,
    frame: 0,
    age:  Array.from({ length: rows }, () => new Array(width).fill(-1)), // -1 = not reached
    done: Array.from({ length: rows }, () => new Array(width).fill(false)),
    ch:   Array.from({ length: rows }, () => new Array(width).fill(' ')),
  }));

  useEffect(() => {
    const t = setInterval(() => {
      setS((p) => {
        if (p.col > width && p.done.every((r) => r.every(Boolean))) return p; // finished

        const age  = p.age.map((r) => r.slice());
        const done = p.done.map((r) => r.slice());
        const ch   = p.ch.map((r) => r.slice());

        // the wave front reaches this column
        if (p.col < width) {
          for (let y = 0; y < rows; y++) { age[y][p.col] = 0; ch[y][p.col] = rnd(); }
        }

        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < Math.min(p.col, width); x++) {
            if (done[y][x] || age[y][x] < 0) continue;
            const a = ++age[y][x];
            const chance = (a - minAge) / (maxAge - minAge);   // 0 -> 1 with age
            if (a >= maxAge || (a >= minAge && Math.random() < chance)) done[y][x] = true;
            else if (p.frame % scrambleEvery === 0) ch[y][x] = rnd();
          }
        }
        return { col: p.col + 1, frame: p.frame + 1, age, done, ch };
      });
    }, tick);
    return () => clearInterval(t);
  }, [rows, width, tick, minAge, maxAge, scrambleEvery]);

  return (
    <pre className="ascii-banner">
      {lines.map((line, y) => {
        const runs = [];
        for (let x = 0; x < width; x++) {
          const a = s.age[y][x];
          const cls = a < 0 ? 'gone' : s.done[y][x] ? 'settled' : a < minAge ? 'hot' : 'cool';
          const c   = a < 0 ? ' '   : s.done[y][x] ? (line[x] ?? ' ') : s.ch[y][x];
          if (runs.length && runs[runs.length - 1].cls === cls) runs[runs.length - 1].t += c;
          else runs.push({ cls, t: c });
        }
        return (
          <React.Fragment key={y}>
            {runs.map((r, k) => <span key={k} className={`ascii-${r.cls}`}>{r.t}</span>)}
            {y < rows - 1 ? '\n' : ''}
          </React.Fragment>
        );
      })}
    </pre>
  );
};

// Loading animation component
const LoadingAnimation = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  
  // Add option to skip loading animation
  const skipLoading = useCallback(() => {
    onComplete();
  }, [onComplete]);
  
  useEffect(() => {
    // Handle key presses and clicks to skip
    const handleSkip = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.type === 'click') {
        skipLoading();
      }
    };
    
    window.addEventListener('keydown', handleSkip);
    window.addEventListener('click', handleSkip);
    
    return () => {
      window.removeEventListener('keydown', handleSkip);
      window.removeEventListener('click', handleSkip);
    };
  }, [skipLoading]);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            onComplete();
          }, 500);
          return 100;
        }
        return prev + Math.floor(Math.random() * 5) + 1;
      });
    }, 100);
    
    return () => clearInterval(interval);
  }, [onComplete]);
  
  return (
    <div className="loading-screen">
      <div className="loading-logo">
        <AsciiReveal band={25} art={` _____ _____ __ __  __    _____ _____ _____ _____ _____ 
|  _  |     |  |  ||  |  |   | |  _  |  |  |_   _|   __|
|   __|-   -|-   -||  |__| | | |     |  |  | | | |__   |
|__|  |_____|__|__||_____|_|___|__|__|_____| |_| |_____|`} />
      </div>
      <div className="progress-container">
        <div className="progress-bar" style={{ width: `${progress}%` }}></div>
      </div>
      <div className="loading-text">
        <ScrambleText 
          text={progress >= 69 ? "LOADING: " : `LOADING: ${progress}%`} 
          speed={10} 
        />
        {progress >= 69 && <span>{progress}%</span>}
      </div>
      <div className="skip-prompt"></div>
    </div>
  );
};

// Updated Logo component with toggle functionality
const Logo = ({ focusKey }) => {
  const [showText, setShowText] = useState(false); // Initially show the image
  const [scrambleKey, setScrambleKey] = useState(0); // To trigger scramble effect on each toggle
  
  const toggleLogoDisplay = () => {
    if (!showText) {
      // When switching to text, increment scramble key to restart animation
      setScrambleKey(prev => prev + 1);
    }
    setShowText(!showText);
  };
  
  return (
    <div className="logo-container">
      <div className="logo-toggle-area" onClick={toggleLogoDisplay}>
        {/* Text logo with scramble effect - initially hidden */}
        <div className={`logo ${showText ? 'visible' : 'hidden'}`}>
          <ScrambleText 
            text="PIXLNAUTS" 
            speed={30} 
            intensity={1.5}
            key={`scramble-${scrambleKey}-${focusKey}`} // Key changes force remount and restart animation
          />
        </div>
        
        {/* Image logo - initially visible */}
        <div className={`logo-image ${showText ? 'hidden' : 'visible'}`}>
          <img src="/images/pixlnauts-logo.png" alt="PIXLNAUTS Logo" className="png-logo" />
        </div>
      </div>
    </div>
  );
};

// Donation history overlay (drawn over everything, paginated 10/page)
const DonationHistoryOverlay = ({ rows, walletAddress, onClose }) => {
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);

  return createPortal(
    <div className="history-overlay" onClick={onClose}>
      <div className="history-modal" onClick={(e) => e.stopPropagation()}>
        <div className="history-header">
          <span className="history-title">
            <span className="prompt">&gt;&gt;&gt;</span> YOUR DONATION HISTORY
          </span>
          <button className="history-close-btn" onClick={onClose}>[CLOSE]</button>
        </div>
        <div className="history-wallet">
          WALLET: {walletAddress.substring(0, 6)}...{walletAddress.substring(38)}
        </div>

        {rows.length === 0 ? (
          <div className="history-empty">NO DONATIONS FOUND FOR THIS WALLET.</div>
        ) : (
          <>
            <div className="history-list">
              {pageRows.map((row) => (
                <div key={row.hash} className={`history-row ${row.optimistic ? 'pending' : ''}`}>
                  <div className="history-row-top">
                    <span className="history-date">{new Date(row.date).toLocaleDateString()}</span>
                    <span className="history-amount">{row.amountPOL.toFixed(5)} POL</span>
                  </div>
                  <div className="history-row-bottom">
                    <span className="history-usd">
                      ${row.usdAtTime.toFixed(2)}{row.optimistic ? ' (EST)' : ''}
                    </span>
                    <a
                      className="tx-link"
                      href={row.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {row.hash.substring(0, 10)}...{row.hash.substring(56)}
                    </a>
                  </div>
                  {row.optimistic && (
                    <div className="history-pending-tag">PENDING CONFIRMATION</div>
                  )}
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="history-pagination">
                <button
                  className="page-btn"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={safePage === 0}
                >
                  [PREV]
                </button>
                <span className="page-indicator">PAGE {safePage + 1} / {totalPages}</span>
                <button
                  className="page-btn"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={safePage >= totalPages - 1}
                >
                  [NEXT]
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
};

// Wallet connection component with RainbowKit
const WalletDonation = () => {
  const { address, isConnected, chainId } = useAccount();
  const { disconnectAsync } = useDisconnect();
  const { switchChainAsync } = useSwitchChain();
  const { data: balance } = useBalance({
    address: address,
  });

  const balanceFormatted = balance ? formatUnits(balance.value, balance.decimals) : '0';
  
  const [donationAmount, setDonationAmount] = useState('0.00000');
  const [txHash, setTxHash] = useState('');
  
  const targetAddress = '0xC3d6fA212211Ae1feE31054363130c69984698Ae';
  
  const { sendTransactionAsync, isPending: isTransacting } = useSendTransaction();
  const [txData, setTxData] = useState(null);
  const { isLoading: isWaitingForTx } = useWaitForTransactionReceipt({
    hash: txData,
    query: {
      enabled: !!txData,
    },
  });
  const { data: donationsData } = useDonations();
  const polPriceNow = donationsData?.polPriceNow || 0;
  const [pendingDonations, setPendingDonations] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const lastSentAmountRef = useRef(null);

  // Handle transaction success/error with useEffect
  useEffect(() => {
    if (txData && !isWaitingForTx) {
      setTxHash(txData);
      setDonationAmount('0.00000');
      alert(`Transaction successful! Hash: ${txData}\n\nYou can view it on Polygonscan: https://polygonscan.com/tx/${txData}`);
    }
  }, [txData, isWaitingForTx]);

  // Optimistic row: show the just-sent donation the instant we have a hash
  useEffect(() => {
    if (!txData) return;
    const amt = lastSentAmountRef.current || 0;
    if (amt <= 0) return;
    setPendingDonations((prev) => {
      if (prev.some((p) => p.hash.toLowerCase() === txData.toLowerCase())) return prev;
      return [
        {
          hash: txData,
          from: (address || '').toLowerCase(),
          date: new Date().toISOString(),
          amountPOL: amt,
          usdAtTime: amt * polPriceNow,
          link: `https://polygonscan.com/tx/${txData}`,
          optimistic: true,
        },
        ...prev,
      ];
    });
  }, [txData, address, polPriceNow]);
  
  // Disconnect: tear down the wagmi connection and let the UI react (standard).
  const handleDisconnect = async () => {
    // Set skip-boot flag before disconnecting. We never reload ourselves, but
    // Coinbase reloads on its own — this makes that reload skip the boot screen.
    try {
      localStorage.setItem('skipBootUntil', String(Date.now() + 10000));
    } catch (e) {}
    try {
      await disconnectAsync();
    } catch (e) {
      console.error('Disconnect failed:', e);
    }
  };
  
  // Set preset amount
  const setAmount = (amount) => {
    setDonationAmount(amount.toString());
  };
  
  // Set max amount (minus gas)
  const setMaxAmount = () => {
    const maxAmount = Math.max(0, parseFloat(balanceFormatted) - 0.01);
    setDonationAmount(maxAmount.toFixed(5));
  };
  
  // Handle donation transaction
  const handleDonate = async () => {
    if (!isConnected || parseFloat(donationAmount) <= 0) return;

    lastSentAmountRef.current = parseFloat(donationAmount);
    
    try {
      // If the wallet is on the wrong network, switch it to Polygon first.
      // Already on Polygon? This whole block is skipped — no prompt, no blocking.
      // If the switch is declined/fails, the catch below stops the send, so we
      // never fire on the wrong chain AND never block a user already on Polygon.
      if (chainId !== polygon.id) {
        await switchChainAsync({ chainId: polygon.id });
      }

      const hash = await sendTransactionAsync({
        to: targetAddress,
        value: parseEther(donationAmount),
        data: '0x',
      });
      setTxData(hash);
    } catch (error) {
      console.error('Transaction failed:', error);

      if (error.message?.includes('rejected') || error.name === 'UserRejectedRequestError') {
        alert('Transaction was rejected by user.');
      } else if (error.message?.includes('insufficient funds')) {
        alert('Transaction failed. You may have insufficient funds for gas fees.');
      } else if (error.message?.toLowerCase().includes('chain') || error.message?.toLowerCase().includes('network')) {
        alert('Please switch your wallet to the Polygon network and try again.');
      } else {
        alert(`Transaction failed: ${error.message || 'Unknown error'}`);
      }
    }
  };
  
  // Render connect button if not connected
  if (!isConnected) {
    return (
      <div className="wallet-connect">
        <div className="rainbow-connect-wrapper">
          <ConnectButton.Custom>
            {({
              account,
              chain,
              openAccountModal,
              openChainModal,
              openConnectModal,
              mounted,
            }) => {
              const ready = mounted;
              const connected = ready && account && chain;

              return (
                <div
                  {...(!ready && {
                    'aria-hidden': true,
                    'style': {
                      opacity: 0,
                      pointerEvents: 'none',
                      userSelect: 'none',
                    },
                  })}
                >
                  {(() => {
                    if (!connected) {
                      return (
                        <button 
                          type="button"
                          onClick={openConnectModal} 
                          className="fx fx-link wallet-connect-btn"
                        >
                          <span className="fx-depth" aria-hidden="true" />
                          <span className="fx-face">
                            <span className="link-spin" aria-hidden="true" />
                            <span className="link-panel">
                              <span className="link-chain" aria-hidden="true">
                                <span className="link-a" />
                                <span className="link-b" />
                                <span className="link-spark" />
                              </span>
                              <span className="fx-label">CONNECT WALLET</span>
                            </span>
                          </span>
                        </button>
                      );
                    }
                    return null;
                  })()}
                </div>
              );
            }}
          </ConnectButton.Custom>
        </div>
        <div className="wallet-info-text">
          <p>Connect your wallet to donate POL directly to PIXLNAUTS on Polygon network.</p>
        </div>
      </div>
    );
  }
  
  // Merge ledger rows for this wallet with optimistic pending, deduped by hash
  const me = (address || '').toLowerCase();
  const ledgerRows = (donationsData?.donations || []).filter((d) => d.from === me);
  const ledgerHashes = new Set(ledgerRows.map((r) => r.hash.toLowerCase()));
  const mergedHistory = [
    ...pendingDonations.filter((p) => !ledgerHashes.has(p.hash.toLowerCase())),
    ...ledgerRows,
  ];

  // Render donation interface if connected
  return (
    <div className="wallet-donation">
      <div className="wallet-header">
        <div className="wallet-info">
          <span className="wallet-label">WALLET:</span>
          <span className="wallet-address">{address?.substring(0, 6)}...{address?.substring(38)}</span>
        </div>
        <button onClick={handleDisconnect} className="disconnect-btn">[DISCONNECT]</button>
      </div>
      
      <div className="donation-panel">
        <div className="donation-header">
          <span className="prompt">&gt;&gt;&gt;</span>
          <span className="donation-title">DONATE POL TO PIXLNAUTS</span>
        </div>
        
        <div className="target-address">
          <span className="target-label">TARGET:</span>
          <span className="target-value">{targetAddress}</span>
        </div>
        
        <div className="amount-section">
          <div className="amount-label">AMOUNT (POL):</div>
          <div className="amount-input-row">
            <input
              type="number"
              value={donationAmount}
              onChange={(e) => setDonationAmount(e.target.value)}
              className="amount-input"
              step="0.00001"
              min="0"
              max={balance?.formatted || '0'}
              placeholder="0.00000"
            />
            <button onClick={setMaxAmount} className="max-btn">[MAX]</button>
          </div>
        </div>
        
        <div className="preset-amounts">
          <button onClick={() => setAmount(0.42069)} className="preset-btn">[0.42069]</button>
          <button onClick={() => setAmount(6.9)} className="preset-btn">[6.9]</button>
          <button onClick={() => setAmount(69)} className="preset-btn">[69]</button>
        </div>
        
        <button 
          onClick={handleDonate} 
          className="donate-btn"
          disabled={isTransacting || isWaitingForTx || parseFloat(donationAmount) <= 0 || parseFloat(donationAmount) > parseFloat(balanceFormatted)}
        >
          {(isTransacting || isWaitingForTx) ? '[PROCESSING...]' : `[DONATE ${parseFloat(donationAmount || 0).toFixed(5)} POL]`}
        </button>
        
        <div className="available-balance">
          AVAILABLE: {parseFloat(balanceFormatted).toFixed(4)} POL
        </div>

        <button onClick={() => setShowHistory(true)} className="history-open-btn">
          [VIEW DONATION HISTORY]
        </button>

        {showHistory && (
          <DonationHistoryOverlay
            rows={mergedHistory}
            walletAddress={address || ''}
            onClose={() => setShowHistory(false)}
          />
        )}
        
        {txHash && (
          <div className="transaction-hash">
            <span className="tx-label">LAST TX:</span>
            <a 
              href={`https://polygonscan.com/tx/${txHash}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="tx-link"
            >
              {txHash.substring(0, 10)}...{txHash.substring(56)}
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

const Tab = ({ title, children, isOpen, toggleTab, focusKey }) => {
  const tabRef = useRef(null);
  const clipRef = useRef(null);
  const contentRef = useRef(null);

  // Animate open/close with a measured height, then RELEASE the open panel to
  // height:auto + overflow:visible. Once it's auto/visible there is no clipping
  // mechanism left, so when content grows (QR drawing, wallet connecting) the
  // panel just grows with it — no re-measuring, which is what failed on mobile.
  useEffect(() => {
    const clip = clipRef.current;
    const content = contentRef.current;
    if (!clip || !content) return;

    if (isOpen) {
      clip.style.overflow = 'hidden';
      clip.style.height = `${content.scrollHeight}px`;

      let fallback;
      const release = (e) => {
        if (e && (e.target !== clip || e.propertyName !== 'height')) return;
        // Stay at explicit px height (not auto) so ResizeObserver can animate changes
        clip.style.overflow = 'visible';
        clip.removeEventListener('transitionend', release);
        clearTimeout(fallback);
      };
      clip.addEventListener('transitionend', release);
      fallback = setTimeout(release, 500);

      return () => {
        clip.removeEventListener('transitionend', release);
        clearTimeout(fallback);
      };
    }

    // closing
    const wasOpen = clip.style.height && clip.style.height !== '0px';
    clip.style.overflow = 'hidden';
    if (wasOpen) {
      clip.style.height = `${content.scrollHeight}px`;
      void clip.offsetHeight;
      clip.style.height = '0px';
    } else {
      clip.style.height = '0px';
    }
  }, [isOpen]);

  // Animate content height changes while the tab is already open
  useEffect(() => {
    const clip = clipRef.current;
    const content = contentRef.current;
    if (!clip || !content || !isOpen) return;

    const observer = new ResizeObserver(() => {
      // Only animate if we're in the "settled open" state (overflow is visible)
      if (clip.style.overflow === 'visible') {
        clip.style.overflow = 'hidden';
        clip.style.height = `${content.scrollHeight}px`;
        // Release back to visible after the transition
        const onDone = (e) => {
          if (e && (e.target !== clip || e.propertyName !== 'height')) return;
          clip.style.overflow = 'visible';
          clip.removeEventListener('transitionend', onDone);
        };
        clip.addEventListener('transitionend', onDone);
      }
    });

    observer.observe(content);
    return () => observer.disconnect();
  }, [isOpen]);

  // Scroll the opened header into view.
  useEffect(() => {
    if (!isOpen || !tabRef.current) return;
    const t = setTimeout(() => {
      if (!tabRef.current) return;
      const rect = tabRef.current.getBoundingClientRect();
      const topOffset = 140;
      if (rect.top < topOffset || rect.top > window.innerHeight * 0.3) {
        window.scrollTo({ top: window.scrollY + rect.top - topOffset, behavior: 'smooth' });
      }
    }, 300);
    return () => clearTimeout(t);
  }, [isOpen]);

  return (
    <div className={`tab ${isOpen ? 'open' : 'closed'}`} ref={tabRef}>
      <div className="tab-header" onClick={toggleTab}>
        <div className={`play-icon ${isOpen ? 'playing' : ''}`}>▶</div>
        <ScrambleText text={title} speed={30} intensity={0.8} compact key={`tab-${title}-${focusKey}`} />
      </div>
      <div className="tab-content-wrapper">
        <div className="tab-content-clip" ref={clipRef}>
          <div className="tab-content" ref={contentRef}>{children}</div>
        </div>
      </div>
    </div>
  );
};

// Introduction tab content
// The YouTube player is heavy and was loading while the first tab opened,
// which made the opening stutter on phones. Now we show the video's thumbnail
// with our own play button, and only load the real player when it's pressed.
const INTRO_VIDEO_ID = 'WF31W8mmDFw';

const IntroductionTab = ({ focusKey }) => {
  const [playVideo, setPlayVideo] = useState(false);

  return (
    <div className="introduction">
      <div className="video-container">
        {playVideo ? (
          <iframe 
            width="100%" 
            height="315" 
            src={`https://www.youtube.com/embed/${INTRO_VIDEO_ID}?autoplay=1`} 
            title="PIXLNAUTS Introduction Video"
            frameBorder="0" 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
            allowFullScreen
          ></iframe>
        ) : (
          <button
            type="button"
            className="video-facade"
            onClick={() => setPlayVideo(true)}
            aria-label="Play the PIXLNAUTS introduction video"
          >
            <img
              className="video-facade-img"
              src={`https://i.ytimg.com/vi/${INTRO_VIDEO_ID}/hqdefault.jpg`}
              alt=""
              decoding="async"
            />
            <span className="video-facade-play" aria-hidden="true" />
          </button>
        )}
      </div>
      <p>
        <ScrambleText 
          text="Welcome to PIXLNAUTS, an innovative environmental project that uses blockchain technology to drive positive change." 
          speed={10} 
          key={`intro-1-${focusKey}`}
        />
      </p>
      <p>
        <ScrambleText 
          text="Check out our whitepaper for more details on our vision and roadmap." 
          speed={10} 
          key={`intro-2-${focusKey}`}
        />
      </p>
      <div className="whitepaper-link">
        <a href="https://pixelnauts.gitbook.io/pixel-cryptonauts-whitepaper" target="_blank" rel="noopener noreferrer" className="fx fx-paper">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="paper-feed" aria-hidden="true" />
            <span className="fx-label">READ WHITEPAPER</span>
          </span>
        </a>
      </div>
    </div>
  );
};

// Socials tab content
const SocialsTab = ({ focusKey }) => {
  return (
    <div className="socials">
      <p>
        <ScrambleText 
          text="Join our community! Follow PIXLNAUTS on social media to stay up to date with our environmental initiatives." 
          speed={10} 
          key={`socials-1-${focusKey}`}
        />
      </p>
      <div className="social-links">
        <a href="https://discord.gg/W73cvPDcgK" target="_blank" rel="noopener noreferrer" className="fx fx-chat">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="fx-label">DISCORD</span>
            <span className="chat-dots" aria-hidden="true"><span /><span /><span /></span>
            <span className="chat-tail" aria-hidden="true" />
          </span>
          <span className="chat-ping" aria-hidden="true">1</span>
        </a>
        <a href="https://twitter.com/PixlCryptonauts" target="_blank" rel="noopener noreferrer" className="fx fx-feed">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="feed-roll" aria-hidden="true" />
            <span className="fx-label">TWITTER</span>
          </span>
        </a>
        <a href="https://t.me/projectcosmos" target="_blank" rel="noopener noreferrer" className="fx fx-morse">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="morse-lamp" aria-hidden="true" />
            <span className="morse-tape" aria-hidden="true"><span className="morse-strip" /></span>
            <span className="fx-label">TELEGRAM</span>
          </span>
        </a>
      </div>
    </div>
  );
};

// Games tab content
const GamesTab = ({ focusKey }) => {
  return (
    <div className="games">
      <p>
        <ScrambleText 
          text="Try our concept beta games! Experience these exciting PIXLNAUTS titles:" 
          speed={10} 
          compact
          key={`games-1-${focusKey}`}
        />
      </p>
      <div className="games-links">
        <a href="https://icet33.itch.io/project-cosmos" target="_blank" rel="noopener noreferrer" className="fx fx-shmup">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="shmup-stars" aria-hidden="true" />
            <span className="shmup-stars shmup-stars-b" aria-hidden="true" />
            <span className="shmup-shot" aria-hidden="true" />
            <span className="shmup-ship" aria-hidden="true" />
            <span className="shmup-boom" aria-hidden="true" />
            <span className="fx-label">PROJECT: COSMOS</span>
          </span>
        </a>
        <a href="https://icet33.itch.io/pixelnaut" target="_blank" rel="noopener noreferrer" className="fx fx-aim">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="aim-target aim-t1" aria-hidden="true" />
            <span className="aim-target aim-t2" aria-hidden="true" />
            <span className="aim-target aim-t3" aria-hidden="true" />
            <span className="aim-cross" aria-hidden="true"><span className="aim-reticle" /></span>
            <span className="aim-lock" aria-hidden="true" />
            <span className="fx-label">PIXELNAUT AIM TRAINER</span>
          </span>
        </a>
      </div>
    </div>
  );
};

// B-b0 Customizer tab content
const BeeboCustomizerTab = ({ onLaunch, focusKey }) => {
  // Check if user is on mobile
  const isMobile = isMobileDevice();
  
  return (
    <div className="beebo-customizer">
      {isMobile ? (
        // Mobile version - launch is allowed, with a wallet-browser warning
        <>
          <p>
            <ScrambleText 
              text="The B-b0 Customizer was designed for desktop, but it runs on mobile too." 
              speed={10} 
              compact
              key={`beebo-1-${focusKey}`}
            />
          </p>
          <p className="mobile-notice">
            <ScrambleText 
              text="On a phone, open this site from inside your wallet app's browser." 
              speed={10}
              color="#ff5" 
              compact
              key={`beebo-2-${focusKey}`}
            />
          </p>
          <div className="beebo-links">
            <button type="button" onClick={onLaunch} className="fx fx-gear">
              <span className="fx-depth" aria-hidden="true" />
              <span className="fx-face">
                <span className="gear-belt gear-belt-top" aria-hidden="true" />
                <span className="gear-belt gear-belt-bottom" aria-hidden="true" />
                <span className="gear gear-l" aria-hidden="true" />
                <span className="gear gear-r" aria-hidden="true" />
                <span className="fx-label">LAUNCH B-b0 CUSTOMIZER</span>
              </span>
            </button>
          </div>
        </>
      ) : (
        // Desktop version - show launch button
        <>
          <p>
            <ScrambleText 
              text="Customize your own B-b0 robot companion in our interactive 3D model viewer!" 
              speed={10} 
              key={`beebo-3-${focusKey}`}
            />
          </p>
          <div className="beebo-links">
            <button type="button" onClick={onLaunch} className="fx fx-gear">
              <span className="fx-depth" aria-hidden="true" />
              <span className="fx-face">
                <span className="gear-belt gear-belt-top" aria-hidden="true" />
                <span className="gear-belt gear-belt-bottom" aria-hidden="true" />
                <span className="gear gear-l" aria-hidden="true" />
                <span className="gear gear-r" aria-hidden="true" />
                <span className="fx-label">LAUNCH B-b0 CUSTOMIZER</span>
              </span>
            </button>
          </div>
        </>
      )}
      {/* Keep the Discord invite button for all devices */}
      <div className={`beebo-links ${isMobile ? 'mobile-only-links' : 'secondary-links'}`}>
        <a href="https://discord.com/oauth2/authorize?client_id=1284849644345626664" target="_blank" rel="noopener noreferrer" className="fx fx-beam">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="beam-lines" aria-hidden="true" />
            <span className="beam-sweep" aria-hidden="true" />
            <span className="beam-mote beam-m1" aria-hidden="true" />
            <span className="beam-mote beam-m2" aria-hidden="true" />
            <span className="beam-mote beam-m3" aria-hidden="true" />
            <span className="beam-mote beam-m4" aria-hidden="true" />
            <span className="beam-mote beam-m5" aria-hidden="true" />
            <span className="fx-label">INVITE B-b0 TO YOUR DISCORD SERVER!</span>
          </span>
        </a>
      </div>
      
      <div className="beebo-community-section">
        <p>
          <ScrambleText 
            text="Want to submit your own ideas or assets for the B-b0 customizer? Navigate to the SOCIALS tab to find our Discord community!" 
            speed={10} 
            key={`beebo-4-${focusKey}`}
          />
        </p>
        <p>
          <ScrambleText 
            text="For those interested in the physical version, check out our open source Project: Mango" 
            speed={10} 
            key={`beebo-5-${focusKey}`}
          />
        </p>
        <div className="beebo-links">
          <a href="https://github.com/iCEt33/beebo-robot" target="_blank" rel="noopener noreferrer" className="fx fx-peel">
            <span className="fx-depth" aria-hidden="true" />
            <span className="fx-face">
              <span className="fx-label">PROJECT: MANGO (OPEN SOURCE)</span>
              <span className="peel" aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
    </div>
  );
};

// Receive-POL QR for direct donations (no wallet connection needed)
const DONATION_WALLET = '0xC3d6fA212211Ae1feE31054363130c69984698Ae';

const PolDonationQR = () => {
  const canvasRef = useRef(null);
  const [qrError, setQrError] = useState(false);

  const isValidAddress = /^0x[0-9a-fA-F]{40}$/.test(DONATION_WALLET);

  useEffect(() => {
    if (!isValidAddress || !canvasRef.current) {
      setQrError(true);
      return;
    }
    QRCode.toCanvas(
      canvasRef.current,
      DONATION_WALLET,
      {
        width: 260,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#00ff00', light: '#000000' },
      },
      (err) => {
        if (err) {
          console.error('QR render failed:', err);
          setQrError(true);
        } else {
          setQrError(false);
        }
      }
    );
  }, [isValidAddress]);

  return (
    <div className="pol-qr">
      <div className="pol-qr-title">
        <span>&gt;&gt;&gt;</span> SCAN TO DONATE POL
      </div>

      <div className="pol-qr-frame">
        {qrError ? (
          <div className="pol-qr-fallback">QR UNAVAILABLE</div>
        ) : (
          <canvas ref={canvasRef} className="pol-qr-canvas" />
        )}
      </div>

      <div className="pol-qr-warning">
        <div className="pol-qr-warning-main">⚠ POLYGON NETWORK ONLY</div>
        <div className="pol-qr-warning-sub">
          Other tokens or networks may be lost permanently.
        </div>
      </div>
    </div>
  );
};

// Support Us tab content
const SupportUsTab = ({ focusKey }) => {
  return (
    <div className="support-us">
      <PolDonationQR />

      <p>
        <ScrambleText 
          text="Support PIXLNAUTS environmental initiatives through these platforms:" 
          speed={10} 
          compact
          key={`support-1-${focusKey}`}
        />
      </p>
      
      <WalletDonation />
      
      <div className="support-links">
        <a href="https://teamtrees.org/search?q=project%20cosmos" target="_blank" rel="noopener noreferrer" className="pixel-button">
          <span className="whitepaper-button-text">TEAM TREES</span>
        </a>
        <a href="https://teamseas.org/search-donors/?team_name=Project%20Cosmos" target="_blank" rel="noopener noreferrer" className="pixel-button">
          <span className="whitepaper-button-text">TEAM SEAS</span>
        </a>
        <a href="https://paypal.me/pixelcryptonauts" target="_blank" rel="noopener noreferrer" className="pixel-button">
          <span className="whitepaper-button-text">PAYPAL</span>
        </a>
        <a href="http://www.patreon.com/pixelcryptonauts" target="_blank" rel="noopener noreferrer" className="pixel-button">
          <span className="whitepaper-button-text">PATREON</span>
        </a>
      </div>
    </div>
  );
};

// The Quirkiest App tab content
const QuirkiestAppTab = ({ focusKey }) => {
  return (
    <div className="quirkiest-app">
      <div className="app-description">
        <p>Need a reliable way to track your thoughts, schedule reminders, and stay in sync across global time zones?</p>
        <p>Want precise, up-to-the-minute lunar phase information at your fingertips?</p>
        <p>Remember PDAs, the pocket organizers that kept your schedule, notes and reminders in one place?</p>
        <p>Introducing our all-in-one Smart Clock app for Android! Your digital companion that combines elegant time management with powerful productivity tools.</p>
        <p>Stay organized, connected, and informed with our pixel-perfect interface.</p>
        <p>Download now and transform how you experience time!</p>
        <p>GET THE LATEST VERSION SmartClock v6.9 (nice) NOW!!!</p>
      </div>
      <div className="app-download">
        <a href="/downloads/smartclockv6.9.apk" download className="pixel-button">
          <span className="whitepaper-button-text">DOWNLOAD APK</span>
        </a>
        <a href="https://play.google.com/store/apps/details?id=com.pixelnauts.smartclock" target="_blank" rel="noopener noreferrer" className="cyc" aria-label="Get from Play Store">
          <span className="cyc-stage">
            <span className="cyc-layer cyc-1" aria-hidden="true">
              <span className="arc">
                <span className="arc-glow" />
                <span className="arc-depth" />
                <span className="arc-hop">
                  <span className="arc-face">
                    <span className="arc-shine" />
                    <span className="arc-tri" />
                    <span className="arc-label">GET FROM PLAY STORE</span>
                  </span>
                </span>
                <span className="arc-spark arc-spark-1" />
                <span className="arc-spark arc-spark-2" />
                <span className="arc-spark arc-spark-3" />
                <span className="arc-spark arc-spark-4" />
              </span>
            </span>
            <span className="cyc-layer cyc-2" aria-hidden="true">
              <span className="crt">
                <span className="crt-glow" />
                <span className="crt-frame">
                  <span className="crt-label" data-text="GET FROM PLAY STORE">GET FROM PLAY STORE</span>
                  <span className="crt-scan" />
                  <span className="crt-roll" />
                </span>
              </span>
            </span>
            <span className="cyc-layer cyc-3" aria-hidden="true">
              <span className="syn">
                <span className="syn-sky">
                  <span className="syn-sun" />
                  <span className="syn-floor"><span className="syn-grid" /></span>
                </span>
                <span className="syn-btn"><span className="syn-label">GET FROM PLAY STORE</span></span>
                <span className="syn-mirror"><span className="syn-btn"><span className="syn-label">GET FROM PLAY STORE</span></span></span>
              </span>
            </span>
            <span className="cyc-layer cyc-4" aria-hidden="true">
              <span className="holo">
                <span className="holo-glow" />
                <span className="holo-card">
                  <span className="holo-plate holo-plate-3" />
                  <span className="holo-plate holo-plate-2" />
                  <span className="holo-plate holo-plate-1" />
                  <span className="holo-face"><span className="holo-foil" /><span className="holo-ghost">GET FROM PLAY STORE</span></span>
                  <span className="holo-label">GET FROM PLAY STORE</span>
                </span>
              </span>
            </span>
            <span className="cyc-layer cyc-5" aria-hidden="true">
              <span className="mq">
                <span className="mq-glow" />
                <span className="mq-frame">
                  <span className="mq-bulbs mq-top" />
                  <span className="mq-bulbs mq-right" />
                  <span className="mq-bulbs mq-bottom" />
                  <span className="mq-bulbs mq-left" />
                  <span className="mq-face"><span className="mq-label">GET FROM PLAY STORE</span></span>
                </span>
              </span>
            </span>
            <span className="cyc-layer cyc-6" aria-hidden="true">
              <span className="tr">
                <span className="tr-glow" />
                <span className="tr-box">
                  <span className="tr-col tr-c1">7Q1Z0K4X9B2M8S5T</span>
                  <span className="tr-col tr-c2">A3F9L0P2W8E1R6Y4</span>
                  <span className="tr-col tr-c3">0101101001011010</span>
                  <span className="tr-col tr-c4">S5M4R7T2C1L0K9X3</span>
                  <span className="tr-col tr-c5">SMARTCLOCK59SMAR</span>
                  <span className="tr-col tr-c6">Z1X2C3V4B5N6M7Q8</span>
                  <span className="tr-col tr-c7">1100101011100110</span>
                  <span className="tr-col tr-c8">PIXLNAUTS5909PXL</span>
                  <span className="tr-line">
                    <span className="tr-prompt">&gt;</span>
                    <span className="tr-type"><span className="tr-label">GET FROM PLAY STORE</span><span className="tr-cursor" /></span>
                  </span>
                </span>
              </span>
            </span>
            <span className="cyc-layer cyc-7" aria-hidden="true">
              <span className="vhs">
                <span className="vhs-glow" />
                <span className="vhs-screen">
                  <span className="vhs-osd vhs-play"><span className="vhs-tri" />PLAY</span>
                  <span className="vhs-osd vhs-sp">SP</span>
                  <span className="vhs-label">GET FROM PLAY STORE</span>
                  <span className="vhs-osd vhs-time">0:00:<span className="vhs-digit"><span className="vhs-strip vhs-tens">012345</span></span><span className="vhs-digit"><span className="vhs-strip vhs-ones">0123456789</span></span></span>
                  <span className="vhs-track" />
                </span>
              </span>
            </span>
            <span className="cyc-layer cyc-8" aria-hidden="true">
              <span className="orb">
                <span className="orb-stars" />
                <span className="orb-stars orb-stars-b" />
                <span className="orb-scene">
                  <span className="orb-btn"><span className="orb-label">GET FROM PLAY STORE</span></span>
                  <span className="orb-path"><span className="orb-moon"><span className="orb-halo" /><span className="orb-px" /></span></span>
                </span>
              </span>
            </span>
            <span className="cyc-sweep" />
          </span>
        </a>
      </div>
    </div>
  );
};

// PxP Flip tab content
const PxPFlipTab = ({ focusKey }) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSystemHealth, setEmailSystemHealth] = useState('checking');

  const APPS_SCRIPT_URL = process.env.REACT_APP_APPS_SCRIPT_URL;

  // Check Apps Script health on component mount
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const response = await fetch(APPS_SCRIPT_URL, {
          method: 'GET',
        });
        const text = await response.text();
        if (text.includes('PxP Flip Waitlist API is running')) {
          setEmailSystemHealth('healthy');
        } else {
          setEmailSystemHealth('down');
        }
      } catch (error) {
        setEmailSystemHealth('down');
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, [APPS_SCRIPT_URL]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email || !email.includes('@')) {
      setStatus('error');
      setMessage('Please enter a valid email');
      return;
    }
    
    setStatus('loading');
    setIsSubmitting(true);
    setMessage('');
    
    let emailSent = false;
    const token = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    
    try {
      // Try to send email via Apps Script
      try {
        await fetch(APPS_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ email, token })
        });
        emailSent = true;
        setEmailSystemHealth('healthy');
      } catch (emailError) {
        console.log('Email failed, continuing...');
        setEmailSystemHealth('down');
      }
      
      // ALWAYS save to sheet via Vercel (bulletproof)
      const response = await fetch('/api/pxp-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, timestamp, emailSent })
      });
      
      const data = await response.json();
      
      if (!data.success) throw new Error(data.error || 'Failed to save');
      
      setStatus('success');
      setMessage(emailSent ? 'Check your email! (including spam)' : "You're on the waitlist!");
      setEmail('');
      
      setTimeout(() => {
        setStatus('');
        setMessage('');
      }, 5000);
      
    } catch (error) {
      setStatus('error');
      setMessage('Connection failed. Try again.');
      console.error('Signup error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getHealthIndicator = () => {
    switch(emailSystemHealth) {
      case 'checking':
        return <span className="health-indicator checking">⚪ Checking email system...</span>;
      case 'healthy':
        return <span className="health-indicator healthy">🟢 Email system operational</span>;
      case 'down':
        return <span className="health-indicator down">🔴 Email system down, signups still saved</span>;
      default:
        return null;
    }
  };

  return (
    <div className="pxp-flip">
      <div className="pxp-description">
        <p>
          <ScrambleText 
            text="Remember when phones were just phones?" 
            speed={10} 
            key={`pxp-1-${focusKey}`}
          />
        </p>
        <p>
          <ScrambleText 
            text="PxP Flip is a hardware wallet disguised as a flip phone." 
            speed={10} 
            key={`pxp-2-${focusKey}`}
          />
        </p>
        <p>
          <ScrambleText 
            text="Calls, texts, the satisfying snap shut." 
            speed={10} 
            key={`pxp-3-${focusKey}`}
          />
        </p>
        <p className="pxp-tagline">
          <ScrambleText 
            text="The phone you wanted back. The future is stuck in 2005." 
            speed={10} 
            key={`pxp-4-${focusKey}`}
          />
        </p>
      </div>

      <div className="pxp-waitlist-section">
        <div className="pxp-system-health">
          {getHealthIndicator()}
        </div>
        
        <form onSubmit={handleSubmit} className="pxp-waitlist-form">
          <div className="pxp-form-group">
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your.email@example.com"
              className="pxp-email-input"
              disabled={isSubmitting}
              required
            />
            <button 
              type="submit" 
              className="fx fx-lcd"
              disabled={isSubmitting}
            >
              <span className="fx-depth" aria-hidden="true" />
              <span className="fx-face">
                <span className="lcd-screen">
                  <span className="lcd-status" aria-hidden="true">
                    <span className="lcd-bars"><span /><span /><span /><span /></span>
                    <span className="lcd-batt" />
                  </span>
                  <span className="fx-label">
                    {status === 'loading' ? 'JOINING...' : 'JOIN WAITLIST'}
                  </span>
                </span>
              </span>
            </button>
          </div>
          {message && (
            <div className={`pxp-status-message ${status}`}>
              <ScrambleText text={message} speed={15} />
            </div>
          )}
        </form>
      </div>

      <div className="pxp-learn-more">
        <a 
          href="https://pixelnauts.gitbook.io/pixel-cryptonauts-whitepaper/pixelnauts/future-plans/pxp-flip" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="pixel-button"
        >
          <span className="whitepaper-button-text">LEARN MORE</span>
        </a>
        <a href="https://icet33.github.io/pxp-flip-emulator/" target="_blank" rel="noopener noreferrer" className="fx fx-emu">
          <span className="fx-depth" aria-hidden="true" />
          <span className="fx-face">
            <span className="emu-phone" aria-hidden="true">
              <span className="emu-lid"><span className="emu-screen" /></span>
              <span className="emu-base" />
              <span className="emu-cover" />
            </span>
            <span className="fx-label">EMULATOR</span>
          </span>
        </a>
      </div>
    </div>
  );
};

// Donation Milestones tab content
const DonationMilestonesTab = ({ currentUsdValue, focusKey }) => {
  const milestones = [
    { name: "3D Printer", amount: 500, selfFunded: 500, description: "Physical prototyping capabilities" },
    { name: "Flip Phone parts for breadboard prototype", amount: 30, selfFunded: 0, description: "PCB & turnkey cost TBD" },
    { name: "Mango Cube", amount: 222, selfFunded: 0, description: "Portable AI cube" },
    { name: "Project: Cosmos alpha release", amount: 3200, selfFunded: 0, description: "Blockchain integration, multiplayer, UGS backend, performance optimizations" },
    { name: "Coming Soon", amount: null, selfFunded: 0, description: "Future milestone to be announced" }
  ];

  // Calculate cumulative totals and status for each milestone
  const processedMilestones = [];
  let remainingDonations = currentUsdValue; // Track how much donation money is left to allocate

  milestones.forEach((milestone, index) => {
    if (milestone.amount === null) {
      processedMilestones.push({
        ...milestone,
        cumulativeTotal: 0,
        status: 'locked',
        progress: 0,
        isComingSoon: true
      });
      return;
    }

    const selfFunded = milestone.selfFunded || 0;
    const neededFromDonations = Math.max(0, milestone.amount - selfFunded);
    
    // How much of the remaining donations goes to this milestone
    const donationsAllocated = Math.min(remainingDonations, neededFromDonations);
    const totalFunded = selfFunded + donationsAllocated;
    
    // Calculate progress and status
    const progress = Math.min(100, (totalFunded / milestone.amount) * 100);
    let status;
    
    if (totalFunded >= milestone.amount) {
      status = 'completed';
      // Subtract what we used and let the rest spill over
      remainingDonations -= donationsAllocated;
    } else if (donationsAllocated > 0 || selfFunded > 0) {
      status = 'in-progress';
      // Use up all remaining donations for this incomplete milestone
      remainingDonations = 0;
    } else {
      status = 'locked';
    }

    processedMilestones.push({
      ...milestone,
      cumulativeTotal: milestone.amount,
      status,
      progress,
      donationsAllocated,
      totalFunded
    });
  });

  return (
    <div className="donation-milestones">
      <div className="milestones-header">
        <p>
          <ScrambleText 
            text="Track our progress towards key development milestones funded by community donations." 
            speed={10} 
            key={`milestones-1-${focusKey}`}
          />
        </p>
        <div className="current-progress">
          <span className="progress-label">CURRENT DONATIONS:</span>
          <span className="progress-value">${currentUsdValue.toFixed(2)}</span>
        </div>
      </div>

      <div className="milestones-list">
        {processedMilestones.map((milestone, index) => (
          <div 
            key={index} 
            className={`milestone-item ${milestone.status} ${milestone.isComingSoon ? 'coming-soon' : ''}`}
          >
            <div className="milestone-header">
              <div className="milestone-info">
                <span className="milestone-name">{milestone.name}</span>
              </div>
              <div className="milestone-total">
                {!milestone.isComingSoon && (
                  <span className="milestone-amount">${milestone.amount}</span>
                )}
              </div>
            </div>
            
            <div className="milestone-description">
              {milestone.description}
            </div>

            {!milestone.isComingSoon && (
              <div className="milestone-progress">
                <div className="progress-bar-container">
                  <div 
                    className="progress-bar-fill" 
                    style={{ width: `${milestone.progress}%` }}
                  ></div>
                </div>
                <div className="progress-text">
                  {milestone.status === 'completed' ? 'COMPLETED' : `${milestone.progress.toFixed(1)}%`}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// TabsManager to control which tab is open
const TabsManager = ({ openCustomizer, currentUsdValue, focusKey }) => {
  const [openTab, setOpenTab] = useState(null);

  // Open the Introduction tab once the page has settled, so the opening
  // animation isn't fighting the page load for the phone's processor.
  // Waits at least 400 ms, then for the browser's first idle moment, and
  // never longer than 1.1 s in total. The plain timer is the guaranteed
  // fallback, because Safari's idle support is unreliable.
  // Never overrides a tab the visitor already opened themselves.
  useEffect(() => {
    let done = false;
    let idleId = null;
    let capTimer = null;
    const open = () => {
      if (done) return;
      done = true;
      setOpenTab(prev => (prev === null ? 0 : prev));
    };
    const startTimer = setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(open);
      }
      capTimer = setTimeout(open, 700);
    }, 400);
    return () => {
      done = true;
      clearTimeout(startTimer);
      clearTimeout(capTimer);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, []);
  
  const toggleTab = (index) => {
    if (openTab === index) {
      setOpenTab(null);
    } else {
      setOpenTab(index);
    }
  };
  
  return (
    <div className="tabs-container">
      <Tab 
        title="INTRODUCTION" 
        isOpen={openTab === 0} 
        toggleTab={() => toggleTab(0)}
        focusKey={focusKey}
      >
        <IntroductionTab focusKey={focusKey} />
      </Tab>
      <Tab 
        title="SOCIALS" 
        isOpen={openTab === 1} 
        toggleTab={() => toggleTab(1)}
        focusKey={focusKey}
      >
        <SocialsTab focusKey={focusKey} />
      </Tab>
      <Tab 
        title="ASTRONAUT TRAINING PROGRAM" 
        isOpen={openTab === 2} 
        toggleTab={() => toggleTab(2)}
        focusKey={focusKey}
      >
        <GamesTab focusKey={focusKey} />
      </Tab>
      <Tab 
        title="BUILD-A-BOT: B-b0 Builder" 
        isOpen={openTab === 3} 
        toggleTab={() => toggleTab(3)}
        focusKey={focusKey}
      >
        <BeeboCustomizerTab onLaunch={openCustomizer} focusKey={focusKey} />
      </Tab>
      <Tab 
        title="THE QUIRKIEST USELESS APP" 
        isOpen={openTab === 4} 
        toggleTab={() => toggleTab(4)}
        focusKey={focusKey}
      >
        <QuirkiestAppTab focusKey={focusKey} />
      </Tab>
      <Tab 
        title="PXP FLIP" 
        isOpen={openTab === 5} 
        toggleTab={() => toggleTab(5)}
        focusKey={focusKey}
      >
        <PxPFlipTab focusKey={focusKey} />
      </Tab>
      <Tab 
        title="DONATION MILESTONES" 
        isOpen={openTab === 6} 
        toggleTab={() => toggleTab(6)}
        focusKey={focusKey}
      >
        <DonationMilestonesTab currentUsdValue={currentUsdValue} focusKey={focusKey} />
      </Tab>
      <Tab 
        title="SUPPORT US" 
        isOpen={openTab === 7} 
        toggleTab={() => toggleTab(7)}
        focusKey={focusKey}
      >
        <SupportUsTab focusKey={focusKey} />
      </Tab>
    </div>
  );
};

// Footer component
const Footer = ({ focusKey }) => {
  return (
    <div className="footer">
      <div className="footer-logo">
        <img src="/images/logo.png" alt="PIXLNAUTS Secondary Logo" className="secondary-logo" />
      </div>
      <div className="authentication-text">
        <ScrambleText 
          text="This is the one and only authentic website of PIXLNAUTS project" 
          speed={20}
          intensity={1.0}
          compact
          key={`footer-auth-${focusKey}`}
        />
      </div>
      <div className="secret-message">
        <ScrambleText 
          text="If you found the loading screens to be too long, they are completely skippable. Just press any button it doesn't matter. I just wanted you to experience it at least one time before letting you know this :D" 
          speed={200}
          intensity={0.5}
          key={`footer-secret-${focusKey}`}
        />
      </div>
    </div>
  );
};

// Enhanced CustomizerView with improved fade-in animations
const CustomizerView = ({ onClose }) => {
  const [animationStage, setAnimationStage] = useState('fadeIn');
  const [showIframe, setShowIframe] = useState(false);
  const [iframeOpacity, setIframeOpacity] = useState(0);
  const [buttonOpacity, setButtonOpacity] = useState(0);
  const timerRef = useRef([]);
  const iframeRef = useRef(null);
  
  // Set up animation sequence when component mounts
  useEffect(() => {
    // Clear any existing timers
    timerRef.current.forEach(timer => clearTimeout(timer));
    timerRef.current = [];
    
    // Opening animation sequence
    const timer1 = setTimeout(() => setAnimationStage('horizontalLine'), 800);
    const timer2 = setTimeout(() => setAnimationStage('verticalExpand'), 1600);
    const timer3 = setTimeout(() => {
      setAnimationStage('ready');
      setShowIframe(true);
      // Start fade-in for iframe and button after a small delay
      setTimeout(() => {
        setIframeOpacity(1);
        setTimeout(() => setButtonOpacity(1), 500); // Stagger button fade-in
      }, 100);
    }, 2400);
    
    timerRef.current = [timer1, timer2, timer3];
    
    // Clean up timers when component unmounts
    return () => {
      timerRef.current.forEach(timer => clearTimeout(timer));
    };
  }, []);

  // Mobile browsers ignore a viewport meta tag inside an iframe, so without
  // this the customizer lays out at the iframe's own width (~440px on a
  // phone) and its stacked mobile layout kicks in. Give the iframe a
  // 1000px-wide box and scale it to fit instead.
  //
  // On desktop the box is already wider than 1000, so layoutWidth is just the
  // real width and scale comes out at exactly 1 — no transform, no change.
  useEffect(() => {
    const box = iframeRef.current?.parentElement;
    if (!box) return;

    const fit = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const layoutWidth = Math.max(w, 880);
      const scale = w / layoutWidth;
      box.style.setProperty('--bb0-iframe-w', `${layoutWidth}px`);
      box.style.setProperty('--bb0-iframe-h', `${h / scale}px`);
      box.style.setProperty('--bb0-iframe-scale', scale);
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [showIframe]);
  
  // Handle closing animation sequence
  const handleClose = () => {
    // Clear any existing timers
    timerRef.current.forEach(timer => clearTimeout(timer));
    timerRef.current = [];
    
    // First fade out the iframe and button
    setButtonOpacity(0);
    setTimeout(() => {
      setIframeOpacity(0);
      // After brief delay, start the container animations
      setTimeout(() => {
        setShowIframe(false);
        setAnimationStage('verticalCollapse');
        
        const timer1 = setTimeout(() => setAnimationStage('horizontalCollapse'), 450);
        const timer2 = setTimeout(() => setAnimationStage('fadeOut'), 900);
        const timer3 = setTimeout(() => {
          onClose();
        }, 1300);
        
        timerRef.current = [timer1, timer2, timer3];
      }, 150);
    }, 100);
  };
  
  return (
    <div className={`customizer-overlay ${animationStage}`}>
      <div className="customizer-container">
        <div className="customizer-border">
          <div className="customizer-content">
            {showIframe ? (
              <>
                <div 
                  className="customizer-iframe-container"
                  style={{ 
                    opacity: iframeOpacity,
                    transition: 'opacity 0.6s ease-in-out'
                  }}
                >
                  <iframe
                    ref={iframeRef}
                    src="/b-b0-customizer/index.html"
                    title="B-b0 Customizer"
                    className="customizer-iframe"
                    frameBorder="0"
                    allow="fullscreen"
                  />
                </div>
                <button 
                  onClick={handleClose}
                  className="customizer-return-button pixel-button"
                  style={{ 
                    opacity: buttonOpacity,
                    transition: 'opacity 0.6s ease-in-out, transform 0.3s ease'
                  }}
                >
                  <span className="whitepaper-button-text">RETURN TO PIXLNAUTS</span>
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

// Enhanced Global Dashboard Component with Dynamic Views
const GlobalDashboard = ({ onUsdValueChange, focusKey }) => {
  const { data } = useDonations();
  const { address, isConnected } = useAccount();

  // Display state for the cycling panels (unchanged behaviour)
  const [leftViewIndex, setLeftViewIndex] = useState(0);
  const [rightViewIndex, setRightViewIndex] = useState(0);
  const [isLeftHighlighted, setIsLeftHighlighted] = useState(false);
  const [isRightHighlighted, setIsRightHighlighted] = useState(false);
  const [isLeftHovered, setIsLeftHovered] = useState(false);
  const [isRightHovered, setIsRightHovered] = useState(false);
  const cycleIntervalRef = useRef(null);

  const walletAddress = address || '';
  const polPrice = data?.polPriceNow || 0;
  const lastUpdated = data ? new Date(data.updatedAt) : 'LOADING...';

  // Global stats, shaped exactly how the render code below already expects
  const stats = useMemo(() => {
    if (!data) return { totalDonations: 0, totalAmount: 0, totalUsd: 0, carbonOffset: 0, topDonors: [], loading: true };
    return {
      totalDonations: data.totals.count,
      totalAmount: data.totals.totalPOL,
      totalUsd: data.totals.totalUsd,
      carbonOffset: data.totals.co2MetricTons,
      topDonors: data.topDonors.map(d => ({ address: d.address, amount: d.amountPOL })),
      loading: false,
    };
  }, [data]);

  // Per-user stats, derived from the same payload filtered to the connected wallet
  const userStats = useMemo(() => {
    if (!data || !address) return { userAmount: 0, userUsd: 0, userCo2: 0, userRank: 0, loading: !data };
    const me = address.toLowerCase();
    const myRows = data.donations.filter(d => d.from === me);
    const userAmount = myRows.reduce((s, r) => s + r.amountPOL, 0);
    const userUsd = myRows.reduce((s, r) => s + r.usdAtTime, 0);
    // CO2 comes from the server: every donation carries its own co2Kg
    // (10 kg per tree per YEAR, stacked annually; see api/donations.js).
    // Community CO2 = sum over ALL donations, yours = sum over YOUR donations,
    // so the two always use the same logic.
    const userCo2 = myRows.reduce((s, r) => s + (r.co2Kg || 0), 0) / 1000;

    const byDonor = new Map();
    for (const d of data.donations) byDonor.set(d.from, (byDonor.get(d.from) || 0) + d.amountPOL);
    const sorted = [...byDonor.entries()].sort((a, b) => b[1] - a[1]);
    const userRank = sorted.findIndex(([addr]) => addr === me) + 1;

    return { userAmount, userUsd, userCo2, userRank, loading: false };
  }, [data, address]);

  // When disconnected, the left panel only shows the global view
  useEffect(() => { if (!isConnected) setLeftViewIndex(0); }, [isConnected]);

  // Auto-cycle panels every 10 seconds
  useEffect(() => {
    cycleIntervalRef.current = setInterval(() => {
      if (isConnected && !isLeftHovered) {
        setIsLeftHighlighted(true);
        setTimeout(() => {
          setIsLeftHighlighted(false);
          setLeftViewIndex(prev => prev === 0 ? 1 : 0);
        }, 500);
      }
      const delay = isConnected && !isLeftHovered ? 1500 : 0;
      setTimeout(() => {
        if (!isRightHovered) {
          setIsRightHighlighted(true);
          setTimeout(() => {
            setIsRightHighlighted(false);
            setRightViewIndex(prev => prev === 0 ? 1 : 0);
          }, 500);
        }
      }, delay);
    }, 10000);
    return () => clearInterval(cycleIntervalRef.current);
  }, [isConnected, isLeftHovered, isRightHovered]);

  // Emit total donated USD (historical) to the parent, for the milestones tab
  useEffect(() => {
    if (onUsdValueChange && data) onUsdValueChange(data.totals.totalUsd);
  }, [data, onUsdValueChange]);

  const handleLeftPanelClick = () => {
    if (isConnected) {
      setIsLeftHighlighted(true);
      setTimeout(() => {
        setIsLeftHighlighted(false);
        setLeftViewIndex(prev => prev === 0 ? 1 : 0);
      }, 500);
    }
  };

  const handleRightPanelClick = () => {
    setIsRightHighlighted(true);
    setTimeout(() => {
      setIsRightHighlighted(false);
      setRightViewIndex(prev => prev === 0 ? 1 : 0);
    }, 500);
  };

  const renderLeftPanel = () => {
    const isGlobalView = leftViewIndex === 0;
    const isLoading = isGlobalView ? stats.loading : userStats.loading;

    return (
      <div
        className={`stats-panel left-panel ${isGlobalView ? 'global-stats' : 'user-stats'} ${isLeftHighlighted ? 'highlighted' : ''} ${isConnected ? 'clickable' : ''}`}
        onClick={handleLeftPanelClick}
        onMouseEnter={() => setIsLeftHovered(true)}
        onMouseLeave={() => setIsLeftHovered(false)}
      >
        <div className="stats-header">
          {isGlobalView ? 'COMMUNITY DONATIONS' : 'YOUR DONATIONS'}
        </div>
        <div className="stats-content">
          {isGlobalView ? (
            <>
              <div className="stat-item">
                <span className="stat-label">TOTAL DONATIONS:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : stats.totalDonations}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">TOTAL POL:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : stats.totalAmount.toFixed(5)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">USD VALUE:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : `$${stats.totalUsd.toFixed(2)}`}</span>
              </div>
              <div className="stat-item carbon-impact">
                <span className="stat-label">CO2 OFFSET:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : `${stats.carbonOffset.toFixed(3)} METRIC TONS`}</span>
              </div>
            </>
          ) : (
            <>
              <div className="stat-item">
                <span className="stat-label">WALLET:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : `${walletAddress.substring(0, 6)}...${walletAddress.substring(38)}`}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">YOUR DONATIONS:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : `${userStats.userAmount.toFixed(5)} POL`}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">USD VALUE:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : `$${userStats.userUsd.toFixed(2)}`}</span>
              </div>
              <div className="stat-item carbon-impact">
                <span className="stat-label">YOUR CO2 OFFSET:</span>
                <span className="stat-value">{isLoading ? 'LOADING...' : `${userStats.userCo2.toFixed(3)} METRIC TONS`}</span>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  const renderRightPanel = () => {
    const isPriceView = rightViewIndex === 0;
    return (
      <div
        className={`stats-panel right-panel ${isPriceView ? 'price-panel' : 'leaderboard-panel'} ${isRightHighlighted ? 'highlighted' : ''} clickable`}
        onClick={handleRightPanelClick}
        onMouseEnter={() => setIsRightHovered(true)}
        onMouseLeave={() => setIsRightHovered(false)}
      >
        <div className="stats-header">
          {isPriceView ? 'MARKET DATA' : 'TOP DONORS'}
        </div>
        <div className="stats-content">
          {isPriceView ? (
            <>
              <div className="stat-item price-highlight">
                <span className="stat-label">POL PRICE:</span>
                <span className="stat-value">${polPrice > 0 ? polPrice.toFixed(4) : 'LOADING...'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">LAST UPDATE:</span>
                <span className="stat-value">{typeof lastUpdated === 'string' ? lastUpdated : lastUpdated.toLocaleTimeString()}</span>
              </div>
            </>
          ) : (
            <>
              {stats.topDonors && stats.topDonors.length > 0 ? (
                stats.topDonors.map((donor, index) => (
                  <div key={donor.address} className="stat-item leaderboard-item">
                    <span className="stat-label">#{index + 1} {donor.address.substring(0, 6)}...{donor.address.substring(38)}:</span>
                    <span className="stat-value">{donor.amount.toFixed(5)} POL</span>
                  </div>
                ))
              ) : (
                <div className="loading-stats">LOADING DONORS...</div>
              )}
              <div className="stat-item">
                <span className="stat-label">LAST UPDATE:</span>
                <span className="stat-value">{typeof lastUpdated === 'string' ? lastUpdated : lastUpdated.toLocaleTimeString()}</span>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="global-dashboard">
      <div className="dashboard-header">
        <div className="dashboard-title">
          <span className="prompt">&gt;&gt;&gt;</span>
          <span>PIXLNAUTS GLOBAL IMPACT</span>
        </div>
      </div>
      <div className="dashboard-grid">
        {renderLeftPanel()}
        {renderRightPanel()}
      </div>
      <div className="dashboard-footer">
        <div className="impact-message">
          <ScrambleText
            text="Every donation helps fund environmental initiatives and carbon offset projects."
            speed={15}
            intensity={0.8}
            compact
            key={`dashboard-impact-${focusKey}`}
          />
        </div>
      </div>
    </div>
  );
};

// Main component
const App = () => {
  const [currentState, setCurrentState] = useState(() => {
    // Skip the boot sequence if we disconnected within the last few seconds.
    // A timestamp window (not a one-shot flag) survives wallets that reload the
    // page more than once on disconnect, so the boot screen doesn't replay.
    try {
      const skipUntil = parseInt(localStorage.getItem('skipBootUntil') || '0', 10);
      if (Date.now() < skipUntil) {
        return 'content'; // within the window — keep the flag so extra reloads skip too
      }
      if (skipUntil) localStorage.removeItem('skipBootUntil'); // stale — clean up
    } catch (e) {
      // localStorage unavailable; just boot normally
    }
    return 'systemCheck'; // Normal boot sequence
  });
  const [tabsVisible] = useState(true); 
  const [showContent, setShowContent] = useState(false);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [currentUsdValue, setCurrentUsdValue] = useState(0);
  const [focusKey, setFocusKey] = useState(0);
  
  // Add simple scroll-to-top effect on initial load
  useEffect(() => {
    // Force scroll to top whenever content is first shown
    if (currentState === 'content' && !showContent) {
      setTimeout(() => {
        setShowContent(true);
      }, 300);
    }
  }, [currentState, showContent]);
  
  // Add another effect specifically to handle page refresh
  useEffect(() => {
    window.scrollTo(0, 0);
    
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setFocusKey(prev => prev + 1);
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);
  
  const handleSystemCheckComplete = () => {
    setCurrentState('loading');
  };
  
  const handleLoadingComplete = () => {
    setCurrentState('content');
  };
  
  const handleOpenCustomizer = () => {
    setShowCustomizer(true);
  };
  
  const handleCloseCustomizer = () => {
    setShowCustomizer(false);
  };
  
  // Check if showing customizer
  if (showCustomizer) {
    return <CustomizerView onClose={handleCloseCustomizer} />;
  }

  if (currentState === 'systemCheck') {
    return <SystemCheck onComplete={handleSystemCheckComplete} />;
  }
  
  if (currentState === 'loading') {
    return <LoadingAnimation onComplete={handleLoadingComplete} />;
  }
  
  return (
    <div className={`pixlnauts-app ${showContent ? 'show' : 'hide'}`}>
      <Logo focusKey={focusKey} />
      <div className={`tabs-section ${tabsVisible ? 'open' : 'closed'}`}>
        <TabsManager openCustomizer={handleOpenCustomizer} currentUsdValue={currentUsdValue} focusKey={focusKey} />
      </div>
      <GlobalDashboard onUsdValueChange={setCurrentUsdValue} focusKey={focusKey} />
      <Footer focusKey={focusKey} />
    </div>
  );
};

// CSS for the whole application
const styles = `
  @font-face {
    font-family: 'PixelFont';
    /* We'd load the custom font here */
    font-display: swap;
  }

  * {
    box-sizing: border-box;
    image-rendering: pixelated;
    image-rendering: crisp-edges;
  }

  /* Add smooth scrolling to the entire page */
  html, body {
    scroll-behavior: smooth;
    overflow-x: hidden;
  }

  body {
    background-color: #000;
    color: #0f0;
    font-family: 'PixelFont', monospace;
    margin: 0;
    padding: 0;
    overflow-x: hidden;
    line-height: 1.4;
    font-smooth: never;
    -webkit-font-smoothing: none;
  }
  
  /* System Check Terminal Styling */
  .system-check {
    height: 100vh;
    height: 100svh; /* = the screen you can actually see, even with a phone's address bar showing */
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    background-color: #000;
  }
  
  .terminal {
    width: 90%;
    max-width: 700px;
    height: 80vh;
    height: 80svh;
    background-color: #000;
    border: 2px solid #0f0;
    padding: 20px;
    overflow: hidden;
    font-family: monospace;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.3);
  }
  
  .pre-formatted {
    white-space: pre;
    font-family: monospace;
  } 

  .terminal-line {
    color: #0f0;
    margin-bottom: 10px;
    white-space: pre-wrap;
    word-break: break-word;
    overflow-wrap: break-word;
    max-width: 100%;
    font-size: 16px;
    text-shadow: 0 0 5px rgba(0, 255, 0, 0.5);
    font-family: monospace;
    display: block;
    min-height: 1.2em;
    position: relative;
  }
  
  .terminal-prompt {
    color: #0f0;
    margin-right: 10px;
  }
  
  .continue-prompt, .continue-prompt-empty, .skip-prompt {
    margin-top: 30px;
    color: #0f0;
    text-align: center;
    font-size: 18px;
    text-shadow: 0 0 8px rgba(0, 255, 0, 0.7);
  }
  
  .skip-prompt {
    position: absolute;
    bottom: 20px;
    left: 0;
    right: 0;
    font-size: 14px;
    opacity: 0.7;
  }

  .pixlnauts-app {
    max-width: 800px;
    margin: 0 auto;
    padding: 40px 20px 20px 20px;
    position: relative;
  }

  /* Logo container and toggle styling */
  .logo-container {
    display: flex;
    justify-content: center;
    align-items: center;
    margin-bottom: 50px;
    position: relative;
    width: 100%;
  }

  .logo-toggle-area {
    position: relative;
    min-height: 120px;
    min-width: 300px;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
  }

  .logo, .logo-image {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    transition: opacity 0.5s ease;
  }

  .logo {
    font-size: 64px;
    letter-spacing: 4px;
    text-align: center;
    padding: 15px 30px;
    border: 4px solid #444;
    background-color: #000;
    box-shadow: 0 0 0 2px #000;
    z-index: 1;
  }

  .logo-image {
    z-index: 2;
  }

  .visible {
    opacity: 1;
    visibility: visible;
  }

  .hidden {
    opacity: 0;
    visibility: hidden;
  }

  .png-logo {
    max-width: 180px;
    max-height: 180px;
    image-rendering: pixelated;
  }

  .tabs-container {
    margin-bottom: 20px;
  }

  .tab {
    margin-bottom: 15px;
    scroll-margin-top: 20px;
  }

  .tab-header {
    display: flex;
    align-items: center;
    padding: 10px 15px;
    background-color: #111;
    border: 4px solid #555;
    cursor: pointer;
    box-shadow: inset 0 0 0 1px #000;
    transition: all 0.2s ease;
    position: relative;
    z-index: 1;
    font-size: 24px;
  }

  .tab-header:hover {
    border-color: #666;
    background-color: #151515;
  }
  
  .tab.open .tab-header {
    border-color: #0f0;
  }

  .play-icon {
    color: #0f0;
    margin-right: 15px;
    font-size: 24px;
    transition: transform 0.3s ease, color 0.2s ease;
  }
  
  .play-icon.playing {
    transform: rotate(90deg);
    color: #5f5;
  }
  
  .tab-content-wrapper {
    background-color: #111;
    border-left: 4px solid #555;
    border-right: 4px solid #555;
    border-bottom: 4px solid #555;
  }

  .tab.open .tab-content-wrapper {
    border-color: #0f0;   /* keep your green-when-open border; drop grid-template-rows: 1fr */
  }

  .tab-content-clip {
    height: 0;
    overflow: hidden;
    transition: height 0.4s ease-in-out;
  }

  .tab-content {
    padding: 20px;
    background-color: #111;
    opacity: 0;
    transition: opacity 0.25s ease;
  }

  .tab.open .tab-content {
    opacity: 1;
    transition: opacity 0.25s ease 0.4s;   /* the 0.4s delay = wait for the frame to finish opening */
  }

  .whitepaper-button-text {
    color: #000;
    font-family: 'PixelFont', monospace;
    font-weight: bold;
    font-size: 18px;
    letter-spacing: 1px;
  }

  .pixel-button {
    display: inline-block;
    padding: 15px 30px;
    background-color: #0f0;
    text-decoration: none;
    border: none;
    cursor: pointer;
    text-align: center;
    position: relative;
    transition: all 0.2s ease;
    box-shadow: 4px 4px 0 #086;
    image-rendering: pixelated;
    clip-path: polygon(
      0 0, 
      100% 0, 
      100% calc(100% - 4px), 
      calc(100% - 4px) 100%, 
      0 100%
    );
  }

  /* RainbowKit custom styling */
  .rainbow-connect-wrapper {
    display: flex;
    justify-content: center;
    margin-bottom: 20px;
  }

  /* Override RainbowKit button to match our pixel theme */
  .rainbow-connect-wrapper button {
    background-color: #0f0 !important;
    color: #000 !important;
    border: none !important;
    font-family: 'PixelFont', monospace !important;
    font-weight: bold !important;
    font-size: 18px !important;
    letter-spacing: 1px !important;
    padding: 15px 30px !important;
    box-shadow: 4px 4px 0 #086 !important;
    clip-path: polygon(
      0 0, 
      100% 0, 
      100% calc(100% - 4px), 
      calc(100% - 4px) 100%, 
      0 100%
    ) !important;
    transition: all 0.2s ease !important;
    image-rendering: pixelated !important;
  }

  .rainbow-connect-wrapper button:hover {
    background-color: #0c0 !important;
    transform: translate(2px, 2px) !important;
    box-shadow: 2px 2px 0 #086 !important;
  }

  .rainbow-connect-wrapper button:active {
    transform: translate(4px, 4px) !important;
    box-shadow: none !important;
  }

  /* Mango button styling */
  .mango-button {
    background-color: #ff8c00 !important;
    box-shadow: 4px 4px 0 #cc7000 !important;
  }

  .mango-button:hover {
    background-color: #ffa500 !important;
    box-shadow: 2px 2px 0 #cc7000 !important;
  }

  /* Discord button styling */
  .discord-button {
    background-color: #7289da !important;
    box-shadow: 4px 4px 0 #5b6eae !important;
  }

  .discord-button:hover {
    background-color: #8ea1e1 !important;
    box-shadow: 2px 2px 0 #5b6eae !important;
  }

  .discord-button .whitepaper-button-text {
    color: #fff !important;
  }

  .spinning-status {
    display: inline-block;
    color: #ff0;
    font-weight: bold;
    margin-left: 10px;
    animation: pulse 1s infinite;
    min-width: 15px;
    text-align: center;
  }

  .status-text {
    display: inline-block;
    color: #0f0;
    font-weight: bold;
    margin-left: 10px;
    text-shadow: 0 0 5px rgba(0, 255, 0, 0.7);
    animation: statusAppear 0.5s ease-in;
  }

  @keyframes pulse {
    0% { opacity: 0.5; text-shadow: 0 0 5px rgba(255, 255, 0, 0.3); }
    50% { opacity: 1; text-shadow: 0 0 10px rgba(255, 255, 0, 0.7); }
    100% { opacity: 0.5; text-shadow: 0 0 5px rgba(255, 255, 0, 0.3); }
  }

  @keyframes statusAppear {
    from { opacity: 0; transform: translateX(-5px); }
    to { opacity: 1; transform: translateX(0); }
  }

  .pixel-button:hover {
    background-color: #0c0;
    transform: translate(2px, 2px);
    box-shadow: 2px 2px 0 #086;
  }

  .pixel-button:active {
    transform: translate(4px, 4px);
    box-shadow: none;
  }

  .scramble-text {
    transition: color 0.3s ease;
    letter-spacing: 1px;
  }

  .scramble-text.completed {
    color: #0f0;
    text-shadow: 0 0 5px #0f05;
  }

  .introduction p {
    line-height: 1.6;
    margin-bottom: 20px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
  }

  .whitepaper-link {
    text-align: center;
    margin-top: 30px;
  }

  .logo-text-wrapper {
    white-space: nowrap !important;
    overflow: visible;
    display: inline-block;
    width: auto;
  }

  .logo .scramble-text {
    white-space: nowrap !important;
    display: inline-block;
  }

  /* Loading screen */
  .loading-screen {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    height: 100svh;
    width: 100%;
    background-color: #000;
    position: fixed;
    top: 0;
    left: 0;
    z-index: 9999;
  }
  
  .loading-logo {
    font-size: 36px;
    letter-spacing: 3px;
    margin-bottom: 30px;
    text-shadow: 0 0 10px #0f0;
  }
  
  .ascii-banner {
    font-family: ui-monospace, Menlo, Consolas, monospace;
    white-space: pre;
    margin: 0;
    letter-spacing: 0;          /* .loading-logo sets 3px -- it stretches the box-drawing */
    line-height: 1.1;
    color: #0f0;
    font-size: clamp(4px, 1.6vw, 16px);
  }

  .ascii-gone    { color: transparent; }
  .ascii-hot     { color: #dfd; text-shadow: 0 0 8px #0f0; }
  .ascii-cool    { color: #6a6; }
  .ascii-settled { color: #0f0; }

  .progress-container {
    width: 80%;
    max-width: 400px;
    height: 20px;
    background-color: #111;
    border: 2px solid #0f0;
    margin-bottom: 15px;
    position: relative;
    overflow: hidden;
  }
  
  .progress-bar {
    height: 100%;
    background-color: #0f0;
    transition: width 0.2s ease;
    box-shadow: 0 0 10px #0f0;
  }
  
  .loading-text {
    font-size: 14px;
    color: #0f0;
    text-shadow: 0 0 5px #0f0;
    margin-bottom: 30px;
  }
  
  .loading-screen .skip-prompt {
    position: absolute;
    bottom: 20px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 14px;
    opacity: 0.7;
  }
  
  /* App show/hide animations */
  .pixlnauts-app {
    opacity: 0;
    transform: translateY(20px);
    transition: opacity 0.5s ease, transform 0.5s ease;
  }
  
  .pixlnauts-app.show {
    opacity: 1;
    transform: translateY(0);
  }
  
  /* Tabs section animations */
  .tabs-section {
    max-height: 6969px;
    overflow: hidden;
    transition: max-height 0.5s ease-in-out;
  }
  
  .tabs-section.closed {
    max-height: 0;
  }
  
  .socials p {
    line-height: 1.6;
    margin-bottom: 20px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
  }

  .video-container {
    position: relative;
    width: 100%;
    padding-bottom: 50%;
    margin-bottom: 30px;
    border: 4px solid #0f0;
    box-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
    overflow: hidden;
  }

  .video-container iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }

  .social-links {
    display: flex;
    flex-direction: row;
    justify-content: center;
    align-items: center;
    gap: 20px;
    margin-top: 30px;
  }

  .beebo-customizer p {
    line-height: 1.6;
    margin-bottom: 20px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
  }

  .beebo-links {
    display: flex;
    justify-content: center;
    margin-top: 30px;
  }

  .support-us p {
    line-height: 1.6;
    margin-bottom: 20px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
  }

  .support-links {
    display: flex;
    flex-direction: row;
    justify-content: center;
    align-items: center;
    gap: 20px;
    margin-top: 30px;
  }

  .games p {
    line-height: 1.6;
    margin-bottom: 20px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
  }

  .games-links {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    margin-top: 30px;
  }
  
  /* Quirkiest App tab styles */
  .quirkiest-app p {
    line-height: 1.6;
    margin-bottom: 15px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
    color: #0f0;
  }
  
  .app-description {
    margin-bottom: 20px;
  }
  
  .app-download {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 15px;
    margin-top: 30px;
  }
  
  .app-download .pixel-button {
    position: relative;
    overflow: hidden;
  }

  /* GET FROM PLAY STORE: eight looks, one every 5 s, pure CSS (5.9) */
  .cyc{position:relative;display:inline-block;text-decoration:none;font-family:'PixelFont',monospace;line-height:1.4;-webkit-tap-highlight-color:transparent}
  .cyc:focus-visible{outline:3px dashed #ff5;outline-offset:6px}
  .cyc-stage{position:relative;display:grid;place-items:center}
  .cyc-layer{grid-area:1/1;display:block;transform-origin:50% 50%;opacity:0;visibility:hidden;animation:cyc-show 80s steps(1,end) infinite}
  .cyc-1{animation-delay:0s}
  .cyc-5{animation-delay:-70s}
  .cyc-2{animation-delay:-60s}
  .cyc-8{animation-delay:-50s}
  .cyc-3{animation-delay:-40s}
  .cyc-6{animation-delay:-30s}
  .cyc-4{animation-delay:-20s}
  .cyc-7{animation-delay:-10s}
  .cyc-sweep{position:absolute;left:50%;top:50%;width:360px;height:100px;margin:-50px 0 0 -180px;overflow:hidden;pointer-events:none}
  .cyc-sweep::before{content:'';position:absolute;left:0;right:0;top:0;height:28px;background:linear-gradient(rgba(0,255,0,0),rgba(0,255,0,.2),rgba(0,255,0,0));transform:translateY(110px);animation:cyc-sweep 10s linear infinite}
  @keyframes cyc-show{0%{opacity:.35;visibility:visible;transform:translateX(-2px)}.125%{opacity:.8;transform:translateX(1px)}.25%{opacity:.45;transform:translateX(0)}.375%{opacity:1;transform:translateX(0)}12.25%{opacity:1;visibility:visible;transform:translateX(0)}12.375%{opacity:.5;transform:translateX(2px)}12.5%{opacity:.8;transform:translateX(-1px)}12.625%{opacity:0;visibility:hidden;transform:translateX(0)}100%{opacity:0;visibility:hidden;transform:translateX(0)}}
  @keyframes cyc-sweep{0%{transform:translateY(-28px)}4%,100%{transform:translateY(110px)}}

  .arc{position:relative;display:inline-block;padding:0 6px 6px 0}
  .arc-glow{position:absolute;left:-44px;right:-50px;top:-30px;bottom:-40px;background:radial-gradient(closest-side,rgba(0,255,0,.55),rgba(0,255,0,.15) 60%,rgba(0,255,0,0));pointer-events:none;animation:arc-glow 2.6s ease-in-out infinite}
  .arc-depth{position:absolute;left:6px;top:6px;right:0;bottom:0;background:#063;clip-path:polygon(0 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%)}
  .arc-hop{position:relative;display:block;animation:arc-hop 2.6s steps(1,end) infinite}
  .arc-face{position:relative;display:flex;align-items:center;gap:12px;padding:15px 30px;background:#0f0;overflow:hidden;clip-path:polygon(0 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%);transition:transform .12s steps(2,end)}
  .arc-face::before{content:'';position:absolute;left:0;right:0;top:0;height:4px;background:#cfc}
  .arc-face::after{content:'';position:absolute;left:0;top:4px;bottom:0;width:4px;background:#8f8}
  .arc-shine{position:absolute;top:-8px;bottom:-8px;left:0;width:60px;background:linear-gradient(90deg,rgba(255,255,255,0) 0 15%,rgba(255,255,255,.9) 15% 50%,rgba(255,255,255,0) 50% 64%,rgba(255,255,255,.9) 64% 78%,rgba(255,255,255,0) 78%);transform:translateX(-120px) skewX(-20deg);animation:arc-shine 2.6s linear infinite;pointer-events:none}
  .arc-tri{position:relative;width:10px;height:14px;background:#000;clip-path:polygon(0 0,100% 50%,0 100%);flex-shrink:0}
  .arc-label{position:relative;color:#000;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap}
  .arc-spark{position:absolute;width:2px;height:2px;background:#fff;box-shadow:2px 0 #fff,-2px 0 #fff,0 2px #fff,0 -2px #fff,4px 0 #0f0,-4px 0 #0f0,0 4px #0f0,0 -4px #0f0;opacity:0;pointer-events:none;animation:arc-spark 2.6s steps(3,end) infinite}
  .arc-spark-1{left:-14px;top:-12px}
  .arc-spark-2{right:-8px;top:-16px;animation-delay:.65s}
  .arc-spark-3{right:-16px;bottom:-4px;animation-delay:1.3s}
  .arc-spark-4{left:-10px;bottom:-14px;animation-delay:1.95s}
  .cyc:hover .arc-face{transform:translate(-2px,-3px)}
  .cyc:active .arc-face{transform:translate(6px,6px)}
  @keyframes arc-glow{0%,100%{opacity:.35;transform:scale(.92)}50%{opacity:.9;transform:scale(1.06)}}
  @keyframes arc-hop{0%{transform:translateY(0)}6%{transform:translateY(-6px)}10%{transform:translateY(-3px)}14%{transform:translateY(0)}100%{transform:translateY(0)}}
  @keyframes arc-shine{0%,38%{transform:translateX(-120px) skewX(-20deg)}66%,100%{transform:translateX(400px) skewX(-20deg)}}
  @keyframes arc-spark{0%{opacity:0;transform:scale(0)}8%{opacity:1;transform:scale(1)}18%{opacity:0;transform:scale(0)}100%{opacity:0;transform:scale(0)}}

  .crt{position:relative;display:inline-block}
  .crt-glow{position:absolute;left:-50px;right:-50px;top:-30px;bottom:-36px;background:radial-gradient(closest-side,rgba(0,255,0,.45),rgba(0,255,0,0));pointer-events:none;animation:crt-pulse 3.2s ease-in-out infinite}
  .crt-frame{position:relative;display:block;padding:14px 30px;background:#010;border:3px solid #0f0;box-shadow:0 0 0 3px #041,0 0 16px 2px rgba(0,255,0,.75),inset 0 0 18px rgba(0,255,0,.45);overflow:hidden;animation:crt-flicker 4.2s steps(1,end) infinite;transition:transform .12s steps(2,end),background-color .12s steps(2,end)}
  .crt-label{position:relative;display:block;color:#eaffea;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap;text-shadow:0 0 1px #fff,0 0 5px #0f0,0 0 10px #0f0,0 0 20px #0c0}
  .crt-label::before,.crt-label::after{content:attr(data-text);position:absolute;left:0;top:0;opacity:0;text-shadow:none;animation:crt-glitch-a 3.6s steps(1,end) infinite}
  .crt-label::before{color:#f0f}
  .crt-label::after{color:#0ff;animation-name:crt-glitch-b}
  .crt-scan{position:absolute;left:0;right:0;top:0;bottom:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.45) 0 1px,rgba(0,0,0,0) 1px 3px);pointer-events:none}
  .crt-roll{position:absolute;left:0;right:0;top:0;height:40%;background:linear-gradient(rgba(0,255,0,0),rgba(0,255,0,.25),rgba(0,255,0,0));transform:translateY(-100%);animation:crt-roll 2.8s linear infinite;pointer-events:none}
  .cyc:hover .crt-frame{background:#031;transform:translate(-1px,-2px)}
  .cyc:active .crt-frame{transform:translate(2px,2px)}
  @keyframes crt-pulse{0%,100%{opacity:.45}50%{opacity:.95}}
  @keyframes crt-flicker{0%{opacity:1}31%{opacity:.55}32%{opacity:1}34%{opacity:.7}35%{opacity:1}78%{opacity:.8}79%{opacity:1}100%{opacity:1}}
  @keyframes crt-glitch-a{0%{opacity:0;transform:translate(0,0)}86%{opacity:.85;transform:translate(-3px,0)}89%{opacity:.85;transform:translate(2px,-1px)}92%{opacity:0;transform:translate(0,0)}100%{opacity:0;transform:translate(0,0)}}
  @keyframes crt-glitch-b{0%{opacity:0;transform:translate(0,0)}86%{opacity:.85;transform:translate(3px,0)}89%{opacity:.85;transform:translate(-2px,1px)}92%{opacity:0;transform:translate(0,0)}100%{opacity:0;transform:translate(0,0)}}
  @keyframes crt-roll{from{transform:translateY(-100%)}to{transform:translateY(260%)}}

  .syn{position:relative;display:inline-flex;flex-direction:column;align-items:center;padding:72px 80px 7px}
  .syn-sky{position:absolute;left:0;right:0;top:0;bottom:0;overflow:hidden;pointer-events:none;-webkit-mask-image:radial-gradient(ellipse 60% 75% at 50% 58%,#000 55%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(ellipse 60% 75% at 50% 58%,#000 55%,rgba(0,0,0,0) 100%)}
  .syn-sun{position:absolute;left:50%;top:6px;width:150px;height:150px;margin-left:-75px;border-radius:50%;overflow:hidden;background:linear-gradient(#ff5,#bf5 40%,#0f0 75%);box-shadow:0 0 40px rgba(255,255,85,.45);animation:syn-sun 3s ease-in-out infinite}
  .syn-sun::after{content:'';position:absolute;left:0;right:0;top:calc(22% - 12px);bottom:0;background:repeating-linear-gradient(to bottom,rgba(0,0,0,0) 0 8px,#000 8px 12px);animation:syn-bars 1.2s linear infinite}
  .syn-floor{position:absolute;left:-30%;right:-30%;top:65%;bottom:0;overflow:hidden;background:#000;perspective:160px;perspective-origin:50% 0}
  .syn-floor::before{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:#0f0;box-shadow:0 0 10px #0f0;z-index:1}
  .syn-grid{position:absolute;left:0;right:0;top:0;height:160px;background-image:linear-gradient(rgba(0,255,0,.85) 2px,rgba(0,255,0,0) 2px),linear-gradient(90deg,rgba(0,255,0,.85) 2px,rgba(0,255,0,0) 2px);background-size:40px 40px;transform-origin:50% 0;transform:rotateX(64deg) translateY(-40px);animation:syn-grid .9s linear infinite}
  .syn-btn{position:relative;z-index:1;display:block;padding:14px 30px;background:#000;border:3px solid #0f0;box-shadow:0 0 0 3px #000,0 0 18px rgba(0,255,0,.8);transition:transform .15s steps(2,end)}
  .syn-label{display:block;color:#0f0;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap}
  @supports ((-webkit-background-clip:text) or (background-clip:text)){.syn-label{background-image:linear-gradient(100deg,rgba(255,255,255,0) 42%,#fff 50%,rgba(255,255,255,0) 58%),linear-gradient(180deg,#fff 0%,#dfffdf 40%,#0f0 52%,#7f7 72%,#0a5 100%);background-size:260% 100%,100% 100%;background-repeat:no-repeat;background-position:160% 0,0 0;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:syn-glint 3s ease-in-out infinite}}
  .syn-mirror{position:relative;z-index:1;display:block;margin-top:4px;transform:scaleY(-1);opacity:.45;-webkit-mask-image:linear-gradient(to top,#000 0%,rgba(0,0,0,0) 75%);mask-image:linear-gradient(to top,#000 0%,rgba(0,0,0,0) 75%);pointer-events:none}
  .syn-mirror .syn-btn{box-shadow:none}
  .cyc:hover .syn>.syn-btn{transform:translateY(-3px)}
  .cyc:active .syn>.syn-btn{transform:translateY(2px)}
  @keyframes syn-grid{from{transform:rotateX(64deg) translateY(-40px)}to{transform:rotateX(64deg) translateY(0)}}
  @keyframes syn-bars{from{transform:translateY(0)}to{transform:translateY(12px)}}
  @keyframes syn-sun{0%,100%{opacity:.85}50%{opacity:1}}
  @keyframes syn-glint{0%,50%{background-position:160% 0,0 0}80%,100%{background-position:-60% 0,0 0}}

  .holo{position:relative;display:inline-block;perspective:700px}
  .holo-glow{position:absolute;left:-50px;right:-50px;top:-30px;bottom:-40px;background:radial-gradient(closest-side,rgba(0,255,0,.5),rgba(0,255,0,0));pointer-events:none;animation:holo-glow 5s ease-in-out infinite}
  .holo-card{position:relative;display:block;transform-style:preserve-3d;animation:holo-tilt 5s ease-in-out infinite}
  .holo-plate{position:absolute;left:0;top:0;right:0;bottom:0}
  .holo-plate-1{background:#0c4;transform:translateZ(-4px)}
  .holo-plate-2{background:#096;transform:translateZ(-8px)}
  .holo-plate-3{background:#063;transform:translateZ(-12px)}
  .holo-face{position:relative;display:block;padding:15px 30px;background:#0f0;overflow:hidden}
  .holo-ghost{visibility:hidden;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap}
  .holo-foil{position:absolute;left:-60%;top:0;bottom:0;width:220%;background:linear-gradient(110deg,rgba(255,255,85,0) 30%,rgba(255,255,85,.6) 40%,rgba(255,255,255,.95) 46%,rgba(85,255,255,.45) 52%,rgba(255,255,85,0) 62%);transform:translateX(-30%);animation:holo-foil 5s ease-in-out infinite;pointer-events:none}
  .holo-label{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;color:#000;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap;text-shadow:2px 2px 0 rgba(0,90,40,.55);transform:translateZ(16px);pointer-events:none}
  .cyc:active .holo-face{background:#0c0}
  @keyframes holo-tilt{0%,100%{transform:rotateX(16deg) rotateY(-24deg)}50%{transform:rotateX(-12deg) rotateY(24deg)}}
  @keyframes holo-foil{0%,100%{transform:translateX(-30%)}50%{transform:translateX(18%)}}
  @keyframes holo-glow{0%,100%{opacity:.4;transform:translateX(-14px)}50%{opacity:.9;transform:translateX(14px)}}

  .mq{position:relative;display:inline-block}
  .mq-glow{position:absolute;left:-46px;right:-46px;top:-32px;bottom:-38px;background:radial-gradient(closest-side,rgba(255,255,85,.35),rgba(255,200,0,.12) 60%,rgba(255,255,85,0));pointer-events:none;animation:mq-glow 1.8s ease-in-out infinite}
  .mq-frame{position:relative;display:block;padding:12px;background:#1c1400;box-shadow:0 0 0 2px #ff5,0 0 0 5px #1c1400,0 0 0 7px #a80}
  .mq-bulbs{position:absolute;pointer-events:none;background-image:radial-gradient(circle,#fffbe0 0 1.5px,#ff5 2px 3px,rgba(255,255,85,.35) 3.5px 5px,rgba(255,255,85,0) 5.5px);background-size:12px 12px}
  .mq-top{left:0;right:0;top:0;height:12px;background-repeat:repeat-x;animation:mq-right .45s steps(3,end) infinite}
  .mq-bottom{left:0;right:0;bottom:0;height:12px;background-repeat:repeat-x;animation:mq-left .45s steps(3,end) infinite}
  .mq-left{left:0;top:12px;bottom:12px;width:12px;background-repeat:repeat-y;animation:mq-up .45s steps(3,end) infinite}
  .mq-right{right:0;top:12px;bottom:12px;width:12px;background-repeat:repeat-y;animation:mq-down .45s steps(3,end) infinite}
  .mq-face{position:relative;display:block;padding:12px 26px;background:#0a0700;border:2px solid #a80;transition:transform .12s steps(2,end)}
  .mq-label{display:block;color:#fff6b0;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap;text-shadow:0 0 4px #ff5,0 0 10px #fa0,0 0 18px rgba(255,170,0,.6);animation:mq-flash 2.5s steps(1,end) infinite}
  .cyc:hover .mq-face{transform:translate(-1px,-2px)}
  .cyc:active .mq-face{transform:translate(1px,1px)}
  @keyframes mq-right{from{background-position:0 0}to{background-position:12px 0}}
  @keyframes mq-left{from{background-position:0 0}to{background-position:-12px 0}}
  @keyframes mq-down{from{background-position:0 0}to{background-position:0 12px}}
  @keyframes mq-up{from{background-position:0 0}to{background-position:0 -12px}}
  @keyframes mq-glow{0%,100%{opacity:.5}50%{opacity:1}}
  @keyframes mq-flash{0%{opacity:1}80%{opacity:.55}84%{opacity:1}88%{opacity:.55}92%{opacity:1}100%{opacity:1}}

  .tr{position:relative;display:inline-block}
  .tr-glow{position:absolute;left:-44px;right:-44px;top:-30px;bottom:-36px;background:radial-gradient(closest-side,rgba(0,255,0,.4),rgba(0,255,0,0));pointer-events:none;animation:tr-glow 2.5s ease-in-out infinite}
  .tr-box{position:relative;display:block;padding:14px 22px;background:#010;border:2px solid #0f0;box-shadow:0 0 12px rgba(0,255,0,.55),inset 0 0 12px rgba(0,255,0,.25);overflow:hidden;transition:transform .12s steps(2,end)}
  .tr-col{position:absolute;top:0;width:1ch;font-family:monospace;font-weight:bold;font-size:11px;line-height:11px;letter-spacing:0;color:#0f0;word-break:break-all;white-space:normal;opacity:.55;-webkit-mask-image:linear-gradient(rgba(0,0,0,0),#000);mask-image:linear-gradient(rgba(0,0,0,0),#000);transform:translateY(-100%);animation:tr-fall 2.4s linear infinite;pointer-events:none}
  .tr-c1{left:4%;animation-duration:2.1s;animation-delay:-.4s}
  .tr-c2{left:15%;animation-duration:2.9s;animation-delay:-1.7s}
  .tr-c3{left:27%;animation-duration:1.8s;animation-delay:-.9s}
  .tr-c4{left:40%;animation-duration:2.6s;animation-delay:-2.2s}
  .tr-c5{left:53%;animation-duration:2.2s;animation-delay:-1.1s}
  .tr-c6{left:66%;animation-duration:3s;animation-delay:-.2s}
  .tr-c7{left:78%;animation-duration:2s;animation-delay:-1.5s}
  .tr-c8{left:90%;animation-duration:2.7s;animation-delay:-2.5s}
  .tr-line{position:relative;display:flex;align-items:center;gap:8px;padding:2px 6px;background:rgba(0,0,0,.75)}
  .tr-prompt{color:#5f5;font-weight:bold;font-size:18px}
  .tr-type{position:relative;display:block}
  .tr-label{display:block;color:#0f0;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap;text-shadow:0 0 6px rgba(0,255,0,.7);clip-path:inset(0 100% 0 0);animation:tr-type 5s linear infinite}
  .tr-cursor{position:absolute;left:0;top:3px;bottom:3px;width:10px;background:#0f0;box-shadow:0 0 6px #0f0;font-family:'PixelFont',monospace;font-weight:bold;font-size:18px;letter-spacing:1px;animation:tr-move 5s linear infinite,tr-blink .5s steps(1,end) infinite}
  .cyc:hover .tr-box{transform:translate(-1px,-2px)}
  .cyc:active .tr-box{transform:translate(1px,1px)}
  @keyframes tr-fall{from{transform:translateY(-100%)}to{transform:translateY(90px)}}
  @keyframes tr-glow{0%,100%{opacity:.45}50%{opacity:.9}}
  @keyframes tr-type{0%{clip-path:inset(0 100% 0 0);animation-timing-function:steps(19,end)}32%,100%{clip-path:inset(0 0 0 0)}}
  @keyframes tr-move{0%{transform:translateX(0);animation-timing-function:steps(19,end)}32%,100%{transform:translateX(calc(19ch + 19px))}}
  @keyframes tr-blink{0%{opacity:1}50%{opacity:0}100%{opacity:0}}

  .vhs{position:relative;display:inline-block}
  .vhs-glow{position:absolute;left:-46px;right:-46px;top:-30px;bottom:-36px;background:radial-gradient(closest-side,rgba(0,255,0,.35),rgba(0,255,0,0));pointer-events:none;animation:vhs-glow 3s ease-in-out infinite}
  .vhs-screen{position:relative;display:block;padding:26px 36px 24px;background:#020a02;border:3px solid #0f0;box-shadow:0 0 0 3px #041,0 0 14px rgba(0,255,0,.5),inset 0 0 22px rgba(0,255,0,.22);overflow:hidden;animation:vhs-jitter 3.2s steps(1,end) infinite;transition:background-color .12s steps(2,end)}
  .vhs-osd{position:absolute;display:flex;align-items:center;gap:4px;color:#5f5;font-weight:bold;font-size:11px;line-height:1;letter-spacing:1px;text-shadow:0 0 4px rgba(0,255,0,.6);white-space:nowrap}
  .vhs-play{left:10px;top:7px}
  .vhs-sp{right:10px;top:7px}
  .vhs-time{left:10px;bottom:6px;gap:0}
  .vhs-tri{width:7px;height:9px;background:#5f5;clip-path:polygon(0 0,100% 50%,0 100%);animation:vhs-blink 1s steps(1,end) infinite}
  .vhs-digit{display:inline-block;width:1ch;height:1em;overflow:hidden;vertical-align:top}
  .vhs-strip{display:block;width:1ch;line-height:1em;word-break:break-all;white-space:normal}
  .vhs-ones{animation:vhs-ones 10s steps(10,end) infinite}
  .vhs-tens{animation:vhs-tens 60s steps(6,end) infinite}
  .vhs-label{position:relative;display:block;color:#eaffea;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap;text-shadow:-2px 0 rgba(255,40,120,.7),2px 0 rgba(40,200,255,.7),0 0 8px rgba(0,255,0,.6)}
  .vhs-track{position:absolute;left:0;right:0;top:0;height:12px;background:repeating-linear-gradient(90deg,rgba(190,255,190,.22) 0 2px,rgba(0,0,0,0) 2px 5px,rgba(0,255,0,.25) 5px 6px,rgba(0,0,0,0) 6px 11px);transform:translateY(-16px);animation:vhs-track 2.5s linear infinite;pointer-events:none}
  .cyc:hover .vhs-screen{background:#041204}
  @keyframes vhs-glow{0%,100%{opacity:.45}50%{opacity:.9}}
  @keyframes vhs-jitter{0%{transform:translateX(0)}40%{transform:translateX(2px)}41%{transform:translateX(-1px)}42%{transform:translateX(0)}86%{transform:translateX(-2px)}87%{transform:translateX(0)}100%{transform:translateX(0)}}
  @keyframes vhs-blink{0%{opacity:1}50%{opacity:.25}100%{opacity:.25}}
  @keyframes vhs-ones{from{transform:translateY(0)}to{transform:translateY(-10em)}}
  @keyframes vhs-tens{from{transform:translateY(0)}to{transform:translateY(-6em)}}
  @keyframes vhs-track{from{transform:translateY(-16px)}to{transform:translateY(110px)}}

  .orb{position:relative;display:inline-block}
  .orb-stars{position:absolute;left:-90px;right:-90px;top:-36px;bottom:-36px;pointer-events:none;background-image:radial-gradient(circle,#ff5 0 1px,rgba(255,255,85,0) 1.5px),radial-gradient(circle,#cfc 0 1px,rgba(204,255,204,0) 1.5px);background-size:53px 41px,37px 29px;background-position:7px 11px,23px 3px;animation:orb-twinkle 1.6s steps(1,end) infinite;-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 30%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 30%,rgba(0,0,0,0) 100%)}
  .orb-stars-b{background-size:47px 37px,31px 43px;background-position:19px 5px,3px 17px;animation-delay:-.8s}
  .orb-scene{position:relative;display:block;perspective:600px;transform-style:preserve-3d}
  .orb-btn{position:relative;display:block;padding:14px 30px;background:#000;border:3px solid #0f0;box-shadow:0 0 14px rgba(0,255,0,.6),inset 0 0 12px rgba(0,255,0,.25);transition:transform .12s steps(2,end)}
  .orb-label{display:block;color:#0f0;font-weight:bold;font-size:18px;letter-spacing:1px;white-space:nowrap;text-shadow:0 0 6px rgba(0,255,0,.7)}
  .orb-path{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(84deg) rotateZ(0deg);animation:orb-spin 6s linear infinite}
  .orb-moon{position:absolute;left:-15px;top:-15px;width:30px;height:30px;transform:translateX(190px) rotateZ(0deg) rotateX(-84deg);animation:orb-counter 6s linear infinite}
  .orb-halo{position:absolute;left:-12px;top:-12px;right:-12px;bottom:-12px;background:radial-gradient(closest-side,rgba(255,255,150,.45),rgba(255,255,150,0))}
  .orb-px{position:absolute;left:3px;top:3px;width:24px;height:24px;background:linear-gradient(#b8ae55,#b8ae55) 9px 6px/3px 3px no-repeat,linear-gradient(#b8ae55,#b8ae55) 15px 12px/6px 3px no-repeat,linear-gradient(#b8ae55,#b8ae55) 6px 15px/3px 3px no-repeat,linear-gradient(#b8ae55,#b8ae55) 15px 18px/3px 3px no-repeat,linear-gradient(#d8cf78,#d8cf78) 18px 3px/6px 21px no-repeat,#fff6b8;clip-path:polygon(25% 0,75% 0,75% 12.5%,87.5% 12.5%,87.5% 25%,100% 25%,100% 75%,87.5% 75%,87.5% 87.5%,75% 87.5%,75% 100%,25% 100%,25% 87.5%,12.5% 87.5%,12.5% 75%,0 75%,0 25%,12.5% 25%,12.5% 12.5%,25% 12.5%)}
  .cyc:hover .orb-btn{transform:translateY(-2px)}
  .cyc:active .orb-btn{transform:translateY(1px)}
  @keyframes orb-spin{from{transform:rotateX(84deg) rotateZ(0deg)}to{transform:rotateX(84deg) rotateZ(360deg)}}
  @keyframes orb-counter{from{transform:translateX(190px) rotateZ(0deg) rotateX(-84deg)}to{transform:translateX(190px) rotateZ(-360deg) rotateX(-84deg)}}
  @keyframes orb-twinkle{0%{opacity:1}50%{opacity:.35}100%{opacity:.35}}

  @media (max-width:360px){.cyc-stage{transform:scale(.88)}}

  @media (prefers-reduced-motion:reduce){
  .cyc-layer,.cyc-sweep::before,.arc-glow,.arc-hop,.arc-shine,.arc-spark,.crt-glow,.crt-frame,.crt-label::before,.crt-label::after,.crt-roll,.syn-sun,.syn-sun::after,.syn-grid,.syn-label,.holo-card,.holo-foil,.holo-glow,.mq-glow,.mq-bulbs,.mq-label,.tr-glow,.tr-col,.tr-cursor,.vhs-glow,.vhs-screen,.vhs-tri,.vhs-ones,.vhs-tens,.vhs-track,.orb-stars,.orb-path,.orb-moon{animation:none}
  .tr-label{animation:none;clip-path:none}
  .tr-cursor{transform:translateX(calc(19ch + 19px))}
  .cyc-1{opacity:1;visibility:visible}
  }
  
  /* Intro video: a thumbnail with our play button; the real YouTube player loads on tap */
  .video-facade{position:absolute;left:0;top:0;width:100%;height:100%;margin:0;padding:0;border:0;background:#000;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .video-facade-img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;image-rendering:auto;opacity:.75;transition:opacity .2s steps(2,end)}
  .video-facade::after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;z-index:1;pointer-events:none;background:repeating-linear-gradient(rgba(0,0,0,.28) 0 1px,rgba(0,0,0,0) 1px 3px)}
  .video-facade-play{position:absolute;left:50%;top:50%;z-index:2;width:76px;height:52px;margin:-26px 0 0 -38px;background:#0f0;box-shadow:5px 5px 0 #063;transition:transform .12s steps(2,end)}
  .video-facade-play::before{content:'';position:absolute;left:29px;top:14px;width:22px;height:24px;background:#000;clip-path:polygon(0 0,100% 50%,0 100%)}
  .video-facade:focus-visible{outline:3px dashed #ff5;outline-offset:-7px}
  .video-facade:focus-visible .video-facade-img{opacity:1}
  @media (hover:hover){.video-facade:hover .video-facade-img{opacity:1}.video-facade:hover .video-facade-play{transform:translate(-2px,-2px)}}
  .video-facade:active .video-facade-play{transform:translate(5px,5px);box-shadow:none}

  /* A closed tab is invisible, so freeze the Play Store button's animations
     instead of letting them run in the background (keeps phones smooth) */
  .tab.closed .cyc *,.tab.closed .cyc *::before,.tab.closed .cyc *::after{animation-play-state:paused !important}

  /* ===== FX BUTTONS: one unique look per button, pure CSS (6.0) ===== */
  .fx{position:relative;display:inline-block;max-width:100%;margin:0;padding:0 5px 5px 0;border:0;background:none;font-family:'PixelFont',monospace;line-height:1.35;text-align:center;text-decoration:none;vertical-align:middle;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .fx:focus-visible{outline:3px dashed #ff5;outline-offset:6px}
  .fx-depth{position:absolute;left:5px;top:5px;right:0;bottom:0;pointer-events:none}
  .fx-face{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;overflow:hidden;transition:transform .12s steps(2,end)}
  .fx-label{position:relative;z-index:2;display:block;font-weight:bold;font-size:18px;letter-spacing:1px}
  @media (hover:hover){.fx:hover .fx-face{transform:translate(-2px,-2px)}}
  .fx:active .fx-face{transform:translate(5px,5px)}
  .fx:disabled{cursor:not-allowed}
  .fx:disabled .fx-face{transform:none}

  /* READ WHITEPAPER: tractor-feed printer paper */
  .fx-paper .fx-depth{background:#063}
  .fx-paper .fx-face{padding:15px 52px;background:#f3fbec}
  .paper-feed{position:absolute;left:0;right:0;top:0;height:calc(100% + 144px);pointer-events:none;background:radial-gradient(circle at 50% 50%,#111 0 3px,rgba(17,17,17,0) 3.6px) 8px 0/12px 16px repeat-y,radial-gradient(circle at 50% 50%,#111 0 3px,rgba(17,17,17,0) 3.6px) right 8px top 0/12px 16px repeat-y,repeating-linear-gradient(#9fc790 0 4px,rgba(159,199,144,0) 4px 8px) 28px 0/2px 100% no-repeat,repeating-linear-gradient(#9fc790 0 4px,rgba(159,199,144,0) 4px 8px) right 28px top 0/2px 100% no-repeat,repeating-linear-gradient(#f3fbec 0 24px,#d2efc6 24px 48px);animation:paper-feed 3.6s steps(36,end) infinite}
  .paper-feed::before,.paper-feed::after{content:'';position:absolute;left:0;right:0;top:0;border-top:2px dashed #86b277}
  .paper-feed::after{top:144px}
  .fx-paper .fx-label{color:#000;text-shadow:1px 0 0 rgba(0,0,0,.3)}
  @media (hover:hover){.fx-paper:hover .paper-feed{animation-duration:1.2s}}
  @keyframes paper-feed{from{transform:translateY(0)}to{transform:translateY(-144px)}}

  /* DISCORD: chat bubble, someone is typing, new-message ping */
  .fx-chat .fx-depth{background:#2b2f8f}
  .fx-chat .fx-face{overflow:visible;padding:17px 26px;background:#5865f2}
  .chat-tail{position:absolute;left:16px;top:100%;width:15px;height:12px;background:#5865f2;clip-path:polygon(0 0,100% 0,100% 33%,67% 33%,67% 67%,33% 67%,33% 100%,0 100%)}
  .chat-dots{position:relative;z-index:2;display:flex;gap:4px;padding-top:6px}
  .chat-dots span{width:5px;height:5px;background:#fff;animation:chat-dot 1.2s steps(1,end) infinite}
  .chat-dots span:nth-child(2){animation-delay:.15s}
  .chat-dots span:nth-child(3){animation-delay:.3s}
  .chat-ping{position:absolute;right:-3px;top:-8px;z-index:3;min-width:18px;height:18px;padding:0 4px;background:#ed4245;color:#fff;font-weight:bold;font-size:11px;line-height:18px;box-shadow:0 0 0 2px #111;transform:scale(0);animation:chat-ping 4.8s steps(1,end) infinite;pointer-events:none}
  .fx-chat .fx-label{color:#fff}
  @keyframes chat-dot{0%{transform:translateY(0)}20%{transform:translateY(-4px)}40%,100%{transform:translateY(0)}}
  @keyframes chat-ping{0%,55%{transform:scale(0)}56%{transform:scale(1.4)}58%,92%{transform:scale(1)}93%,100%{transform:scale(0)}}

  /* TWITTER: a timeline you flick through (doomscroll on hover) */
  .fx-feed .fx-depth{background:#0b5f91}
  .fx-feed .fx-face{padding:17px 30px;background:#1da1f2}
  .feed-roll{position:absolute;left:0;right:0;top:0;height:calc(100% + 56px);pointer-events:none;opacity:.55;background:linear-gradient(rgba(255,255,255,0) 0 5px,#fff 5px 13px,rgba(255,255,255,0) 13px) 8px 0/8px 28px repeat-y,linear-gradient(rgba(255,255,255,0) 0 6px,#fff 6px 9px,rgba(255,255,255,0) 9px) 22px 0/58% 28px repeat-y,linear-gradient(rgba(255,255,255,0) 0 12px,#fff 12px 15px,rgba(255,255,255,0) 15px) 22px 0/34% 28px repeat-y,linear-gradient(rgba(0,40,80,0) 0 26px,rgba(0,40,80,.45) 26px 28px) 0 0/100% 28px repeat-y;animation:feed-flick 2.6s infinite}
  .fx-feed .fx-label{color:#000;text-shadow:2px 0 #1da1f2,-2px 0 #1da1f2,0 2px #1da1f2,0 -2px #1da1f2,2px 2px #1da1f2,-2px -2px #1da1f2,2px -2px #1da1f2,-2px 2px #1da1f2}
  @media (hover:hover){.fx-feed:hover .feed-roll{animation:feed-doom .45s linear infinite}}
  @keyframes feed-flick{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.9,.3,1)}30%,100%{transform:translateY(-56px)}}
  @keyframes feed-doom{from{transform:translateY(0)}to{transform:translateY(-56px)}}

  /* TELEGRAM: a telegraph that taps out T-E-L-E-G-R-A-M in real Morse code */
  .fx-morse .fx-depth{background:#0b4f72}
  .fx-morse .fx-face{padding:11px 26px 17px 42px;background:#071722;border:3px solid #2aabee}
  .morse-lamp{position:absolute;left:14px;top:50%;width:12px;height:12px;margin-top:-10px;background:#123447;box-shadow:0 0 0 2px #0b2433}
  .morse-lamp::after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;background:#9fe3ff;box-shadow:0 0 10px 3px rgba(42,171,238,.85);opacity:0;animation:morse-blink 7s steps(1,end) infinite}
  .morse-tape{position:absolute;left:0;right:0;bottom:3px;height:8px;overflow:hidden;background:#0c2535}
  .morse-tape::after{content:'';position:absolute;left:19px;top:0;bottom:0;width:2px;background:rgba(159,227,255,.55)}
  .morse-strip{position:absolute;left:0;top:0;bottom:0;width:calc(100% + 280px);background:linear-gradient(90deg,#2aabee 0px 12px,rgba(42,171,238,0) 12px 24px,#2aabee 24px 28px,rgba(42,171,238,0) 28px 40px,#2aabee 40px 44px,rgba(42,171,238,0) 44px 48px,#2aabee 48px 60px,rgba(42,171,238,0) 60px 64px,#2aabee 64px 68px,rgba(42,171,238,0) 68px 72px,#2aabee 72px 76px,rgba(42,171,238,0) 76px 88px,#2aabee 88px 92px,rgba(42,171,238,0) 92px 104px,#2aabee 104px 116px,rgba(42,171,238,0) 116px 120px,#2aabee 120px 132px,rgba(42,171,238,0) 132px 136px,#2aabee 136px 140px,rgba(42,171,238,0) 140px 152px,#2aabee 152px 156px,rgba(42,171,238,0) 156px 160px,#2aabee 160px 172px,rgba(42,171,238,0) 172px 176px,#2aabee 176px 180px,rgba(42,171,238,0) 180px 192px,#2aabee 192px 196px,rgba(42,171,238,0) 196px 200px,#2aabee 200px 212px,rgba(42,171,238,0) 212px 224px,#2aabee 224px 236px,rgba(42,171,238,0) 236px 240px,#2aabee 240px 252px,rgba(42,171,238,0) 252px 280px) 0 50%/280px 4px repeat-x;animation:morse-tape 7s linear infinite}
  .fx-morse .fx-label{color:#e8f8ff;text-shadow:0 0 6px rgba(42,171,238,.8)}
  @media (hover:hover){.fx-morse:hover .fx-face{border-color:#9fe3ff}}
  @keyframes morse-tape{from{transform:translateX(0)}to{transform:translateX(-280px)}}
  @keyframes morse-blink{0%{opacity:0}1.429%{opacity:1}2.857%{opacity:0}7.143%{opacity:1}8.571%{opacity:0}10%{opacity:1}14.286%{opacity:0}15.714%{opacity:1}17.143%{opacity:0}18.571%{opacity:1}20%{opacity:0}24.286%{opacity:1}25.714%{opacity:0}30%{opacity:1}34.286%{opacity:0}35.714%{opacity:1}40%{opacity:0}41.429%{opacity:1}42.857%{opacity:0}47.143%{opacity:1}48.571%{opacity:0}50%{opacity:1}54.286%{opacity:0}55.714%{opacity:1}57.143%{opacity:0}61.429%{opacity:1}62.857%{opacity:0}64.286%{opacity:1}68.571%{opacity:0}72.857%{opacity:1}77.143%{opacity:0}78.571%{opacity:1}82.857%{opacity:0}92.857%{opacity:1}97.143%{opacity:0}100%{opacity:0}}

  /* PROJECT: COSMOS: side-scrolling space shooter */
  .fx-shmup .fx-depth{background:#063}
  .fx-shmup .fx-face{padding:15px 46px;background:#02030a;border:3px solid #0f0}
  .shmup-stars{position:absolute;left:0;top:0;bottom:0;width:calc(100% + 64px);pointer-events:none;background:radial-gradient(circle,#fff 0 1px,rgba(255,255,255,0) 1.5px) 5px 7px/64px 36px,radial-gradient(circle,#9f9 0 1px,rgba(153,255,153,0) 1.5px) 37px 25px/64px 36px;animation:shmup-stars 1.6s linear infinite}
  .shmup-stars-b{width:calc(100% + 48px);opacity:.55;background:radial-gradient(circle,#ff5 0 1px,rgba(255,255,85,0) 1.5px) 13px 3px/48px 30px,radial-gradient(circle,#fff 0 1px,rgba(255,255,255,0) 1.5px) 31px 19px/48px 30px;animation:shmup-stars-b 3.2s linear infinite}
  .shmup-ship{position:absolute;z-index:1;left:10px;top:50%;width:2px;height:2px;margin-top:-7px;box-shadow:4px 0 #0f0,6px 0 #0f0,6px 2px #0f0,8px 2px #0f0,10px 2px #0f0,6px 4px #0f0,8px 4px #eaffea,10px 4px #eaffea,12px 4px #0f0,14px 4px #0f0,4px 6px #0f0,6px 6px #0f0,8px 6px #eaffea,10px 6px #eaffea,12px 6px #eaffea,14px 6px #0f0,16px 6px #0f0,18px 6px #0f0,6px 8px #0f0,8px 8px #eaffea,10px 8px #eaffea,12px 8px #0f0,14px 8px #0f0,6px 10px #0f0,8px 10px #0f0,10px 10px #0f0,4px 12px #0f0,6px 12px #0f0;animation:shmup-bob 1.2s steps(1,end) infinite}
  .shmup-ship::after{content:'';position:absolute;left:2px;top:6px;width:2px;height:2px;background:#ff5;box-shadow:-2px 0 #f80;animation:shmup-flame .2s steps(1,end) infinite}
  .shmup-shot{position:absolute;left:30px;right:6px;top:50%;height:2px;margin-top:-1px;pointer-events:none;animation:shmup-shot 1.4s linear infinite}
  .shmup-shot::before{content:'';position:absolute;left:0;top:0;width:10px;height:2px;background:#fff;box-shadow:0 0 4px #5f5}
  .shmup-boom{position:absolute;z-index:1;right:12px;top:50%;width:2px;height:2px;margin-top:-1px;background:#fff;box-shadow:0 -4px #ff5,0 4px #ff5,-4px 0 #ff5,4px 0 #ff5,-3px -3px #f80,3px 3px #f80,3px -3px #f80,-3px 3px #f80,0 -8px #f80,0 8px #f80,-8px 0 #f80,8px 0 #f80;opacity:0;animation:shmup-boom 1.4s steps(1,end) infinite}
  .fx-shmup .fx-label{padding:2px 8px;color:#ff5;background:#02030a;box-shadow:0 0 0 1px #063}
  @media (hover:hover){.fx-shmup:hover .shmup-shot,.fx-shmup:hover .shmup-boom{animation-duration:.7s}}
  @keyframes shmup-stars{to{transform:translateX(-64px)}}
  @keyframes shmup-stars-b{to{transform:translateX(-48px)}}
  @keyframes shmup-bob{0%{transform:translateY(0)}50%{transform:translateY(-2px)}}
  @keyframes shmup-flame{0%{opacity:1}50%{opacity:.3}}
  @keyframes shmup-shot{from{transform:translateX(0)}to{transform:translateX(100%)}}
  @keyframes shmup-boom{0%{opacity:1;transform:scale(1.2)}8%{opacity:1;transform:scale(1.6)}14%,88%{opacity:0;transform:scale(.4)}94%{opacity:1;transform:scale(.8)}}

  /* AIM TRAINER: targets pop up, the crosshair flicks to them; hover locks on */
  .fx-aim .fx-depth{background:#086}
  .fx-aim .fx-face{padding:17px 52px;background-color:#0f0;background-image:linear-gradient(rgba(0,90,0,.16) 1px,rgba(0,90,0,0) 1px),linear-gradient(90deg,rgba(0,90,0,.16) 1px,rgba(0,90,0,0) 1px);background-size:12px 12px}
  .aim-target{position:absolute;z-index:1;width:18px;height:18px;margin:-9px 0 0 -9px;pointer-events:none}
  .aim-target::before{content:'';position:absolute;left:0;top:0;width:18px;height:18px;background:#f33;box-shadow:inset 0 0 0 3px #f33,inset 0 0 0 6px #fff;transform:scale(0);animation:aim-pop 4.5s steps(1,end) infinite}
  .aim-target::after{content:'+100';position:absolute;left:50%;bottom:100%;width:30px;margin-left:-15px;color:#000;font-size:10px;font-weight:bold;line-height:1;text-align:center;opacity:0;animation:aim-score 4.5s steps(1,end) infinite}
  .aim-t1{left:9%;top:32%}
  .aim-t2{left:91%;top:68%}
  .aim-t3{left:90%;top:30%}
  .aim-t1::before{transform:scale(1)}
  .aim-t2::before,.aim-t2::after{animation-delay:-3s}
  .aim-t3::before,.aim-t3::after{animation-delay:-1.5s}
  .aim-cross{position:absolute;z-index:3;left:0;top:0;width:100%;height:100%;pointer-events:none;transform:translate(9%,32%);animation:aim-move 4.5s ease-in-out infinite}
  .aim-reticle{position:absolute;left:-11px;top:-11px;width:22px;height:22px;background:linear-gradient(#000,#000) 0 10px/7px 2px no-repeat,linear-gradient(#000,#000) 15px 10px/7px 2px no-repeat,linear-gradient(#000,#000) 10px 0/2px 7px no-repeat,linear-gradient(#000,#000) 10px 15px/2px 7px no-repeat,linear-gradient(#000,#000) 10px 10px/2px 2px no-repeat}
  .aim-lock{position:absolute;z-index:3;left:8px;right:8px;top:6px;bottom:6px;pointer-events:none;opacity:0;transform:scale(1.2);transition:transform .2s steps(3,end),opacity .2s steps(2,end);background:linear-gradient(#000,#000) 0 0/12px 3px no-repeat,linear-gradient(#000,#000) 0 0/3px 12px no-repeat,linear-gradient(#000,#000) 100% 0/12px 3px no-repeat,linear-gradient(#000,#000) 100% 0/3px 12px no-repeat,linear-gradient(#000,#000) 0 100%/12px 3px no-repeat,linear-gradient(#000,#000) 0 100%/3px 12px no-repeat,linear-gradient(#000,#000) 100% 100%/12px 3px no-repeat,linear-gradient(#000,#000) 100% 100%/3px 12px no-repeat}
  .fx-aim .fx-label{color:#000}
  @media (hover:hover){
  .fx-aim:hover .aim-lock{opacity:1;transform:scale(1)}
  .fx-aim:hover .aim-cross,.fx-aim:hover .aim-target{visibility:hidden}
  }
  .fx-aim:focus-visible .aim-lock{opacity:1;transform:scale(1)}
  @keyframes aim-pop{0%{transform:scale(0)}2%{transform:scale(.5)}4%{transform:scale(1)}16%{transform:scale(1.35);background:#fff}19%,100%{transform:scale(0)}}
  @keyframes aim-score{0%,16%{opacity:0;transform:translateY(0)}17%{opacity:1;transform:translateY(0)}20%{opacity:1;transform:translateY(-4px)}23%{opacity:1;transform:translateY(-8px)}26%,100%{opacity:0;transform:translateY(-10px)}}
  @keyframes aim-move{0%{transform:translate(12%,64%)}6%{transform:translate(15%,56%);animation-timing-function:cubic-bezier(.2,.9,.3,1)}13%,19%{transform:translate(9%,32%)}39.33%{transform:translate(14%,52%);animation-timing-function:cubic-bezier(.2,.9,.3,1)}46.33%,52.33%{transform:translate(91%,68%)}72.67%{transform:translate(87%,50%);animation-timing-function:cubic-bezier(.2,.9,.3,1)}79.67%,85.67%{transform:translate(90%,30%)}92%{transform:translate(88%,36%);animation-timing-function:cubic-bezier(.2,.9,.3,1)}96%,100%{transform:translate(12%,64%)}}

  /* LAUNCH B-b0 CUSTOMIZER: robot assembly line (conveyor + gears) */
  .fx-gear .fx-depth{background:#7a6a00}
  .fx-gear .fx-face{padding:21px 52px;background:#ff5}
  .gear-belt{position:absolute;left:0;right:0;height:7px;overflow:hidden;pointer-events:none}
  .gear-belt-top{top:0}
  .gear-belt-bottom{bottom:0}
  .gear-belt::before{content:'';position:absolute;left:0;top:0;bottom:0;width:calc(100% + 16px);background:linear-gradient(45deg,#111 25%,rgba(17,17,17,0) 25%,rgba(17,17,17,0) 50%,#111 50%,#111 75%,rgba(17,17,17,0) 75%) 0 0/16px 16px;animation:gear-belt .8s steps(4,end) infinite}
  .gear-belt-bottom::before{animation-direction:reverse}
  .gear{position:absolute;top:50%;width:18px;height:18px;margin-top:-9px;background:#222;animation:gear-spin 1.2s steps(6,end) infinite}
  .gear::before{content:'';position:absolute;left:0;top:0;width:18px;height:18px;background:#222;transform:rotate(45deg)}
  .gear::after{content:'';position:absolute;left:6px;top:6px;width:6px;height:6px;background:#ff5}
  .gear-l{left:16px}
  .gear-r{right:16px;animation-direction:reverse}
  .fx-gear .fx-label{color:#000}
  @media (hover:hover){.fx-gear:hover .gear{animation-duration:.4s}.fx-gear:hover .gear-belt::before{animation-duration:.3s}}
  @keyframes gear-belt{to{transform:translateX(-16px)}}
  @keyframes gear-spin{to{transform:rotate(90deg)}}

  /* INVITE B-b0: teleport beam, beaming the bot into your server */
  .fx-beam .fx-depth{background:#2b2f8f}
  .fx-beam .fx-face{padding:17px 30px;background:#5865f2}
  .beam-lines{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;background:repeating-linear-gradient(rgba(0,0,40,.18) 0 1px,rgba(0,0,40,0) 1px 3px)}
  .beam-sweep{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transform:translateX(-40px);animation:beam-sweep 3.6s infinite}
  .beam-sweep::before{content:'';position:absolute;left:0;top:0;bottom:0;width:16px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.45) 35%,rgba(255,255,255,.85) 50%,rgba(255,255,255,.45) 65%,rgba(255,255,255,0))}
  .beam-mote{position:absolute;bottom:3px;width:3px;height:3px;background:#fff;opacity:0;pointer-events:none;animation:beam-mote 2.4s steps(8,end) infinite}
  .beam-m1{left:12%;animation-delay:-.2s}
  .beam-m2{left:31%;animation-delay:-1.4s}
  .beam-m3{left:52%;animation-delay:-.7s}
  .beam-m4{left:71%;animation-delay:-1.9s}
  .beam-m5{left:88%;animation-delay:-1s}
  .fx-beam .fx-label{color:#fff;text-shadow:0 0 6px rgba(255,255,255,.45)}
  @media (hover:hover){.fx-beam:hover .beam-sweep{animation-duration:1.2s}}
  @keyframes beam-sweep{0%{transform:translateX(-40px)}45%,100%{transform:translateX(100%)}}
  @keyframes beam-mote{0%{opacity:0;transform:translateY(0)}10%{opacity:.9}100%{opacity:0;transform:translateY(-34px)}}

  /* PROJECT: MANGO: fruit sticker whose corner peels to show the source code */
  .fx-peel .fx-depth{background:#a85a00}
  .fx-peel .fx-face{padding:17px 36px;background:#ff8c00;box-shadow:inset 0 4px 0 #ffb04a,inset 0 -4px 0 #d97500}
  .peel{position:absolute;right:0;bottom:0;z-index:3;width:36px;height:36px;pointer-events:none;transform-origin:100% 100%;transform:scale(.3);transition:transform .25s steps(4,end);animation:peel-lift 5s steps(1,end) infinite}
  .peel::before{content:'</>';position:absolute;left:0;top:0;width:100%;height:100%;box-sizing:border-box;display:flex;align-items:flex-end;justify-content:flex-end;padding:0 3px 3px 0;background:#111;color:#0f0;font-family:monospace;font-size:10px;font-weight:bold;line-height:1;clip-path:polygon(100% 0,100% 100%,0 100%)}
  .peel::after{content:'';position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(135deg,#fff6e4 0%,#ffd596 55%,#e8a04a 100%);clip-path:polygon(0 0,100% 0,0 100%)}
  .fx-peel .fx-label{color:#000}
  @media (hover:hover){.fx-peel:hover .peel{animation:none;transform:scale(1)}}
  .fx-peel:focus-visible .peel{animation:none;transform:scale(1)}
  @keyframes peel-lift{0%,70%{transform:scale(.3)}72%{transform:scale(.42)}74%{transform:scale(.55)}86%{transform:scale(.42)}88%,100%{transform:scale(.3)}}

  /* JOIN WAITLIST: flip-phone screen (signal bars, battery, snap on press) */
  .fx-lcd{width:100%;max-width:300px}
  .fx-lcd .fx-depth{background:#1a1a1a}
  .fx-lcd .fx-face{padding:7px;background:#3a3a3a;box-shadow:inset 0 0 0 2px #555,inset 0 0 0 4px #2a2a2a}
  .lcd-screen{position:relative;display:block;width:100%;padding:18px 12px 12px;background:#b6d293;box-shadow:inset 3px 3px 0 rgba(0,0,0,.18);transition:background-color .12s steps(2,end)}
  .lcd-status{position:absolute;left:7px;right:9px;top:5px;height:8px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none}
  .lcd-bars{display:flex;align-items:flex-end;gap:2px;height:8px}
  .lcd-bars span{width:3px;background:#24331a;opacity:1}
  .lcd-bars span:nth-child(1){height:2px;animation:lcd-b1 2.4s steps(1,end) infinite}
  .lcd-bars span:nth-child(2){height:4px;animation:lcd-b2 2.4s steps(1,end) infinite}
  .lcd-bars span:nth-child(3){height:6px;animation:lcd-b3 2.4s steps(1,end) infinite}
  .lcd-bars span:nth-child(4){height:8px;animation:lcd-b4 2.4s steps(1,end) infinite}
  .lcd-batt{position:relative;width:15px;height:8px;border:1px solid #24331a;background:linear-gradient(90deg,#24331a 0 70%,rgba(36,51,26,0) 70%) 1px 1px/calc(100% - 2px) calc(100% - 2px) no-repeat}
  .lcd-batt::after{content:'';position:absolute;right:-3px;top:2px;width:2px;height:3px;background:#24331a}
  .fx-lcd .fx-label{color:#24331a;text-shadow:1px 1px 0 rgba(36,51,26,.2)}
  @media (hover:hover){.fx-lcd:hover:not(:disabled) .lcd-screen{background-color:#d3eeaa}}
  .fx-lcd:active:not(:disabled) .fx-face{transform:translate(5px,5px) scaleY(.92)}
  .fx-lcd:disabled .lcd-screen{background-color:#8fa37a}
  .fx-lcd:disabled .lcd-bars span{animation-duration:.8s}
  @keyframes lcd-b1{0%{opacity:.15}10%{opacity:1}85%,100%{opacity:.15}}
  @keyframes lcd-b2{0%{opacity:.15}25%{opacity:1}85%,100%{opacity:.15}}
  @keyframes lcd-b3{0%{opacity:.15}40%{opacity:1}85%,100%{opacity:.15}}
  @keyframes lcd-b4{0%{opacity:.15}55%{opacity:1}85%,100%{opacity:.15}}

  /* EMULATOR: a tiny PxP Flip snaps open, lights up, and snaps shut again */
  .fx-emu .fx-depth{background:#063}
  .fx-emu .fx-face{padding:12px 28px 12px 52px;background:#000 radial-gradient(circle,rgba(0,255,0,.22) 1px,rgba(0,255,0,0) 1.5px) 0 0/8px 8px;border:3px solid #0f0}
  .emu-phone{position:absolute;left:18px;top:50%;z-index:1;width:16px;height:32px;margin-top:-16px;pointer-events:none}
  .emu-lid{position:absolute;left:0;top:0;width:16px;height:15px;background:#555;box-shadow:inset 0 0 0 2px #777;transform-origin:50% 100%;animation:emu-lid 4.8s steps(1,end) infinite}
  .emu-screen{position:absolute;left:3px;top:3px;width:10px;height:8px;background:#0f0;box-shadow:0 0 6px rgba(0,255,0,.8);animation:emu-screen 4.8s steps(1,end) infinite}
  .emu-base{position:absolute;left:0;bottom:0;width:16px;height:15px;background:#555;box-shadow:inset 0 0 0 2px #777}
  .emu-base::before{content:'';position:absolute;left:3px;top:4px;width:2px;height:2px;background:#0f0;box-shadow:4px 0 #0f0,8px 0 #0f0,0 3px #0f0,4px 3px #0f0,8px 3px #0f0,0 6px #0f0,4px 6px #0f0,8px 6px #0f0;animation:emu-keys 4.8s steps(1,end) infinite}
  .emu-cover{position:absolute;left:0;bottom:0;width:16px;height:15px;background:#3a3a3a;box-shadow:inset 0 0 0 2px #666;transform-origin:50% 0;transform:scaleY(0);animation:emu-cover 4.8s steps(1,end) infinite}
  .emu-cover::before{content:'';position:absolute;left:5px;top:4px;width:6px;height:5px;background:#063}
  .fx-emu .fx-label{color:#0f0;text-shadow:0 0 6px rgba(0,255,0,.6);animation:emu-label 4.8s steps(1,end) infinite}
  @media (hover:hover){.fx-emu:hover .emu-lid,.fx-emu:hover .emu-screen,.fx-emu:hover .emu-cover,.fx-emu:hover .emu-base::before,.fx-emu:hover .fx-label{animation:none}}
  .fx-emu:focus-visible .emu-lid,.fx-emu:focus-visible .emu-screen,.fx-emu:focus-visible .emu-cover,.fx-emu:focus-visible .emu-base::before,.fx-emu:focus-visible .fx-label{animation:none}
  @keyframes emu-cover{0%{transform:scaleY(1)}6%{transform:scaleY(.5)}9%{transform:scaleY(0)}87%{transform:scaleY(.5)}90%,100%{transform:scaleY(1)}}
  @keyframes emu-lid{0%{transform:scaleY(0)}9%{transform:scaleY(.5)}12%{transform:scaleY(1)}84%{transform:scaleY(.5)}87%,100%{transform:scaleY(0)}}
  @keyframes emu-screen{0%{background:#041;box-shadow:none}15%{background:#cfc;box-shadow:0 0 10px #0f0}17%{background:#0f0;box-shadow:0 0 6px rgba(0,255,0,.8)}81%,100%{background:#041;box-shadow:none}}
  @keyframes emu-keys{0%{opacity:.25}15%{opacity:1}81%,100%{opacity:.25}}
  @keyframes emu-label{0%{text-shadow:0 0 6px rgba(0,255,0,.6)}15%{text-shadow:0 0 2px #fff,0 0 10px #0f0,0 0 22px #0f0}20%,100%{text-shadow:0 0 6px rgba(0,255,0,.6)}}

  /* CONNECT WALLET: two chain links snap together, current runs round the frame */
  .fx-link .fx-depth{background:#3d3600}
  .fx-link .fx-face{padding:3px;background:#1f1c00}
  .link-spin{position:absolute;left:50%;top:50%;width:160%;height:0;padding-bottom:160%;pointer-events:none;background:conic-gradient(rgba(255,255,85,0) 0deg,rgba(255,255,85,0) 110deg,#ff5 160deg,#fff 175deg,rgba(255,255,85,0) 180deg,rgba(0,255,0,0) 290deg,#0f0 340deg,#cfc 355deg,rgba(0,255,0,0) 360deg);transform:translate(-50%,-50%) rotate(0deg);animation:link-spin 3s steps(36,end) infinite}
  .link-panel{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:12px;width:100%;padding:13px 26px;background:#000;transition:background-color .12s steps(2,end)}
  .link-chain{position:relative;flex-shrink:0;width:30px;height:12px}
  .link-a,.link-b{position:absolute;top:0;width:18px;height:12px;border:3px solid #ff5;box-sizing:border-box}
  .link-a{left:0;animation:link-a 3.2s steps(1,end) infinite}
  .link-b{right:0;border-color:#0f0;animation:link-b 3.2s steps(1,end) infinite}
  .link-spark{position:absolute;left:50%;top:50%;width:2px;height:2px;margin:-1px 0 0 -1px;background:#fff;box-shadow:0 -5px #fff,0 5px #fff,-5px 0 #fff,5px 0 #fff,-3px -3px #ff5,3px 3px #ff5,3px -3px #ff5,-3px 3px #ff5;opacity:0;animation:link-spark 3.2s steps(1,end) infinite}
  .fx-link .fx-label{color:#ff5;text-shadow:0 0 6px rgba(255,255,85,.55)}
  @media (hover:hover){.fx-link:hover .link-panel{background-color:#141200}.fx-link:hover .link-a,.fx-link:hover .link-b{animation:none;transform:translateX(0)}}
  @keyframes link-spin{to{transform:translate(-50%,-50%) rotate(360deg)}}
  @keyframes link-a{0%{transform:translateX(-5px)}12%{transform:translateX(-3px)}22%,78%{transform:translateX(0)}86%{transform:translateX(-3px)}94%,100%{transform:translateX(-5px)}}
  @keyframes link-b{0%{transform:translateX(5px)}12%{transform:translateX(3px)}22%,78%{transform:translateX(0)}86%{transform:translateX(3px)}94%,100%{transform:translateX(5px)}}
  @keyframes link-spark{0%,21%{opacity:0;transform:scale(.5)}22%{opacity:1;transform:scale(1)}26%{opacity:1;transform:scale(1.6)}30%,100%{opacity:0;transform:scale(.5)}}

  /* RainbowKit's wrapper restyles every button inside it; let the FX button be itself */
  .rainbow-connect-wrapper button.fx{padding:0 5px 5px 0 !important;background:none !important;border:0 !important;box-shadow:none !important;clip-path:none !important;transform:none !important;transition:none !important}
  .rainbow-connect-wrapper button.fx:hover,.rainbow-connect-wrapper button.fx:active{background:none !important;box-shadow:none !important;transform:none !important}

  /* On phones, these buttons fill 80% of the row like the old ones did */
  @media (max-width:600px){.social-links .fx,.games-links .fx,.beebo-links .fx{width:80%}}

  /* A closed tab is invisible, so freeze its button animations instead of
     letting them run in the background (keeps phones smooth) */
  .tab.closed .fx *,.tab.closed .fx *::before,.tab.closed .fx *::after{animation-play-state:paused !important}

  @media (prefers-reduced-motion:reduce){
  .fx *,.fx *::before,.fx *::after{animation:none !important}
  .fx-face,.peel,.aim-lock{transition:none}
  }

  /* Footer styles */
  .footer {
    margin-top: 80px;
    padding-top: 40px;
    border-top: 4px solid #0f0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  
  .footer-logo {
    margin-bottom: 20px;
  }
  
  .secondary-logo {
    max-width: 240px;
    max-height: 240px;
    image-rendering: pixelated;
    filter: drop-shadow(0 0 8px rgba(0, 255, 0, 0.5));
  }
  
  .authentication-text {
    font-size: 18px;
    text-align: center;
    color: #0f0;
    padding: 10px 20px;
    border: 2px solid #0f0;
    background-color: rgba(0, 20, 0, 0.3);
    text-shadow: 0 0 5px rgba(0, 255, 0, 0.7);
    box-shadow: 0 0 10px rgba(0, 255, 0, 0.3);
    margin-bottom: 30px;
  }

  .secret-message {
    font-size: 12px;
    color: #444;
    text-align: center;
    max-width: 600px;
    margin-top: 20px;
    padding: 15px;
    line-height: 1.4;
  }

  /* Wallet donation styles */
  .wallet-donation {
    position: relative;
    background-color: #000;
    border: 4px solid #0f0;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.3);
    font-family: monospace;
    color: #0f0;
    margin: 20px 0;
  }

  .wallet-header {
    position: absolute;
    top: 20px;
    right: 20px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    font-size: 14px;
    font-family: monospace;
  }

  .wallet-info, .pol-info {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #0f0;
  }

  .wallet-address, .pol-balance {
    color: #0f0;
    font-weight: bold;
  }

  .disconnect-btn {
    background: none;
    border: none;
    color: #f55;
    cursor: pointer;
    font-family: monospace;
    font-size: 14px;
    padding: 2px 4px;
  }

  .disconnect-btn:hover {
    color: #f88;
    text-shadow: 0 0 5px rgba(255, 85, 85, 0.6);
  }

  .donation-panel {
    padding: 20px;
    padding-top: 80px;
  }

  .donation-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 20px;
    font-size: 18px;
    font-weight: bold;
  }

  .prompt {
    color: #0f0;
    font-weight: bold;
  }

  .donation-title {
    color: #0f0;
    font-weight: bold;
  }

  .target-address {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 20px;
    font-size: 14px;
    word-break: break-all;
  }

  .target-label {
    color: #0f0;
    font-weight: bold;
    white-space: nowrap;
  }

  .target-value {
    color: #0f0;
    font-family: monospace;
  }

  .amount-section {
    margin-bottom: 20px;
  }

  .amount-label {
    color: #0f0;
    font-weight: bold;
    margin-bottom: 10px;
    font-size: 16px;
  }

  .amount-input-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .amount-input {
    flex: 1;
    background-color: #111;
    border: 2px solid #0f0;
    color: #0f0;
    padding: 8px 12px;
    font-family: monospace;
    font-size: 16px;
    min-width: 0;
  }

  .amount-input:focus {
    outline: none;
    border-color: #5f5;
    box-shadow: 0 0 5px rgba(0, 255, 0, 0.5);
  }

  .max-btn {
    background-color: #0f0;
    color: #000;
    border: none;
    padding: 8px 16px;
    font-family: monospace;
    font-weight: bold;
    cursor: pointer;
    font-size: 14px;
  }

  .max-btn:hover {
    background-color: #5f5;
  }

  .preset-amounts {
    display: flex;
    gap: 15px;
    margin-bottom: 25px;
    justify-content: flex-start;
  }

  .preset-btn {
    background-color: #0f0;
    color: #000;
    border: none;
    padding: 8px 16px;
    font-family: monospace;
    font-weight: bold;
    cursor: pointer;
    font-size: 14px;
  }

  .preset-btn:hover {
    background-color: #5f5;
  }

  .donate-btn {
    width: 100%;
    background-color: #0f0;
    color: #000;
    border: none;
    padding: 15px 20px;
    font-family: monospace;
    font-weight: bold;
    cursor: pointer;
    font-size: 16px;
    margin-bottom: 15px;
    text-align: center;
  }

  .donate-btn:hover:not(:disabled) {
    background-color: #5f5;
  }

  .donate-btn:disabled {
    background-color: #555;
    color: #999;
    cursor: not-allowed;
  }

  .available-balance {
    color: #0f0;
    font-family: monospace;
    text-align: center;
    margin-bottom: 15px;
    font-size: 14px;
  }

  .transaction-hash {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    word-break: break-all;
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid #333;
  }

  .tx-label {
    color: #0f0;
    font-weight: bold;
    white-space: nowrap;
  }

  .tx-link {
    color: #0f0;
    text-decoration: underline;
    font-family: monospace;
  }

  .tx-link:hover {
    color: #5f5;
  }

  .wallet-connect {
    text-align: center;
    padding: 20px;
  }

  .wallet-connect-btn {
    margin-bottom: 20px;
  }

  .wallet-info-text {
    color: #0f0;
    font-size: 14px;
    line-height: 1.6;
  }

  .wallet-info-text p {
    margin: 0;
    text-shadow: 0 0 3px #0f03;
  }

  /* Global Dashboard Styles */
  .global-dashboard {
    margin: 40px 0;
    background-color: #0a0a0a;
    border: 4px solid #0f0;
    padding: 20px;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.3);
    position: relative;
  }

  .global-dashboard .dashboard-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
    font-size: 18px;
    font-weight: bold;
    flex-wrap: wrap;
    gap: 10px;
  }

  .global-dashboard .dashboard-title {
    color: #0f0;
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .global-dashboard .dashboard-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-bottom: 20px;
  }

  .global-dashboard .stats-panel {
    background-color: #111;
    border: 2px solid #333;
    padding: 15px;
    transition: all 0.3s ease;
    position: relative;
    overflow: hidden;
  }

  .global-dashboard .stats-panel:hover {
    border-color: #0f0;
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(0, 255, 0, 0.2);
  }

  /* Clickable panels */
  .global-dashboard .stats-panel.clickable {
    cursor: pointer;
  }

  .global-dashboard .stats-panel.clickable:hover {
    border-color: #5f5;
  }

  /* Highlighted state for auto-cycling */
  .global-dashboard .stats-panel.highlighted {
    border-color: #0f0 !important;
    background-color: #1a1a1a;
    transform: translateY(-3px);
    box-shadow: 0 6px 20px rgba(0, 255, 0, 0.4);
    animation: highlight-pulse 0.5s ease-in-out;
  }

  @keyframes highlight-pulse {
    0%, 100% { 
      box-shadow: 0 6px 20px rgba(0, 255, 0, 0.4);
    }
    50% { 
      box-shadow: 0 8px 25px rgba(0, 255, 0, 0.6);
      transform: translateY(-4px);
    }
  }

  /* Panel type styling */
  .global-dashboard .left-panel.global-stats {
    border-left: 4px solid #0f0;
  }

  .global-dashboard .left-panel.user-stats {
    border-left: 4px solid #ff5;
  }

  .global-dashboard .right-panel.price-panel {
    border-left: 4px solid #aa00ff;
  }

  .global-dashboard .right-panel.leaderboard-panel {
    border-left: 4px solid #fff;
  }

  .global-dashboard .stats-header {
    color: #0f0;
    font-weight: bold;
    font-size: 16px;
    margin-bottom: 15px;
    text-align: center;
    text-shadow: 0 0 5px rgba(0, 255, 0, 0.5);
  }

  .global-dashboard .stats-content {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .global-dashboard .stat-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5px 0;
    border-bottom: 1px solid #333;
    font-size: 14px;
    transition: all 0.2s ease;
  }

  .global-dashboard .stat-item:last-child {
    border-bottom: none;
  }

  .global-dashboard .stat-item:hover {
    background-color: rgba(0, 255, 0, 0.05);
    padding-left: 5px;
  }

  .global-dashboard .stat-label {
    color: #0f0;
    font-weight: bold;
  }

  .global-dashboard .stat-value {
    color: #fff;
    font-family: monospace;
  }

  .global-dashboard .carbon-impact .stat-value {
    color: #5f5;
    text-shadow: 0 0 3px rgba(95, 255, 95, 0.5);
  }

  .global-dashboard .price-highlight .stat-value {
    color: #ff5;
    font-weight: bold;
    text-shadow: 0 0 3px rgba(255, 255, 95, 0.5);
  }

  .global-dashboard .loading-stats {
    text-align: center;
    color: #0f0;
    font-style: italic;
    padding: 20px 0;
    animation: pulse 1.5s infinite;
  }

  .dashboard-footer {
    padding: 15px;
    border-top: 2px solid #333;
    margin-top: 10px;
    text-align: center;
  }

  .global-dashboard .leaderboard-item {
    background-color: #0a0a0a;
    border-left: 3px solid;
    padding-left: 8px;
    margin: 2px 0;
    transition: all 0.2s ease;
  }

  .global-dashboard .leaderboard-item:nth-child(1) {
    border-left-color: #ffd700; /* Gold */
  }

  .global-dashboard .leaderboard-item:nth-child(2) {
    border-left-color: #c0c0c0; /* Silver */
  }

  .global-dashboard .leaderboard-item:nth-child(3) {
    border-left-color: #cd7f32; /* Bronze */
  }

  .global-dashboard .leaderboard-item:hover {
    background-color: #151515;
    transform: translateX(3px);
  }

  .impact-message {
    font-size: 14px;
    color: #0f0;
    text-shadow: 0 0 3px rgba(0, 255, 0, 0.3);
  }

  /* Panel transition effects */
  .stats-panel {
    transition: all 0.3s cubic-bezier(0.4, 0.0, 0.2, 1);
  }

  .stats-panel .stats-content {
    transition: opacity 0.2s ease;
  }

  .stats-panel.highlighted .stats-content {
    opacity: 0.9;
  }

  /* Donation Milestones Styles */
  .donation-milestones {
    color: #0f0;
  }

  .donation-milestones p {
    line-height: 1.6;
    margin-bottom: 20px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
  }

  .milestones-header {
    margin-bottom: 30px;
    padding-bottom: 15px;
    border-bottom: 2px solid #333;
  }

  .current-progress {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 15px;
    padding: 10px;
    background-color: #0a0a0a;
    border: 2px solid #0f0;
  }

  .progress-label {
    font-weight: bold;
    color: #0f0;
  }

  .progress-value {
    font-family: monospace;
    font-weight: bold;
    color: #fff;
    font-size: 18px;
  }

  .milestones-list {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .milestone-item {
    padding: 15px;
    border: 2px solid #333;
    background-color: #0a0a0a;
    transition: all 0.3s ease;
  }

  .milestone-item.completed {
    border-color: #0f0;
    background-color: rgba(0, 50, 0, 0.3);
    color: #0f0;
  }

  .milestone-item.in-progress {
    border-color: #fff;
    background-color: rgba(50, 50, 50, 0.3);
    color: #fff;
  }

  .milestone-item.locked {
    border-color: #666;
    background-color: rgba(20, 20, 20, 0.3);
    color: #666;
  }

  .milestone-item.coming-soon {
    border-color: #888;
    background-color: rgba(30, 30, 30, 0.3);
    color: #888;
    border-style: dashed;
  }

  .milestone-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }

  .milestone-info {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .milestone-name {
    font-weight: bold;
    font-size: 18px;
  }

  .milestone-amount {
    font-family: monospace;
    font-size: 20px;
    opacity: 0.8;
  }

  .milestone-total {
    text-align: right;
  }

  .total-needed {
    font-family: monospace;
    font-size: 14px;
    opacity: 0.9;
  }

  .milestone-description {
    margin-bottom: 15px;
    font-size: 14px;
    opacity: 0.8;
    line-height: 1.4;
  }

  .milestone-progress {
    display: flex;
    align-items: center;
    gap: 15px;
  }

  .progress-bar-container {
    flex: 1;
    height: 20px;
    background-color: #111;
    border: 1px solid currentColor;
    position: relative;
    overflow: hidden;
  }

  .progress-bar-fill {
    height: 100%;
    background-color: currentColor;
    transition: width 0.5s ease;
    position: relative;
  }

  .milestone-item.completed .progress-bar-fill {
    background-color: #0f0;
  }

  .milestone-item.in-progress .progress-bar-fill {
    background-color: #fff;
  }

  .progress-text {
    font-family: monospace;
    font-weight: bold;
    min-width: 80px;
    text-align: right;
  }

  /* PxP Flip tab styles */
  .pxp-flip {
    color: #0f0;
  }

  .pxp-description {
    margin-bottom: 30px;
  }

  .pxp-description p {
    line-height: 1.6;
    margin-bottom: 15px;
    font-size: 16px;
    text-shadow: 0 0 3px #0f03;
    color: #0f0;
  }

  .pxp-tagline {
    margin-top: 25px;
    font-weight: bold;
    font-size: 18px;
    text-align: center;
    padding: 15px;
    border: 2px solid #0f0;
    background-color: rgba(0, 50, 0, 0.3);
    box-shadow: 0 0 10px rgba(0, 255, 0, 0.3);
  }

  .pxp-waitlist-section {
    margin: 40px 0;
    padding: 30px;
    border: 4px solid #0f0;
    background-color: rgba(0, 20, 0, 0.3);
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.3);
  }

  .pxp-waitlist-form {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
  }

  .pxp-form-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 15px;
    width: 100%;
    max-width: 500px;
  }

  .pxp-email-input {
    width: 100%;
    background-color: #111;
    border: 2px solid #0f0;
    color: #0f0;
    padding: 12px 15px;
    font-family: monospace;
    font-size: 16px;
    text-align: center;
    transition: all 0.3s ease;
  }

  .pxp-email-input:focus {
    outline: none;
    border-color: #5f5;
    box-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
  }

  .pxp-email-input::placeholder {
    color: #555;
    font-style: italic;
  }

  .pxp-email-input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .pxp-submit-btn {
    width: 100%;
    max-width: 300px;
    background-color: #fff !important;
    box-shadow: 4px 4px 0 #999 !important;
  }

  .pxp-submit-btn:hover:not(:disabled) {
    background-color: #eee !important;
    box-shadow: 2px 2px 0 #999 !important;
  }

  .pxp-submit-btn:active:not(:disabled) {
    box-shadow: none !important;
  }

  .pxp-submit-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    background-color: #555 !important;
    box-shadow: 4px 4px 0 #333 !important;
  }

  .pxp-status-message {
    padding: 10px 20px;
    border-radius: 0;
    font-family: monospace;
    font-size: 14px;
    text-align: center;
    animation: fadeIn 0.3s ease;
  }

  .pxp-status-message.success {
    color: #0f0;
    border: 2px solid #0f0;
    background-color: rgba(0, 50, 0, 0.5);
    text-shadow: 0 0 5px rgba(0, 255, 0, 0.7);
  }

  .pxp-status-message.error {
    color: #f55;
    border: 2px solid #f55;
    background-color: rgba(50, 0, 0, 0.5);
    text-shadow: 0 0 5px rgba(255, 85, 85, 0.7);
  }

  .pxp-learn-more {
    display: flex;
    justify-content: center;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 20px;
    margin-top: 30px;
  }

  /* On phones, LEARN MORE and EMULATOR stack, each 80% wide like the other tabs */
  @media (max-width: 600px) {
    .pxp-learn-more {
      flex-direction: column;
      align-items: center;
    }

    .pxp-learn-more .pixel-button,
    .pxp-learn-more .fx {
      width: 80%;
    }
  }

  .pxp-system-health {
    text-align: center;
    margin-bottom: 15px;
    font-family: monospace;
    font-size: 12px;
  }

  .health-indicator {
    display: inline-block;
    padding: 5px 10px;
    border-radius: 0;
    font-weight: bold;
  }

  .health-indicator.checking {
    color: #aaa;
  }

  .health-indicator.healthy {
    color: #0f0;
  }

  .health-indicator.down {
    color: #f55;
  }

  /* Mobile responsive for PxP Flip */
  @media (max-width: 768px) {
    .pxp-description p {
      font-size: 14px;
    }

    .pxp-tagline {
      font-size: 16px;
      padding: 12px;
    }

    .pxp-waitlist-section {
      padding: 20px;
      margin: 30px 0;
    }

    .pxp-email-input {
      font-size: 14px;
      padding: 10px 12px;
    }
  }

  /* ENHANCED B-b0 Customizer Styles */
  .customizer-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100svh;
    z-index: 10000;
    display: flex;
    justify-content: center;
    align-items: center;
    overflow: hidden;
    transition: background-color 0.8s ease-in-out;
  }

  /* Animation states */
  .customizer-overlay.fadeIn {
    background-color: rgba(0, 0, 0, 0.95);
    animation: fadeIn 0.8s ease-in-out forwards;
  }

  .customizer-overlay.horizontalLine .customizer-container {
    width: 0;
    height: 4px;
    background-color: #0f0;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.7);
    animation: horizontalGrow 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
  }

  @keyframes horizontalGrow {
    from { width: 0; }
    to { width: 100%; }
  }

  .customizer-overlay.verticalExpand .customizer-container {
    width: 100%;
    height: 100%;
    background-color: transparent;
    border: 4px solid #0f0;
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.7);
    transition: height 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .customizer-overlay.ready .customizer-container {
    width: 100%;
    height: 100%;
    background-color: rgba(0, 10, 0, 0.8);
    border: 4px solid #0f0;
    box-shadow: 0 0 30px rgba(0, 255, 0, 0.9);
    transition: all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  /* Closing animations */
  .customizer-overlay.verticalCollapse .customizer-container {
    width: 100%;
    height: 4px;
    background-color: #0f0;
    transition: height 0.45s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .customizer-overlay.horizontalCollapse .customizer-container {
    width: 0;
    height: 4px;
    background-color: #0f0;
    transition: width 0.45s cubic-bezier(0.4, 0, 0.2, 1), margin-right 0.45s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .customizer-overlay.fadeOut {
    background-color: rgba(0, 0, 0, 0);
  }

  /* Container styling */
  .customizer-container {
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    transition: all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .customizer-border {
    width: 100%;
    height: 100%;
    padding: 2px;
    clip-path: polygon(
      0 0, 
      100% 0, 
      100% calc(100% - 8px), 
      calc(100% - 8px) 100%, 
      0 100%
    );
  }

  .customizer-content {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    position: relative;
    background-color: #111;
    color: #0f0;
  }

  /* Iframe container */
  .customizer-iframe-container {
    flex: 1;
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
  }

  /* iframe styling.
    A viewport meta tag inside an iframe does nothing — for embedded
    documents the layout viewport IS the iframe's box. So instead of asking
    the customizer to lay out at 1000px, we give it a 1000px-wide box and
    scale that box down, which is what desktop mode does. The three vars are
    set by the fit effect in CustomizerView; the fallbacks reproduce the old
    behaviour if that never runs. */
  .customizer-iframe {
    width: var(--bb0-iframe-w, 100%);
    height: var(--bb0-iframe-h, 100%);
    transform: scale(var(--bb0-iframe-scale, 1));
    transform-origin: top left;
    border: none;
    display: block;
  }

  /* Return button styling */
  .customizer-return-button {
    position: absolute; /* pinned to the customizer box, not the screen, so Chrome's address bar can't push it out of view */
    bottom: 20px;
    left: 20px;
    z-index: 10001;
    border: 2px solid #000;
    box-shadow: 0 0 15px rgba(0, 255, 0, 0.7);
  }

  .customizer-return-button:hover {
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.9);
    transform: translate(2px, -2px);
  }

  .customizer-return-button:active {
    box-shadow: 0 0 25px rgba(0, 255, 0, 1);
    transform: translate(4px, 0);
  }

  /* Animation keyframes */
  @keyframes fadeIn {
    from { background-color: rgba(0, 0, 0, 0); }
    to { background-color: rgba(0, 0, 0, 0.95); }
  }

  /* Mobile notice styling */
  .mobile-notice {
    margin: 20px 0;
    padding: 15px;
    border: 2px dashed #ff5;
    background-color: rgba(50, 50, 0, 0.2);
    text-align: center;
  }

  .mobile-only-links {
    margin-top: 20px;
  }

  .secondary-links {
    margin-top: 15px;
  }

  /* Mobile responsiveness */
  @media (max-width: 768px) {
    .customizer-overlay.horizontalLine .customizer-container,
    .customizer-overlay.verticalExpand .customizer-container,
    .customizer-overlay.ready .customizer-container {
      width: 95vw;
    }
    
    .customizer-overlay.ready .customizer-container {
      height: 95svh;
    }
  }

  /* Mobile responsiveness for global dashboard */
  @media (max-width: 768px) {
    .global-dashboard .dashboard-header {
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 15px;
    }
      
    .global-dashboard .dashboard-grid {
      grid-template-columns: 1fr;
      gap: 15px;
    }
    
    .global-dashboard {
      margin: 30px 0;
      padding: 15px;
    }
    
    .global-dashboard .dashboard-header {
      font-size: 16px;
      margin-bottom: 15px;
    }
    
    .global-dashboard .stats-header {
      font-size: 14px;
      margin-bottom: 12px;
    }
    
    .global-dashboard .stat-item {
      font-size: 12px;
      padding: 4px 0;
    }
    
    .dashboard-footer {
      padding: 12px;
    }
    
    .impact-message {
      font-size: 12px;
    }

  }

  /* Mobile responsiveness for milestones */
  @media (max-width: 600px) {
    .milestone-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
    }

    .milestone-total {
      text-align: left;
    }

    .milestone-name {
      font-size: 16px;
    }

    .current-progress {
      flex-direction: column;
      gap: 8px;
      text-align: center;
    }

    .progress-value {
      font-size: 16px;
    }

    .milestone-progress {
      flex-direction: column;
      gap: 10px;
    }

    .progress-text {
      text-align: center;
      min-width: auto;
    }
  }

  @media (max-width: 600px) {
    .social-links {
      flex-direction: column;
      width: 100%;
    }
    
    .social-links .pixel-button {
      width: 80%;
    }
    
    .beebo-links {
      width: 100%;
    }
    
    .beebo-links .pixel-button {
      width: 80%;
    }

    .games-links {
      width: 100%;
    }
    
    .games-links .pixel-button {
      width: 80%;
    }

    .support-links {
      flex-direction: column;
      width: 100%;
    }
    
    .support-links .pixel-button {
      width: 80%;
    }
    
    .video-container {
      margin-bottom: 20px;
      border-width: 2px;
    }
    
    .pixlnauts-app {
      padding: 20px 10px 10px 10px;
    }
    
    .logo {
      font-size: 40px;
      padding: 10px 15px;
    }
    
    .logo-toggle-area {
      min-height: 100px;
    }
    
    .png-logo {
      max-width: 120px;
      max-height: 120px;
    }
    
    .tab-header, .tab-content {
      padding: 12px;
    }
    
    .introduction p {
      font-size: 14px;
    }
    
    .loading-logo {
      font-size: 28px;
    }
    
    .terminal {
      width: 95%;
      height: 90vh;
      height: 90svh;
      padding: 10px 8px;
      font-size: 12px;
    }
    
    .terminal-line {
      font-size: 12px;
      font-size: min(12px, calc(3.22vw - 0.68px)); /* narrow phones: the longest boot line still fits */
      margin-bottom: 8px;
    }
    
    .spinning-status, .status-text {
      margin-left: 5px;
    }
    
    .continue-prompt, .continue-prompt-empty {
      margin-top: 20px;
      font-size: 14px;
    }
    
    .games p {
      font-size: 14px;
    }
    
    .app-download .pixel-button {
      width: 80%;
    }
    
    /* Mobile quirkiest app styles */
    .quirkiest-app p {
      font-size: 14px;
    }
    
    /* Mobile wallet donation styles */
    .wallet-donation {
      margin: 15px 0;
    }
    
    .wallet-header {
      position: static;
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      align-items: center;
      padding: 15px;
      border-bottom: 2px solid #0f0;
      margin-bottom: 0;
    }
    
    .wallet-header .wallet-info,
    .wallet-header .pol-info {
      font-size: 12px;
    }
    
    .wallet-header .disconnect-btn {
      font-size: 12px;
    }
    
    .donation-panel {
      padding: 15px;
      padding-top: 15px;
    }
    
    .donation-header {
      font-size: 16px;
      margin-bottom: 15px;
    }
    
    .target-address {
      flex-direction: column;
      align-items: flex-start;
      gap: 5px;
      margin-bottom: 15px;
    }
    
    .amount-input-row {
      flex-direction: column;
      gap: 10px;
    }
    
    .amount-input {
      width: 100%;
      font-size: 14px;
    }
    
    .max-btn {
      width: 100%;
      padding: 10px;
    }
    
    .preset-amounts {
      justify-content: space-between;
      margin-bottom: 20px;
    }
    
    .preset-btn {
      flex: 1;
      margin: 0 5px;
    }
    
    .donate-btn {
      font-size: 14px;
      padding: 12px;
    }
    
    .transaction-hash {
      flex-direction: column;
      align-items: flex-start;
      gap: 5px;
    }
    
    /* Mobile footer styles */
    .footer {
      margin-top: 50px;
      padding-top: 30px;
    }
    
    .secondary-logo {
      max-width: 200px;
      max-height: 200px;
    }
    
    .authentication-text {
      font-size: 14px;
      padding: 8px 16px;
    }
    
    /* Improve tab transition on mobile */
    .tab-content-wrapper {
      transition: grid-template-rows 0.4s ease-in-out;
    }
    
    /* Add some extra space at the bottom of tab content on mobile */
    .tab-content {
      padding-bottom: 20px;
    }
  }

  /* Donation history button + overlay */
  .history-open-btn {
    display: block;
    width: 100%;
    margin-top: 12px;
    background: none;
    border: 2px solid #0f0;
    color: #0f0;
    font-family: monospace;
    font-weight: bold;
    font-size: 14px;
    padding: 10px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .history-open-btn:hover {
    background-color: rgba(0, 255, 0, 0.1);
    box-shadow: 0 0 10px rgba(0, 255, 0, 0.4);
  }

  .history-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.92);
    z-index: 10000;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 20px;
    animation: fadeIn 0.3s ease;
  }

  .history-modal {
    width: 90%;
    max-width: 600px;
    max-height: 85vh;
    background-color: #000;
    border: 4px solid #0f0;
    box-shadow: 0 0 30px rgba(0, 255, 0, 0.5);
    padding: 20px;
    display: flex;
    flex-direction: column;
    font-family: monospace;
    color: #0f0;
  }

  .history-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    padding-bottom: 10px;
    border-bottom: 2px solid #0f0;
  }

  .history-title {
    font-weight: bold;
    font-size: 16px;
  }

  .history-close-btn {
    background: none;
    border: none;
    color: #f55;
    font-family: monospace;
    font-size: 14px;
    cursor: pointer;
  }

  .history-close-btn:hover {
    color: #f88;
    text-shadow: 0 0 5px rgba(255, 85, 85, 0.6);
  }

  .history-wallet {
    font-size: 12px;
    opacity: 0.8;
    margin-bottom: 15px;
    word-break: break-all;
  }

  .history-empty {
    text-align: center;
    padding: 40px 0;
    opacity: 0.7;
  }

  .history-list {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .history-row {
    border: 1px solid #333;
    border-left: 3px solid #0f0;
    padding: 10px 12px;
    background-color: #0a0a0a;
  }

  .history-row.pending {
    border-left-color: #ff5;
    background-color: rgba(40, 40, 0, 0.2);
  }

  .history-row-top,
  .history-row-bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }

  .history-row-top {
    margin-bottom: 6px;
  }

  .history-date {
    color: #0f0;
    font-weight: bold;
    font-size: 13px;
  }

  .history-amount {
    color: #fff;
    font-size: 14px;
  }

  .history-usd {
    color: #5f5;
    font-size: 13px;
  }

  .history-pending-tag {
    margin-top: 6px;
    font-size: 11px;
    color: #ff5;
    opacity: 0.9;
  }

  .history-pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 15px;
    margin-top: 15px;
    padding-top: 15px;
    border-top: 2px solid #333;
  }

  .page-btn {
    background: none;
    border: 2px solid #0f0;
    color: #0f0;
    font-family: monospace;
    font-weight: bold;
    font-size: 13px;
    padding: 6px 12px;
    cursor: pointer;
  }

  .page-btn:hover:not(:disabled) {
    background-color: rgba(0, 255, 0, 0.1);
  }

  .page-btn:disabled {
    border-color: #444;
    color: #444;
    cursor: not-allowed;
  }

  .page-indicator {
    font-size: 13px;
  }

  /* Receive-POL QR (direct donation, no wallet connect) */
  .pol-qr {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    margin-bottom: 30px;
    padding: 25px 20px;
    border: 4px solid #0f0;
    background-color: rgba(0, 20, 0, 0.3);
    box-shadow: 0 0 20px rgba(0, 255, 0, 0.3);
  }

  .pol-qr-title {
    color: #aa00ff;
    font-weight: bold;
    font-size: 18px;
    font-family: monospace;
    letter-spacing: 1px;
    text-shadow: 0 0 5px rgba(170, 0, 255, 0.5);
  }

  .pol-qr-frame {
    background-color: #000;
    padding: 12px;
    border: 2px solid #0f0;
    display: flex;
    justify-content: center;
    align-items: center;
    min-width: 284px;
    min-height: 284px;
  }

  .pol-qr-canvas {
    display: block;
  }

  .pol-qr-fallback {
    color: #0f0;
    font-family: monospace;
    font-weight: bold;
    width: 260px;
    height: 260px;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .pol-qr-warning {
    text-align: center;
    padding: 12px 14px;
    border: 2px solid #f55;
    background-color: rgba(50, 0, 0, 0.4);
    max-width: 380px;
  }

  .pol-qr-warning-main {
    color: #f55;
    font-weight: bold;
    font-family: monospace;
    font-size: 15px;
    letter-spacing: 1px;
    text-shadow: 0 0 5px rgba(255, 85, 85, 0.6);
    margin-bottom: 8px;
  }

  .pol-qr-warning-sub {
    color: #f88;
    font-family: monospace;
    font-size: 12px;
    line-height: 1.5;
  }

  @media (max-width: 600px) {
    .pol-qr-frame {
      min-width: 0;
      min-height: 0;
      width: 100%;
    }

    .pol-qr-canvas {
      width: 100% !important;
      height: auto !important;
      max-width: 260px;
    }
  }
`;

// Add the styles to the document
const StyleSheet = () => {
  return <style>{styles}</style>;
};

// ---- Donations data layer: one fetch of /api/donations, shared app-wide ----
const DonationsContext = createContext({ data: null, loading: true, error: null, refetch: () => {} });
const useDonations = () => useContext(DonationsContext);

// Rich sample data for local UI work (npm start can't run the api/ function). Shape matches /api/donations.
const MOCK_DONATIONS = {
  updatedAt: Date.now(),
  polPriceNow: 0.077,
  totals: { count: 5, totalPOL: 195, totalUsd: 47.35, trees: 47, co2MetricTons: 0.987 },
  topDonors: [
    { address: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', amountPOL: 100 },
    { address: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', amountPOL: 62 },
    { address: '0xcccccccccccccccccccccccccccccccccccccccc', amountPOL: 33 },
  ],
  donations: [
    { hash: '0xmock1', from: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', date: '2025-08-01T10:00:00.000Z', amountPOL: 50, usdAtTime: 12.5, trees: 12, link: 'https://polygonscan.com/tx/0xmock1' },
    { hash: '0xmock2', from: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', date: '2025-07-15T10:00:00.000Z', amountPOL: 100, usdAtTime: 24, trees: 24, link: 'https://polygonscan.com/tx/0xmock2' },
    { hash: '0xmock3', from: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', date: '2025-06-10T10:00:00.000Z', amountPOL: 12, usdAtTime: 3.1, trees: 3, link: 'https://polygonscan.com/tx/0xmock3' },
    { hash: '0xmock4', from: '0xcccccccccccccccccccccccccccccccccccccccc', date: '2025-05-20T10:00:00.000Z', amountPOL: 25, usdAtTime: 5.75, trees: 5, link: 'https://polygonscan.com/tx/0xmock4' },
    { hash: '0xmock5', from: '0xcccccccccccccccccccccccccccccccccccccccc', date: '2025-04-02T10:00:00.000Z', amountPOL: 8, usdAtTime: 2.0, trees: 2, link: 'https://polygonscan.com/tx/0xmock5' },
  ],
};

const FORCE_MOCK = false; // flip to true to force the mock locally; ignored in production builds

const DonationsProvider = ({ children }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    if (process.env.NODE_ENV === 'development' && FORCE_MOCK) {
      setData(MOCK_DONATIONS); setError(null); setLoading(false); return;
    }
    try {
      const res = await fetch('/api/donations');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
      setError(null);
    } catch (e) {
      // npm start doesn't run api/ functions, so /api/donations returns index.html and res.json() throws.
      // In dev, fall back to the mock instead of spinning forever.
      if (process.env.NODE_ENV === 'development') {
        console.warn('Using mock donations (dev fallback):', e.message);
        setData(MOCK_DONATIONS); setError(null);
      } else {
        console.error('Failed to load /api/donations:', e);
        setError(e);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
    const id = setInterval(refetch, 60_000);
    return () => clearInterval(id);
  }, [refetch]);

  return (
    <DonationsContext.Provider value={{ data, loading, error, refetch }}>
      {children}
    </DonationsContext.Provider>
  );
};

// Wrap everything together
const PixlnautsWebsite = () => {
  return (
    <WalletProvider>
      <StyleSheet />
      <DonationsProvider>
        <App />
      </DonationsProvider>
    </WalletProvider>
  );
};

export default PixlnautsWebsite;