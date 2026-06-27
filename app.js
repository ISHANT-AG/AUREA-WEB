/* ==========================================================================
   AURÉA — ULTRA-PREMIUM CANVAS SCROLLYTELLING LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // Elements
  const navbar = document.getElementById('main-navbar');
  const loader = document.getElementById('site-loader');
  const progressBar = document.getElementById('load-progress-bar');
  const progressText = document.getElementById('load-progress-text');
  const container = document.getElementById('scroller');
  const canvas = document.getElementById('tea-canvas');
  const ctx = canvas.getContext('2d', { alpha: false }); // Disable alpha channel for performance boost
  
  // Progress tracker elements
  const progressTracker = document.getElementById('progress-tracker');
  const trackerCircle = document.getElementById('tracker-circle-fill');
  const trackerValue = document.getElementById('tracker-value');
  
  const beats = {
    hero: document.getElementById('beat-hero'),
    unwrapped: document.getElementById('beat-unwrapped'),
    waterStirs: document.getElementById('beat-water-stirs'),
    goldenAmber: document.getElementById('beat-golden-amber'),
    momentCalm: document.getElementById('beat-moment-calm')
  };

  // Custom Cursor variables and DOM instantiation
  let mouseX = -100;
  let mouseY = -100;
  let followerX = -100;
  let followerY = -100;
  
  const cursorDot = document.createElement('div');
  cursorDot.className = 'custom-cursor';
  const cursorFollower = document.createElement('div');
  cursorFollower.className = 'custom-cursor-follower';
  document.body.appendChild(cursorDot);
  document.body.appendChild(cursorFollower);

  // Image sequence configuration
  const totalFrames = 240;
  const frames = [];
  let loadedCount = 0;
  
  // Animation variables
  let currentFrameIndex = 0;
  let targetFrameIndex = 0;
  let scrollProgress = 0;
  const easingFactor = 0.075; // Hand-tuned butter-smooth deceleration curve

  // 1. PRELOAD & DECODE IMAGES
  async function preloadFrames() {
    const loadPromises = [];
    
    for (let i = 1; i <= totalFrames; i++) {
      const frameNum = String(i).padStart(3, '0');
      // Source path matching: ezgif-frame-001.png to ezgif-frame-240.png in tea-frame directory
      const url = `tea-frame/ezgif-frame-${frameNum}.png`;
      
      const loadPromise = new Promise((resolve) => {
        const img = new Image();
        img.src = url;
        
        img.onload = async () => {
          try {
            // High-performance modern web API to decode pixels in background thread (reduces scroll jank)
            const bitmap = await createImageBitmap(img);
            frames[i - 1] = bitmap;
          } catch (e) {
            console.warn(`createImageBitmap failed for frame ${i}, falling back to Image element.`, e);
            frames[i - 1] = img;
          }
          loadedCount++;
          updateProgress(loadedCount / totalFrames);
          resolve();
        };
        
        img.onerror = () => {
          console.error(`Failed to load frame ${i} at path: ${url}`);
          // Resolve anyway so the application loading line doesn't stall indefinitely
          resolve();
        };
      });
      
      loadPromises.push(loadPromise);
    }
    
    await Promise.all(loadPromises);
    onPreloadComplete();
  }

  // Update loading line progress
  function updateProgress(ratio) {
    const percent = Math.round(ratio * 100);
    progressBar.style.width = `${percent}%`;
    progressText.textContent = `${percent}%`;
  }

  // Finish preloading & reveal website
  function onPreloadComplete() {
    setTimeout(() => {
      loader.classList.add('fade-out');
      
      // Reveal the circular progress tracker
      if (progressTracker) {
        progressTracker.classList.add('visible');
      }
      
      // Initialize layout dimensions
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      
      // Start cursor follower rendering loop
      requestAnimationFrame(updateCursor);
      attachCursorHovers();
      
      // Start the requestAnimationFrame rendering loop
      requestAnimationFrame(tick);
      
      // Initialize Smooth Scroll
      initSmoothScroll();
    }, 600); // Elegant brief pause at 100% for luxury breathing room
  }

  // 2. CANVAS DRAWER (Cover-Mode Cropping & Color Matching)
  function drawFrame(index) {
    // Snap to closest integer frame safely
    const frameIdx = Math.max(0, Math.min(totalFrames - 1, Math.floor(index)));
    const img = frames[frameIdx];
    
    if (!img) return;

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    
    const imgWidth = img.width;
    const imgHeight = img.height;
    
    const canvasRatio = canvasWidth / canvasHeight;
    const imgRatio = imgWidth / imgHeight;
    
    let drawWidth, drawHeight, xOffset, yOffset;
    
    // Perform "object-fit: cover" mathematics for canvas context
    if (canvasRatio > imgRatio) {
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / imgRatio;
      xOffset = 0;
      yOffset = (canvasHeight - drawHeight) / 2;
    } else {
      drawWidth = canvasHeight * imgRatio;
      drawHeight = canvasHeight;
      xOffset = (canvasWidth - drawWidth) / 2;
      yOffset = 0;
    }
    
    // Clear canvas canvas background to prevent visual artifacts
    ctx.fillStyle = '#0A0705';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    
    // Draw the preloaded frame
    ctx.drawImage(img, xOffset, yOffset, drawWidth, drawHeight);
  }

  function resizeCanvas() {
    canvas.width = window.innerWidth * window.devicePixelRatio;
    canvas.height = window.innerHeight * window.devicePixelRatio;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    
    // Instantly redraw current frame on resize to avoid flash of empty canvas
    drawFrame(currentFrameIndex);
  }

  // 3. EDITORIAL STORYBEAT TRANSITIONS (State-Driven Animations)
  function updateStoryBeats(frame) {
    // Frame thresholds matched to the scroll design
    
    // Beat 1: Hero [0, 36]
    if (frame <= 36) {
      beats.hero.className = 'story-beat beat-center active';
    } else {
      beats.hero.className = 'story-beat beat-center exit';
    }

    // Beat 2: Unwrapped [36, 96]
    if (frame >= 36 && frame < 96) {
      beats.unwrapped.className = 'story-beat beat-right active';
    } else if (frame >= 96) {
      beats.unwrapped.className = 'story-beat beat-right exit';
    } else {
      beats.unwrapped.className = 'story-beat beat-right';
    }

    // Beat 3: Water Stirs [66, 96]
    if (frame >= 66 && frame < 96) {
      beats.waterStirs.className = 'story-beat beat-left active';
    } else if (frame >= 96) {
      beats.waterStirs.className = 'story-beat beat-left exit';
    } else {
      beats.waterStirs.className = 'story-beat beat-left';
    }

    // Beat 4: Golden Amber [96, 168]
    if (frame >= 96 && frame < 168) {
      beats.goldenAmber.className = 'story-beat beat-right active';
    } else if (frame >= 168) {
      beats.goldenAmber.className = 'story-beat beat-right exit';
    } else {
      beats.goldenAmber.className = 'story-beat beat-right';
    }

    // Beat 5: Moment of Calm [168, 240]
    if (frame >= 168) {
      beats.momentCalm.className = 'story-beat beat-center active';
    } else {
      beats.momentCalm.className = 'story-beat beat-center';
    }
  }

  // 4. NAVBAR VISIBILITY (Fades in dynamically after initial scroll)
  function updateNavbar(progress) {
    // Navbar fades in after a minor scroll threshold (2%)
    if (progress > 0.02) {
      navbar.classList.add('visible');
    } else {
      navbar.classList.remove('visible');
    }
  }

  // CUSTOM CURSOR MATH & EVENT BINDINGS
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    
    // Dot stays locked to cursor center
    cursorDot.style.left = `${mouseX}px`;
    cursorDot.style.top = `${mouseY}px`;
  });

  function updateCursor() {
    const diffX = mouseX - followerX;
    const diffY = mouseY - followerY;
    
    // Decelerated trailing ease
    followerX += diffX * 0.15;
    followerY += diffY * 0.15;
    
    cursorFollower.style.left = `${followerX}px`;
    cursorFollower.style.top = `${followerY}px`;
    
    requestAnimationFrame(updateCursor);
  }

  function attachCursorHovers() {
    const targets = document.querySelectorAll('a, button, .btn-primary, .btn-text, .btn-nav-cta');
    targets.forEach(el => {
      el.addEventListener('mouseenter', () => {
        cursorDot.classList.add('hovered');
        cursorFollower.classList.add('hovered');
      });
      el.addEventListener('mouseleave', () => {
        cursorDot.classList.remove('hovered');
        cursorFollower.classList.remove('hovered');
      });
    });
  }

  // 5. RENDERING TICK (60/120 FPS requestAnimationFrame loop)
  function tick() {
    const diff = targetFrameIndex - currentFrameIndex;
    
    // Snap close decimal differences to prevent continuous minute redraws
    if (Math.abs(diff) < 0.002) {
      currentFrameIndex = targetFrameIndex;
    } else {
      currentFrameIndex += diff * easingFactor;
    }
    
    drawFrame(currentFrameIndex);
    updateStoryBeats(currentFrameIndex);
    updateNavbar(scrollProgress);
    
    requestAnimationFrame(tick);
  }

  // 6. SMOOTH SCROLL (Lenis Setup & Scroll Listeners)
  function initSmoothScroll() {
    // Initialize Lenis scroll library (handles desktop mouse wheels smoothly)
    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // custom exponential deceleration
      direction: 'vertical',
      gestureDirection: 'vertical',
      smooth: true,
      mouseMultiplier: 0.95,
      smoothTouch: false,
      infinite: false,
    });

    // Anchor links custom handling with Lenis smooth scrolling
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        if (targetId === '#') {
          lenis.scrollTo(0, { duration: 1.5 });
          return;
        }
        
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
          // Custom offsets or direct calculations for navigation targets
          let targetPosition = 0;
          
          if (targetId === '#ingredients') {
            // Ingredients is shown during the Unwrapped beat (scroll progress ~20%)
            const totalScrollHeight = container.scrollHeight - window.innerHeight;
            targetPosition = totalScrollHeight * 0.20;
          } else if (targetId === '#brew') {
            // The Brew starts after Hero (scroll progress ~30%)
            const totalScrollHeight = container.scrollHeight - window.innerHeight;
            targetPosition = totalScrollHeight * 0.32;
          } else if (targetId === '#pour') {
            // The Pour starts as container tilts (scroll progress ~75%)
            const totalScrollHeight = container.scrollHeight - window.innerHeight;
            targetPosition = totalScrollHeight * 0.78;
          } else if (targetId === '#order') {
            // Final purchase section (scroll progress 100%)
            const totalScrollHeight = container.scrollHeight - window.innerHeight;
            targetPosition = totalScrollHeight;
          }
          
          lenis.scrollTo(targetPosition, { duration: 1.8 });
        }
      });
    });

    // Connect Lenis animations with standard requestAnimationFrame
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Calculate scroll parameters on scrolling
    lenis.on('scroll', () => {
      calculateProgress();
    });
    
    // Standard scroll listener fallback in case Lenis is bypassed
    window.addEventListener('scroll', calculateProgress);
  }

  function calculateProgress() {
    const rect = container.getBoundingClientRect();
    const scrollHeight = container.scrollHeight - window.innerHeight;
    const scrollY = -rect.top;
    
    let progress = scrollY / scrollHeight;
    progress = Math.max(0, Math.min(1, progress));
    
    // Map scroll progress to target frames
    targetFrameIndex = progress * (totalFrames - 1);
    scrollProgress = progress;
    
    // Update SVG progress tracker
    if (trackerCircle && trackerValue) {
      const percent = Math.round(progress * 100);
      const dashOffset = 132 - (132 * progress); // 132 is the stroke-dasharray length of circle
      trackerCircle.style.strokeDashoffset = dashOffset;
      trackerValue.textContent = String(percent).padStart(2, '0');
    }
  }

  // Trigger preload sequence execution
  preloadFrames();
});
