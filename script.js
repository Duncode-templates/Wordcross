/**
 * Word Cross Master - Core Logic
 */

/**
 * Word Cross Master - Level Generation Logic
 * Implements the requested Python algorithm for grid placement.
 */
class LevelGenerator {
    constructor(size = 15) {
        this.size = size;
        this.reset();
    }

    reset() {
        this.grid = Array.from({ length: this.size }, () => Array(this.size).fill(' '));
        this.cellOrientations = Array.from({ length: this.size }, () => Array(this.size).fill(0)); // 0:None, 1:Horiz, 2:Vert, 3:Both
        this.placedWords = [];
        this.bonusWords = [];
    }

    canPlace(word, row, col, horizontal) {
        const orientationBit = horizontal ? 1 : 2;
        
        // Length-Orientation Rule: Long words (>=5) must be horizontal
        if (word.length >= 5 && !horizontal) return false;

        // 1. Boundary Check
        if (horizontal) {
            if (col < 0 || col + word.length > this.size) return false;
        } else {
            if (row < 0 || row + word.length > this.size) return false;
        }

        const currentWordCells = [];
        for (let i = 0; i < word.length; i++) {
            currentWordCells.push({
                r: row + (horizontal ? 0 : i),
                c: col + (horizontal ? i : 0)
            });
        }

        // 2. Strict Relationship Rule: Max 1 intersection per word pair, and MUST be perpendicular
        for (const pw of this.placedWords) {
            let sharedCells = 0;
            for (const cell of currentWordCells) {
                if (pw.path.some(p => p.r === cell.r && p.c === cell.c)) {
                    sharedCells++;
                    // If they share a cell, they MUST have different orientations
                    if (horizontal === pw.horizontal) return false;
                }
            }
            if (sharedCells > 1) return false; // Crosswords only touch at exactly one letter per pair
        }

        // 3. Grid Character and Strict Adjacency/Rubbing check
        for (let i = 0; i < word.length; i++) {
            const { r, c } = currentWordCells[i];

            // Basic Character Match: If occupied, must match
            if (this.grid[r][c] !== ' ' && this.grid[r][c] !== word[i]) return false;

            // Same orientation overlap check (prevents stacked words or segments)
            if (this.cellOrientations[r][c] & orientationBit) return false;

            const isIntersection = this.grid[r][c] !== ' ';

            // Neighbor Rubbing Check: No "sides touching"
            const neighbors = [
                { dr: 0, dc: 1 }, { dr: 0, dc: -1 }, 
                { dr: 1, dc: 0 }, { dr: -1, dc: 0 }
            ];

            for (const { dr, dc } of neighbors) {
                const nr = r + dr;
                const nc = c + dc;

                if (nr < 0 || nr >= this.size || nc < 0 || nc >= this.size) continue;

                const neighborChar = this.grid[nr][nc];
                if (neighborChar === ' ') continue;

                // Neighbor is occupied. If it's part of the word being placed, it's fine.
                const isPartOfThisWord = currentWordCells.some(cell => cell.r === nr && cell.c === nc);
                if (isPartOfThisWord) continue;

                // For Horizontal words: Perpendicular neighbors are (dr !== 0)
                // For Vertical words: Perpendicular neighbors are (dc !== 0)
                const isPerpendicular = horizontal ? (dr !== 0) : (dc !== 0);

                if (!isIntersection) {
                    // New cell being placed: MUST NOT have occupied neighbors (prevents parallel rubbing and end-to-end)
                    return false;
                } else {
                    // Intersection cell: Neighbors MUST be in the perpendicular direction
                    // If neighbor is parallel it means words are end-to-end or rubbing
                    if (!isPerpendicular) return false;
                }
            }
        }

        // 4. Padding Check (redundant but safe)
        if (horizontal) {
            if (col > 0 && this.grid[row][col - 1] !== ' ') return false;
            if (col + word.length < this.size && this.grid[row][col + word.length] !== ' ') return false;
        } else {
            if (row > 0 && this.grid[row - 1][col] !== ' ') return false;
            if (row + word.length < this.size && this.grid[row + word.length][col] !== ' ') return false;
        }

        return true;
    }

    place(word, row, col, horizontal) {
        const path = [];
        const orientationBit = horizontal ? 1 : 2;
        for (let i = 0; i < word.length; i++) {
            const r = row + (horizontal ? 0 : i);
            const c = col + (horizontal ? i : 0);
            this.grid[r][c] = word[i];
            this.cellOrientations[r][c] |= orientationBit;
            path.push({ r, c });
        }
        this.placedWords.push({ word, row, col, horizontal, path });
    }

    generate(wordList) {
        this.reset();
        const pool = [...wordList];
        
        const MAX_GRID_DIM = 8;
        
        const first = pool[0];
        const startH = first.length >= 5 ? true : Math.random() > 0.5;
        const startRow = Math.floor(this.size / 2);
        const startCol = Math.floor(this.size / 2) - Math.floor(first.length / 2);
        
        this.place(first, startRow, startCol, startH);

        const getDimensions = (testWordPath = []) => {
            let minR = this.size, maxR = 0, minC = this.size, maxC = 0;
            const allPaths = [...this.placedWords.flatMap(pw => pw.path), ...testWordPath];
            allPaths.forEach(p => {
                minR = Math.min(minR, p.r);
                maxR = Math.max(maxR, p.r);
                minC = Math.min(minC, p.c);
                maxC = Math.max(maxC, p.c);
            });
            return { width: maxC - minC + 1, height: maxR - minR + 1 };
        };

        for (let i = 1; i < pool.length; i++) {
            const word = pool[i];
            let placed = false;
            const targets = [...this.placedWords];
            
            for (const p of targets) {
                for (let j = 0; j < word.length; j++) {
                    const char = word[j];
                    if (p.word.includes(char)) {
                        for (let k = 0; k < p.word.length; k++) {
                            if (char === p.word[k]) {
                                const anchorR = p.row + (p.horizontal ? 0 : k);
                                const anchorC = p.col + (p.horizontal ? k : 0);
                                
                                const newH = !p.horizontal;
                                const sr = anchorR - (newH ? 0 : j);
                                const sc = anchorC - (newH ? j : 0);

                                if (this.canPlace(word, sr, sc, newH)) {
                                    const predictedPath = [];
                                    for (let m = 0; m < word.length; m++) {
                                        predictedPath.push({ 
                                            r: sr + (newH ? 0 : m), 
                                            c: sc + (newH ? m : 0) 
                                        });
                                    }

                                    const dims = getDimensions(predictedPath);
                                    if (dims.width <= MAX_GRID_DIM && dims.height <= MAX_GRID_DIM) {
                                        this.place(word, sr, sc, newH);
                                        placed = true;
                                        break;
                                    }
                                }
                            }
                        }
                    }
                    if (placed) break;
                }
                if (placed) break;
            }
            if (!placed) this.bonusWords.push(word);
        }

        // Final Verification Step (Rule 2 & 1)
        this.verifyPlacedWords();

        return this.getNormalizedLevel();
    }

    verifyPlacedWords() {
        // Rule 1: Word Integrity (Character at path matches word)
        // Rule 2: Crossing Invariant (Shared coordinates must have same character)
        const gridMap = new Map();

        this.placedWords.forEach(pw => {
            for (let i = 0; i < pw.word.length; i++) {
                const coord = `${pw.path[i].r},${pw.path[i].c}`;
                const char = pw.word[i];

                // Rule 1 check
                if (this.grid[pw.path[i].r][pw.path[i].c] !== char) {
                    console.error(`Inconsistency: Word ${pw.word} at index ${i} expected ${char} but found ${this.grid[pw.path[i].r][pw.path[i].c]}`);
                }

                // Rule 2 check
                if (gridMap.has(coord)) {
                    if (gridMap.get(coord) !== char) {
                        throw new Error(`Crossing Violation! Conflict at ${coord}: ${gridMap.get(coord)} vs ${char}`);
                    }
                } else {
                    gridMap.set(coord, char);
                }
            }
        });
    }

    getNormalizedLevel() {
        if (this.placedWords.length === 0) return null;
        let minR = this.size, minC = this.size;
        this.placedWords.forEach(pw => {
            pw.path.forEach(p => {
                minR = Math.min(minR, p.r);
                minC = Math.min(minC, p.c);
            });
        });

        return {
            words: this.placedWords.map(pw => ({
                word: pw.word,
                path: pw.path.map(p => ({ r: p.r - minR, c: p.c - minC }))
            })),
            bonusWords: this.bonusWords
        };
    }
}

class TutorialManager {
    constructor(game) {
        this.game = game;
        this.overlay = document.getElementById('tutorial-overlay');
        this.bubble = document.getElementById('tutorial-bubble');
        this.bubbleText = document.getElementById('tutorial-text');
        this.bubbleBtn = document.getElementById('tutorial-next-btn');
        this.spotlightRect = document.getElementById('tutorial-spotlight-rect');
        this.spotlightCircle = document.getElementById('tutorial-spotlight-circle');
        this.blocker = document.getElementById('tutorial-interaction-blocker');
        this.active = false;
        this.currentStepTarget = null;
        
        // Use ResizeObserver for responsive tutorial positioning
        this.resizeObserver = new ResizeObserver(() => {
            if (this.active) this.refreshGuidance();
        });
        this.resizeObserver.observe(document.body);
    }

    async start() {
        console.log("Tutorial: start check level", this.game.currentLevelIndex);
        
        if (this.active) return;

        if (this.game.currentLevelIndex === 0 && !this.game.hasSeenGridTutorial) {
            await this.showTutorialSequence();
        } else if (this.game.currentLevelIndex === 1 && !this.game.hasSeenShuffleTutorial) {
            await this.showShuffleTutorial();
        }
    }

    async showTutorialSequence() {
        if (this.active) return;
        this.active = true;
        
        console.log("Tutorial: Sequence starting...");
        
        // Step 0: Immediate overlay to block early interaction
        this.prepareOverlay();
        this.hideBubble();
        this.hideSpotlight();

        // Wait for splash screen to clear (it used to be 800ms)
        await new Promise(r => setTimeout(r, 400));
        
        // Step 1: Grid Tutorial
        const gridContainer = await this.waitForReadyElement('grid-container');
        if (gridContainer && this.active) {
            this.prepareOverlay();
            this.currentStepTarget = gridContainer;
            this.showStep(gridContainer, "Crossword Guide", "Welcome! This is the Crossword. Connect letters below to fill the boxes!");
            await this.waitForBubbleClick();
        }

        // Step 2-N: Guided Word Discovery for Level 1
        const wheelContainer = document.getElementById('wheel-container');
        if (wheelContainer && this.active) {
            this.currentStepTarget = wheelContainer;
            
            while (this.active && this.game.currentLevelIndex === 0) {
                const words = this.game.levelWords;
                const foundCount = this.game.foundWords.length;
                const nextWordObj = words.find(w => !this.game.foundWords.includes(w.word));
                
                if (!nextWordObj) break;

                // Show instruction to make the next word
                this.prepareOverlay();
                // Pass false for showButton to hide "Got It" button
                this.showStep(wheelContainer, "Next Word", `Connect the letters below to suggest the word: <b>${nextWordObj.word}</b>`, false);
                
                // Start tracing animation (move through letters with line/dot, no pulse)
                this.startTracingAnimation(nextWordObj.word);

                // Wait for user to acknowledge OR find the word
                // Pass false for canClickOut to force interaction with the wheel
                await this.waitForBubbleClick(nextWordObj.word, false);
                
                // Hide tutorial while user is making the word
                this.hide();
                
                // Wait for word to be fully registered AND animation to finish
                await this.waitForWordCompletion(foundCount);
                await new Promise(r => setTimeout(r, 600)); 
                
                // Stop tracing
                this.stopTracingAnimation();
                
                // Extra pause before next word instruction
                await new Promise(r => setTimeout(r, 300));
            }
        }
        
        // Final sign-off
        if (this.active) {
            await this.showFinalCongratulations();
            this.game.hasSeenGridTutorial = true;
            this.game.saveToStorage();
        }
        
        this.hide();
        this.active = false;
    }

    hide() {
        if (this.overlay) {
            this.overlay.classList.add('hidden');
            this.overlay.style.display = 'none';
        }
        if (this.bubble) {
            this.bubble.classList.add('hidden');
            this.bubble.style.display = 'none';
        }
        this.hideSpotlight();
        if (this.blocker) this.blocker.setAttribute('d', '');
    }

    hideTemporarily() {
        this.hide();
    }

    hideBubble() {
        if (this.bubble) {
            this.bubble.style.visibility = 'hidden';
            this.bubble.style.pointerEvents = 'none';
        }
    }

    notifyWordFound(word) {
        console.log("Tutorial notified: Found", word);
    }

    startTracingAnimation(word) {
        this.stopTracingAnimation();
        console.log("Tutorial: Tracing word", word);
        const letters = word.split('');
        const wheelLetters = Array.from(document.querySelectorAll('.wheel-letter'));
        
        let availableDoms = [...wheelLetters];
        const targets = [];
        
        for (const char of letters) {
            const index = availableDoms.findIndex(el => el.textContent === char);
            if (index !== -1) {
                targets.push(availableDoms[index]);
                availableDoms.splice(index, 1);
            }
        }

        if (targets.length === 0) return;

        // Pulse is removed per request. Only drawing the line and moving dot.
        this.drawTutorialLine(targets);
    }

    drawTutorialLine(targets) {
        const svg = document.getElementById('wheel-svg');
        if (!svg) return;

        let group = document.getElementById('tutorial-line-group');
        if (!group) {
            group = document.createElementNS("http://www.w3.org/2000/svg", "g");
            group.id = 'tutorial-line-group';
            svg.appendChild(group);
        }
        group.innerHTML = '';

        const svgRect = svg.getBoundingClientRect();
        const points = targets.map(el => {
            const rect = el.getBoundingClientRect();
            return {
                x: (rect.left + rect.width / 2 - svgRect.left) * (300 / svgRect.width),
                y: (rect.top + rect.height / 2 - svgRect.top) * (300 / svgRect.height)
            };
        });

        if (points.length < 2) return;

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        let d = `M ${points[0].x} ${points[0].y}`;
        for (let i = 1; i < points.length; i++) {
            d += ` L ${points[i].x} ${points[i].y}`;
        }

        path.setAttribute('d', d);
        path.setAttribute('stroke', '#f1c40f');
        path.setAttribute('stroke-width', '10');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        path.setAttribute('fill', 'none');
        path.setAttribute('opacity', '0.4');
        group.appendChild(path);

        const hand = document.createElementNS("http://www.w3.org/2000/svg", "g");
        // Simple hand SVG path
        hand.innerHTML = `
            <path d="M-10,0 L-5,-15 L5,-15 L10,0 L10,20 L-10,20 Z" fill="#fff" stroke="#333" stroke-width="2"/>
            <path d="M-5,-15 L-5,-25 C-5,-30 5,-30 5,-25 L5,-15" fill="#fff" stroke="#333" stroke-width="2"/>
        `;
        
        const anim = document.createElementNS("http://www.w3.org/2000/svg", "animateMotion");
        anim.setAttribute('dur', '3s');
        anim.setAttribute('repeatCount', 'indefinite');
        anim.setAttribute('path', d);
        hand.appendChild(anim);
        group.appendChild(hand);
    }

    stopTracingAnimation() {
        if (this.traceInterval) {
            clearInterval(this.traceInterval);
            this.traceInterval = null;
        }
        document.querySelectorAll('.wheel-letter').forEach(el => el.classList.remove('tutorial-letter-pulse'));
        const group = document.getElementById('tutorial-line-group');
        if (group) group.innerHTML = '';
    }

    waitForWordCompletion(countBefore) {
        return new Promise(resolve => {
            const check = () => {
                if (this.game.foundWords.length > countBefore) {
                    // Word found, wait for fly animation (roughly 1.5s max for longest path)
                    setTimeout(resolve, 1500);
                } else if (!this.active) {
                    resolve();
                } else {
                    setTimeout(check, 100);
                }
            };
            check();
        });
    }

    async showShuffleTutorial() {
        if (this.active) return;
        this.active = true;
        
        console.log("Tutorial: showShuffleTutorial starting for level 2...");
        
        // Immediate overlay to block early interaction
        this.prepareOverlay();
        this.hideBubble();
        this.hideSpotlight();

        // Wait for splash screen to clear
        await new Promise(r => setTimeout(r, 400));
        
        const shuffleBtn = await this.waitForReadyElement('shuffle-btn');
        if (shuffleBtn && this.active) {
            console.log("Tutorial: shuffle-btn found, showing step");
            this.prepareOverlay();
            this.currentStepTarget = shuffleBtn;
            this.showStep(shuffleBtn, "Mix it Up!", "Are the letters tricky? Use the <b>Shuffle</b> button to rearrange them!");
            await this.waitForBubbleClick();
            
            this.game.hasSeenShuffleTutorial = true;
            this.game.saveToStorage();

            // Final: Congratulations
            if (this.active) {
                await this.showFinalCongratulations();
            }
        } else {
            console.warn("Tutorial: shuffle-btn not found or tutorial inactive");
        }
        
        this.hide();
        this.active = false;
    }

    async showMeaningTutorial(wordObj) {
        // If already active, we might need to wait or force clear
        if (this.active) {
            console.warn("Tutorial: showMeaningTutorial called while active. Skipping.");
            return;
        }
        
        this.active = true;
        
        console.log("Tutorial: showMeaningTutorial starting...");
        
        // Find targets to highlight - use word cells or fall back to any revealed tile
        let targets = (wordObj && wordObj.cells) ? wordObj.cells.map(c => c.dom) : [];
        if (targets.length === 0) {
            const revealedCell = document.querySelector('.grid-tile.revealed');
            if (revealedCell) targets = [revealedCell];
        }

        if (targets.length > 0 && this.active) {
            console.log("Tutorial: Targets found, showing step");
            this.prepareOverlay();
            this.currentStepTarget = targets;
            this.showStep(targets, "Word Meanings", "Great job! Any word you find on the grid can be clicked to reveal its dictionary meaning and definition.");
            
            // Refresh spotlight again after a short delay to account for any layout settling
            setTimeout(() => {
                if (this.active) {
                    this.showSpotlight(targets);
                    this.updateMessagePosition(targets);
                }
            }, 500);

            await this.waitForBubbleClick();

            this.game.hasSeenMeaningTutorial = true;
            this.game.saveToStorage();

            // Final: Congratulations if this was the last major tutorial
            const allFinished = this.game.hasSeenGridTutorial && 
                              this.game.hasSeenShuffleTutorial && 
                              this.game.hasSeenBonusWordTutorial && 
                              this.game.hasSeenHintTutorial;
            
            if (this.active && allFinished) {
                await this.showFinalCongratulations();
            }
        } else {
            console.warn("Tutorial: No targets found for meaning tutorial");
        }

        this.hide();
        this.active = false;
    }

    async showBonusWordTutorial() {
        if (this.active) return;
        this.active = true;
        
        console.log("Tutorial: showBonusWordTutorial starting...");
        
        const bonusBtn = await this.waitForReadyElement('bonus-btn');
        if (bonusBtn && this.active) {
            this.prepareOverlay();
            this.currentStepTarget = bonusBtn;
            this.showStep(bonusBtn, "Bonus Found!", "You found a Bonus Word! These aren't on the grid but earn you extra coins for the Bonus Jar. Check them here!");
            await this.waitForBubbleClick();

            // Final: Congratulations
            if (this.active) {
                this.game.hasSeenBonusWordTutorial = true;
                this.game.saveToStorage();
                
                await this.showFinalCongratulations();
            }
        }
        
        this.hide();
        this.active = false;
    }

    async showHintTutorial() {
        if (this.active) return;
        this.active = true;
        
        console.log("Tutorial: showHintTutorial starting...");
        
        // Step 1: Hint Button
        const hintBtn = await this.waitForReadyElement('hint-btn');
        if (hintBtn && this.active) {
            this.prepareOverlay();
            this.currentStepTarget = hintBtn;
            this.showStep(hintBtn, "Need a Hand?", "Stuck? Use Hint to reveal a random letter on the grid for some coins!");
            await this.waitForBubbleClick();
        }
        
        // Step 2: Ads/Free Coins Button
        const freeCoinsBtn = await this.waitForReadyElement('reward-ad-btn-game');
        if (freeCoinsBtn && this.active) {
            this.currentStepTarget = freeCoinsBtn;
            this.showStep(freeCoinsBtn, "Free Coins!", "Low on coins? Watch a quick video to get 1,000 free coins anytime!");
            await this.waitForBubbleClick();
        }

        // Final: Congratulations
        if (this.active) {
            this.game.hasSeenHintTutorial = true;
            this.game.saveToStorage();
            
            await this.showFinalCongratulations();
        }
        
        this.hide();
        this.active = false;
    }

    async showFinalCongratulations() {
        if (!this.active) return;
        
        // Only show if ALL tutorials are finished
        const allFinished = this.game.hasSeenGridTutorial && 
                            this.game.hasSeenShuffleTutorial && 
                            this.game.hasSeenMeaningTutorial && 
                            this.game.hasSeenBonusWordTutorial && 
                            this.game.hasSeenHintTutorial;
        
        if (!allFinished) return;

        this.currentStepTarget = null;
        this.prepareOverlay();
        this.hideSpotlight(); // Do not highlight anything
        this.showStep(null, "Tutorial Complete!", "Congratulations! You've learned all the basics. Good luck, Word Master!");
        await this.waitForBubbleClick();
    }

    async waitForReadyElement(id) {
        let retries = 0;
        let lastTop = -9999;
        let stableCount = 0;

        while (retries < 60) {
            const el = document.getElementById(id);
            if (el && (id === 'grid-container' ? el.children.length > 0 : true)) {
                const rect = el.getBoundingClientRect();
                if (rect.height > 0 && rect.top > 0 && rect.top < window.innerHeight) {
                    if (Math.abs(rect.top - lastTop) < 2) stableCount++;
                    else stableCount = 0;
                    lastTop = rect.top;
                    if (stableCount >= 2) return el;
                }
            }
            await new Promise(r => setTimeout(r, 150));
            retries++;
        }
        return null;
    }

    prepareOverlay() {
        if (this.overlay) {
            this.overlay.classList.remove('hidden');
            this.overlay.style.display = 'block';
            this.overlay.style.opacity = '1';
            this.overlay.style.visibility = 'visible';
            this.overlay.style.zIndex = '20000000';
            this.overlay.style.pointerEvents = 'none'; // Allow clicks to pass through to grid cells if needed
        }
        if (this.bubble) {
            this.bubble.classList.remove('hidden');
            this.bubble.style.visibility = 'visible';
            this.bubble.style.pointerEvents = 'auto'; // Next button still clickable
            this.bubble.style.display = 'flex';
            this.bubble.style.zIndex = '20000005';
        }
    }

    showStep(target, title, message, showButton = true) {
        this.showSpotlight(target, target && target.id === 'wheel-container');
        this.showMessage(`<div style='color:#f39c12; font-weight:800; font-size:0.7rem; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.05em;'>${title}</div>${message}`, target, showButton);
    }

    stop() {
        console.log("Tutorial: STOP requested");
        this.active = false;
        this.hide();
        this.stopTracingAnimation();
    }

    refreshGuidance() {
        if (!this.active || !this.currentStepTarget || (this.overlay && this.overlay.style.visibility === 'hidden')) return;
        
        let title = "Tutorial";
        let message = "Follow the instructions!";
        
        const target = this.currentStepTarget;
        
        if (Array.isArray(target)) {
            title = "Word Meanings";
            message = "Great job! Any word you find on the grid can be clicked to reveal its dictionary meaning and definition.";
        } else if (target.id === 'grid-container') {
            title = "Crossword Guide";
            message = "Welcome! This is the Crossword. Connect letters below to fill the boxes!";
        } else if (this.currentStepTarget.id === 'shuffle-btn') {
            title = "Mix it Up!";
            message = "Are the letters tricky? Use the <b>Shuffle</b> button to rearrange them!";
        } else if (this.currentStepTarget.id === 'wheel-container') {
            const nextWordObj = this.game.levelWords.find(w => !this.game.foundWords.includes(w.word));
            if (nextWordObj) {
                title = "Next Word";
                message = `Connect the letters below to suggest the word: <b>${nextWordObj.word}</b>`;
            } else {
                title = "Letter Wheel";
                message = "Connect these letters to form words. Try it now!";
            }
        }
        
        this.showStep(this.currentStepTarget, title, message);
    }

    updateMessagePosition(target) {
        if (!this.bubble) return;
        
        const bubbleWidth = this.bubble.offsetWidth || 260;
        const bubbleHeight = this.bubble.offsetHeight || 120;
        
        if (!target) {
            this.bubble.style.left = `${(window.innerWidth - bubbleWidth) / 2}px`;
            this.bubble.style.top = `${(window.innerHeight - bubbleHeight) / 2}px`;
            this.bubble.style.transform = 'none';
            return;
        }

        let targetRect;
        if (Array.isArray(target)) {
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            target.forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width > 0) {
                    minX = Math.min(minX, r.left);
                    minY = Math.min(minY, r.top);
                    maxX = Math.max(maxX, r.right);
                    maxY = Math.max(maxY, r.bottom);
                }
            });
            targetRect = (minX === Infinity) ? { left: 50, top: 100, width: 200, height: 100, bottom: 200 } : { left: minX, top: minY, width: maxX - minX, height: maxY - minY, bottom: maxY };
        } else {
            targetRect = target.getBoundingClientRect();
        }
        
        let left = targetRect.left + targetRect.width / 2 - bubbleWidth / 2;
        left = Math.max(15, Math.min(window.innerWidth - bubbleWidth - 15, left));
        this.bubble.style.left = `${left}px`;
        
        const MARGIN = 45;
        let top = targetRect.top - bubbleHeight - MARGIN;
        let isAbove = true;
        
        if (top < 85) {
            top = (targetRect.bottom || 200) + MARGIN;
            isAbove = false;
        }
        
        if (top + bubbleHeight > window.innerHeight - 20) {
            top = window.innerHeight - bubbleHeight - 60;
        }

        this.bubble.style.top = `${top}px`;
        this.bubble.style.transform = 'none';
        
        // Arrows removed per user request
    }

    showSpotlight(target, isCircle = false) {
        if (!target) return;
        
        // Update SVG viewBox to match current window size for 1:1 mapping
        const svg = document.getElementById('tutorial-mask-svg');
        if (svg) {
            svg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
        }

        let rect;
        if (Array.isArray(target)) {
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            target.forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) {
                    minX = Math.min(minX, r.left);
                    minY = Math.min(minY, r.top);
                    maxX = Math.max(maxX, r.right);
                    maxY = Math.max(maxY, r.bottom);
                }
            });
            if (minX !== Infinity) {
                rect = { left: minX, top: minY, right: maxX, bottom: maxY, width: maxX - minX, height: maxY - minY };
            }
        } else {
            rect = target.getBoundingClientRect();
            
            // If rect is 0, try to get children
            if (rect.width === 0 || rect.height === 0) {
                const children = Array.from(target.children);
                if (children.length > 0) {
                    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                    children.forEach(el => {
                        const r = el.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0) {
                            minX = Math.min(minX, r.left);
                            minY = Math.min(minY, r.top);
                            maxX = Math.max(maxX, r.right);
                            maxY = Math.max(maxY, r.bottom);
                        }
                    });
                    if (minX !== Infinity) {
                        rect = { left: minX, top: minY, right: maxX, bottom: maxY, width: maxX - minX, height: maxY - minY };
                    }
                }
            }
        }
        
        const padding = Array.isArray(target) ? 35 : 20;
        
        // Final fallback if still invalid
        if (!rect || rect.width === 0 || rect.height === 0) {
            console.warn("Tutorial: Spotlight target has no dimensions, using fallback");
            const w = window.innerWidth;
            const h = window.innerHeight;
            rect = { left: w * 0.1, top: h * 0.2, width: w * 0.8, height: h * 0.3 };
        }

        // Add periodic refresh to catch elements that are still animating/moving
        if (!this._refreshInterval && Array.isArray(target)) {
            let count = 0;
            this._refreshInterval = setInterval(() => {
                this.showSpotlight(target, isCircle);
                this.updateMessagePosition(target);
                count++;
                if (count > 20) { // Refresh for 2 seconds to cover full animation
                    clearInterval(this._refreshInterval);
                    this._refreshInterval = null;
                }
            }, 100);
        }

        if (isCircle) {
            this.spotlightRect.setAttribute('width', '0');
            this.spotlightRect.setAttribute('height', '0');
            this.spotlightCircle.setAttribute('cx', rect.left + rect.width / 2);
            this.spotlightCircle.setAttribute('cy', rect.top + rect.height / 2);
            this.spotlightCircle.setAttribute('r', Math.max(rect.width, rect.height) / 2 + padding);
        } else {
            this.spotlightCircle.setAttribute('r', '0');
            this.spotlightRect.setAttribute('x', rect.left - padding);
            this.spotlightRect.setAttribute('y', rect.top - padding);
            this.spotlightRect.setAttribute('width', rect.width + padding * 2);
            this.spotlightRect.setAttribute('height', rect.height + padding * 2);
        }

        this.updateBlockerPath(rect, isCircle, padding);
    }

    updateBlockerPath(rect, isCircle, padding) {
        if (!this.blocker) return;
        const W = window.innerWidth;
        const H = window.innerHeight;
        
        // Outer box (CW)
        let d = `M 0,0 L ${W},0 L ${W},${H} L 0,${H} Z `;
        
        if (rect) {
            if (isCircle) {
                const r = Math.max(rect.width, rect.height) / 2 + padding;
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                // Circle hole using two arcs (CCW to ensure hole with even-odd or non-zero)
                d += `M ${cx},${cy - r} a ${r},${r} 0 1 0 0,${r * 2} a ${r},${r} 0 1 0 0,-${r * 2} Z`;
            } else {
                const x = rect.left - padding;
                const y = rect.top - padding;
                const w = rect.width + padding * 2;
                const h = rect.height + padding * 2;
                // Rect hole (CCW)
                d += `M ${x},${y} L ${x},${y + h} L ${x + w},${y + h} L ${x + w},${y} Z`;
            }
        }
        
        this.blocker.setAttribute('d', d);
    }

    hideSpotlight() {
        this.spotlightRect.setAttribute('width', '0');
        this.spotlightRect.setAttribute('height', '0');
        this.spotlightCircle.setAttribute('r', '0');
        if (this.blocker) this.blocker.setAttribute('d', '');
    }

    waitForBubbleClick(untilWordFound = null, canClickOut = true) {
        return new Promise(resolve => {
            const btn = this.bubbleBtn;
            let timer = null;
            
            const finish = () => {
                if (btn) btn.removeEventListener('click', onBubbleClick);
                if (this.overlay) this.overlay.removeEventListener('click', onBubbleClick);
                window.removeEventListener('wordMeaningShown', onMeaningShown);
                
                const wheel = document.getElementById('wheel-container');
                if (wheel) {
                    wheel.removeEventListener('mousedown', onWheelDown);
                    wheel.removeEventListener('touchstart', onWheelDown);
                }

                if (timer) clearInterval(timer);
                resolve();
            };

            const onBubbleClick = (e) => {
                if (!canClickOut) return;
                this.game.playSound('click');
                finish();
            };

            const onMeaningShown = () => {
                console.log("Tutorial: Meaning shown, auto-finishing step");
                finish();
            };

            const onWheelDown = (e) => {
                // If they start dragging on the wheel, also advance/hide the tutorial
                finish();
            };

            if (btn && canClickOut) {
                btn.addEventListener('click', onBubbleClick);
            } else if (canClickOut) {
                this.overlay.addEventListener('click', onBubbleClick, { once: true });
            }

            window.addEventListener('wordMeaningShown', onMeaningShown);

            // Also listen for wheel interaction to hide tutorial automatically
            const wheel = document.getElementById('wheel-container');
            if (wheel) {
                wheel.addEventListener('mousedown', onWheelDown, { once: true });
                wheel.addEventListener('touchstart', onWheelDown, { once: true });
            }
            
            if (untilWordFound) {
                timer = setInterval(() => {
                    if (this.game.foundWords.includes(untilWordFound)) {
                        finish();
                    }
                }, 200);
            }
        });
    }

    showMessage(text, target = null, showButton = true) {
        if (!this.bubbleText || !this.bubble) return;
        
        // Ensure overlay is visible when showing a message
        this.overlay.classList.remove('hidden');
        this.overlay.style.display = 'block';
        this.overlay.style.opacity = '1';
        
        this.bubbleText.innerHTML = text;
        this.bubble.classList.remove('hidden');
        this.bubble.style.visibility = 'visible';
        this.bubble.style.opacity = '1';

        if (this.bubbleBtn) {
            this.bubbleBtn.style.display = showButton ? 'block' : 'none';
        }
        
        // Force a layout reflow before positioning
        void this.bubble.offsetWidth;
        this.updateMessagePosition(target);
        
        // Also delay slightly just in case of animations
        setTimeout(() => this.updateMessagePosition(target), 50);
        setTimeout(() => this.updateMessagePosition(target), 200);
    }
}

const generator = new LevelGenerator(20);

// Global level and meanings data accessible via window or as global variables
const GET_RAW_ARRAY = () => (typeof RAW_LEVELS !== 'undefined' ? RAW_LEVELS : (window.RAW_LEVELS || []));

const processedLevels = new Map();
function getLevel(index) {
    if (processedLevels.has(index)) return processedLevels.get(index);
    const rawItems = GET_RAW_ARRAY();
    const raw = rawItems[index];
    if (!raw) return null;
    
    // Normalize to uppercase
    const normalizedPool = raw.pool.map(w => w.toUpperCase());
    const commonWords = window.COMMON_WORDS || new Set();
    
    // Sort pool: Priority 1: Common words, Priority 2: Length (descending)
    const sortedPool = [...normalizedPool].sort((a, b) => {
        const aCommon = commonWords.has(a);
        const bCommon = commonWords.has(b);
        
        // Priority to common words
        if (aCommon && !bCommon) return -1;
        if (!aCommon && bCommon) return 1;
        
        // Secondary priority: length (descending)
        return b.length - a.length;
    });
    
    const generated = generator.generate(sortedPool);
    const levelData = {
        level: raw.level,
        letters: raw.letters.map(l => l.toUpperCase()),
        words: generated.words || [],
        bonusWords: generated.bonusWords || []
    };
    processedLevels.set(index, levelData);
    return levelData;
}

// Proxy to keep existing LEVELS[index] and LEVELS.forEach syntax working with lazy generation
const LEVELS = new Proxy([], {
    get(target, prop) {
        const rawArray = GET_RAW_ARRAY();
        if (prop === 'length') return rawArray.length;
        if (prop === 'forEach') {
            return (callback) => {
                for (let i = 0; i < rawArray.length; i++) {
                    // Optimized: pass raw data if not processed yet to avoid massive generation hit in selectors
                    const data = processedLevels.has(i) ? processedLevels.get(i) : rawArray[i];
                    callback(data, i, LEVELS);
                }
            };
        }
        if (prop === 'map') {
            return (callback) => {
                const result = [];
                for (let i = 0; i < rawArray.length; i++) {
                    const data = processedLevels.has(i) ? processedLevels.get(i) : rawArray[i];
                    result.push(callback(data, i, LEVELS));
                }
                return result;
            };
        }
        if (typeof prop === 'string' && /^\d+$/.test(prop)) {
            return getLevel(parseInt(prop));
        }
        if (prop === Symbol.iterator) {
            return function* () {
                for (let i = 0; i < rawArray.length; i++) {
                    yield getLevel(i);
                }
            };
        }
        return target[prop];
    }
});

class Game {
    constructor() {
        this.coins = 500;
        this.levelProgress = {};
        this.selectedLetters = [];
        this.foundWords = [];
        this.currentLevelBonusFound = [];
        this.isDragging = false;
        this.sdk = null;
        this.gameFrom = 'home';

        // Daily Reward State
        // Sound Effects (using royalty-free sounds)
        this.sounds = {
            swipe: new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3'),
            valid: new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3'),
            invalid: new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3'),
            celebrate: new Audio('https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3'),
            click: new Audio('https://assets.mixkit.co/active_storage/sfx/2569/2569-preview.mp3'),
            shuffle: new Audio('https://assets.mixkit.co/active_storage/sfx/2567/2567-preview.mp3'),
            hint: new Audio('https://assets.mixkit.co/active_storage/sfx/2570/2570-preview.mp3'),
            bonus: new Audio('https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3')
        };
        
        this.bgm = new Audio('https://od.lk/s/MjNfNzc1NzIwMDRf/saturday_toy_box%20%28edited%20with%20Audjust%29.mp3');
        this.bgm.loop = true;
        this.bgm.volume = 0.3;
        
        Object.values(this.sounds).forEach(s => s.volume = 0.5);

        this.hasSeenGridTutorial = false;
        this.hasSeenShuffleTutorial = false;
        this.hasSeenMeaningTutorial = false;
        this.hasSeenBonusWordTutorial = false;
        this.hasSeenHintTutorial = false;
        this.hasReceivedNewPlayerBonus = false;
        this.hasDeferredNewPlayerBonus = false;
        this.lastWordFoundTime = Date.now();
        this.maxLevelReached = 0;
        this.currentLevelIndex = 0;
        this.tutorialManager = new TutorialManager(this);
        this.isLoggedIn = false;
        this.isSDKInitialized = false;
        this.shuffleCooldownTimer = null;

        this.canShuffle = true;
        
        // New features: Ad cooldown and Level progress
        this.adCooldownDuration = 60 * 1000; // 1 minute
        this.lastAdTime = 0;
        this.progressLevelsCount = 0;
        this.midrollLevelCounter = 0;
        this.watchedRewardAdInLastLevel = false;
        this.wordMeaningsCache = {};
        this.isFetchingMeaning = false;

        // Update UI immediately after finding elements in initDoms
        this.initDoms();
        this.initCrazyGames();
        this.attachEvents();
        this.updateHintsDisplay();
        
        // Timer for ad cooldowns and tutorial idleness
        setInterval(() => {
            this.updateAdCooldownUI();
        }, 1000);
        
        // Optimization: Cache letter positions
        this.letterCenters = [];
        this.isRAFActive = false;
        this.lastX = 0;
        this.lastY = 0;
        this.isMuted = false;
        this.isAdShowing = false;
        this.isGameReady = false;
        this.levelStartTime = Date.now();
        this._hasInitFinished = false; // Flag to prevent saving until fully loaded
        this._isSyncing = false; // Flag for active cloud sync

        // 12-second Failsafe for Splash Screen
        setTimeout(() => {
            if (!this._hasInitFinished && (!this.isGameReady || (this.splashScreen && this.splashScreen.style.display !== 'none'))) {
                console.warn("Failsafe: Splash screen still visible after 12s, forcing game start.");
                this._hasInitFinished = true;
                this.isGameReady = true;
                this.hideSplashScreen();
                this.startGame('splash');
            }
        }, 12000);

        // Idle detection
        this.idleTimer = null;
        this.lastInputTime = Date.now();
        this.isIdleTriggerEnabled = true;
    }

    async initCrazyGames() {
        console.log("SDK: Starting initialization flow...");
        
        const initStart = Date.now();
        const timeoutPromise = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), ms));

        try {
            if (window.CrazyGames && window.CrazyGames.SDK) {
                const sdk = window.CrazyGames.SDK;
                
                await this.updateSplashProgress(20, "INITIALIZING SDK...");
                console.log("SDK: Calling sdk.init()...");
                
                // sdk.init() with 8s timeout
                await Promise.race([
                    sdk.init(),
                    timeoutPromise(8000)
                ]).catch(err => console.warn("SDK init timed out or failed", err));
                
                this.isSDKInitialized = true;
                this.sdk = sdk;
                console.log("SDK: Initialized transition");

                // v3 loadingStart
                if (this.sdk.game && typeof this.sdk.game.loadingStart === 'function') {
                    try { this.sdk.game.loadingStart(); } catch(e) {}
                }
                
                // addAuthListener for mid-game logins
                if (this.sdk.user && typeof this.sdk.user.addAuthListener === 'function') {
                    this.sdk.user.addAuthListener(async () => {
                        console.log("SDK: Auth state changed (Auth Listener)");
                        await this.updateAuthState();
                        if (this.isLoggedIn) {
                            // User just logged in, check if we should link progress
                            try {
                                if (this.sdk.user.showAccountLinkPrompt) {
                                    const response = await this.sdk.user.showAccountLinkPrompt();
                                    if (response.response === "yes") {
                                        console.log("SDK: Progress linked to account.");
                                    }
                                }
                            } catch (e) {
                                console.warn("Account link prompt error", e);
                            }
                            
                            // Load cloud data after login
                            await this.loadFromStorage();
                            
                            // Refresh UI
                            this.updateHomeLevelCard();
                            if (this.isGameReady) {
                                this.loadLevel(this.currentLevelIndex);
                            }
                        }
                    });
                }
                
                // updateAuthState with timeout
                try {
                    await Promise.race([
                        this.updateAuthState(),
                        timeoutPromise(3000)
                    ]);
                } catch (e) {
                    console.warn("Auth state check timed out or failed", e);
                }

                await this.updateSplashProgress(40, "CONNECTING TO CRAZYGAMES...");

                // Handle SDK Audio - v3 style
                if (this.sdk.game && typeof this.sdk.game.onAudioMuted === 'function') {
                    this.sdk.game.onAudioMuted(() => { this.applyMuteState(true); });
                    this.sdk.game.onAudioUnmuted(() => { this.applyMuteState(); });
                }
                
                // 2. Load from Cloud/SDK storage after SDK is ready
                await this.updateSplashProgress(60, "FETCHING USER DATA...");
                try {
                    await Promise.race([
                        this.loadFromStorage(),
                        timeoutPromise(8000) // Give cloud sync more time
                    ]);
                } catch (e) {
                    console.warn("Cloud storage load timed out or failed", e);
                }

                // v3 loadingStop - after initialization and data load
                if (this.sdk.game && typeof this.sdk.game.loadingStop === 'function') {
                    try { this.sdk.game.loadingStop(); } catch(e) {}
                }
            } else {
                console.warn("SDK: window.CrazyGames not found.");
                // Fallback to minimal load if no SDK
                await this.loadFromStorage();
            }
            
            await this.updateSplashProgress(90, "LOADING YOUR PROGRESS...");
            
            // Sync current level after loading storage
            const levelsArr = GET_RAW_ARRAY();
            if (levelsArr.length > 0) {
                if (!this.isGameReady) {
                     this.loadLevel(this.currentLevelIndex);
                }
            }
            
            this.updateHomeLevelCard();
            this.isGameReady = true;
        } catch (e) {
            console.error("CrazyGames SDK initialization flow failed", e);
            this.sdk = null;
            this.isGameReady = true;
            this.updateHomeLevelCard();
            
            if (this.isSDKInitialized && this.sdk && this.sdk.game && typeof this.sdk.game.loadingStop === 'function') {
                try { this.sdk.game.loadingStop(); } catch(err) {}
            }
        }

        // Final transition
        const levelsArr = GET_RAW_ARRAY();
        if (levelsArr.length > 0 && !this._hasInitFinished) {
            this._hasInitFinished = true;
            this.updateFloatingRewardBtn();
            await this.updateSplashProgress(100, "READY!");
            setTimeout(() => {
                this.hideSplashScreen();
                this.startGame('splash');
                console.log(`SDK: Init flow complete in ${Date.now() - initStart}ms`);
            }, 500);
        } else if (levelsArr.length === 0) {
            console.error("SDK: No levels found in data.js!");
            await this.updateSplashProgress(100, "DATA ERROR");
            // Still hide splash so user isn't stuck forever, even if game is broken
            setTimeout(() => this.hideSplashScreen(), 2000);
        }
    }

    updateHomeLevelCard() {
        const levelNum = this.currentLevelIndex + 1;
        if (this.homeLevelDisplay) {
            this.homeLevelDisplay.textContent = `Level ${levelNum}`;
        }
        if (this.levelNumDisplay) {
            this.levelNumDisplay.textContent = levelNum;
        }
    }

    async updateAuthState() {
        if (!this.isSDKInitialized || !this.sdk) return;
        try {
            const user = await this.sdk.user.getUser();
            if (user) {
                this.isLoggedIn = true;
                if (this.authContainer) {
                    this.authContainer.innerHTML = `
                        <div style="display: flex; align-items: center; gap: 8px; background: rgba(0,0,0,0.4); padding: 4px 10px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.2);">
                            ${user.profilePictureUrl ? `<img src="${user.profilePictureUrl}" style="width: 20px; height: 20px; border-radius: 50%; border: 1px solid white;">` : ''}
                            <span style="color: white; font-size: 0.75rem; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100px;">${user.username}</span>
                        </div>
                    `;
                }
            } else {
                this.isLoggedIn = false;
                if (this.loginBtn) this.loginBtn.style.display = 'block';
            }
        } catch (e) {
            console.error("Error checking auth state", e);
            this.isLoggedIn = false;
        }
    }

    async handleLogin() {
        this.playSound('click');
        if (!this.isSDKInitialized || !this.sdk) return;
        try {
            await this.sdk.user.showAuthPrompt();
            // The Auth Listener will handle the state update if successful
        } catch (e) {
            console.error("Login failed", e);
        }
    }

    playSound(name) {
        const sound = this.sounds[name];
        if (sound) {
            sound.currentTime = 0;
            sound.play().catch(() => {});
        }
    }

    speakMessage(text) {
        if (!('speechSynthesis' in window) || this.isMuted) return;
        
        // Cancel any pending/lagging speech to prevent overlap or playing late
        window.speechSynthesis.cancel();

        const cleanText = text.replace(/[^a-zA-Z ]/g, "");
        const utterance = new SpeechSynthesisUtterance(cleanText);
        
        // Playful / cartoonish voice settings
        // Vary pitch and rate slightly based on the word length for a bouncy, emotional feel
        const variations = cleanText.length;
        utterance.pitch = 1.2 + (variations % 4) * 0.15; // 1.2 to 1.65
        utterance.rate = 1.1 + (variations % 3) * 0.1;   // 1.1 to 1.3
        utterance.volume = 1.0;
        
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
            // Priority: Child/Female English voices, fun accents
            const voice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha') || v.name.includes('Karen')) ||
                          voices.find(v => v.name.includes('Female') && v.lang.startsWith('en')) ||
                          voices.find(v => v.name.includes('UK English') && v.name.includes('Female')) ||
                          voices.find(v => v.lang.startsWith('en'));
            if (voice) {
                utterance.voice = voice;
            }
        }
        
        window.speechSynthesis.speak(utterance);
    }

    async resetProgress() {
        const confirmed = confirm("⚠️ RESET ALL PROGRESS?\n\nThis will permanently delete your Level, Coins, and Cloud Saved Data from all devices.\n\nThis action cannot be undone. Are you absolutely sure?");
        
        if (!confirmed) return;

        console.log("SDK: CRITICAL - Starting total progress reset...");
        this._hasInitFinished = false; // Stop auto-saves momentarily

        try {
            // 1. Clear SDK Local Storage
            if (this.isSDKInitialized && this.sdk && this.sdk.data) {
                if (typeof this.sdk.data.removeItem === 'function') {
                    await this.sdk.data.removeItem('wordCrossProgress');
                } else {
                    await this.sdk.data.setItem('wordCrossProgress', null);
                }
                console.log("SDK: CrazyGames SDK local storage cleared.");
            }

            // 2. Clear Cloud Storage
            if (this.isSDKInitialized && this.sdk && this.sdk.user && this.sdk.user.data) {
                if (typeof this.sdk.user.data.removeItem === 'function') {
                    await this.sdk.user.data.removeItem('wordCrossProgress');
                } else {
                    await this.sdk.user.data.setItem('wordCrossProgress', null);
                }
                console.log("SDK: CrazyGames Cloud storage cleared.");
            }

            console.log("SDK: Reset complete. Refreshing game...");
            
            // Show a quick success message before reload
            if (this.splashStatus) {
                this.splashScreen.style.display = 'flex';
                this.splashStatus.innerText = "PROGRESS RESET! RESTARTING...";
                this.splashProgressBar.style.width = '100%';
            }

            setTimeout(() => {
                window.location.reload();
            }, 1000);

        } catch (e) {
            console.error("SDK: Reset failed midway", e);
            alert("Error resetting progress. Please try clearing your browser cache.");
            this._hasInitFinished = true;
        }
    }

    applyData(data) {
        if (!data) return;
        
        // Only update if we have newer or valid data (optional: add timestamp check if needed)
        // For now, simple override is fine as it's progressive
        this.levelProgress = data.levelProgress || {};
        this.coins = (data.coins !== undefined) ? data.coins : 500;
        this.currentLevelIndex = (data.currentLevel !== undefined) ? data.currentLevel : (data.level !== undefined ? data.level : 0);
        this.maxLevelReached = (data.maxLevelReached !== undefined) ? data.maxLevelReached : (data.currentLevel !== undefined ? data.currentLevel : (data.level !== undefined ? data.level : 0));
        
        this.hasSeenGridTutorial = !!data.hasSeenGridTutorial;
        this.hasSeenShuffleTutorial = !!data.hasSeenShuffleTutorial;
        this.hasSeenMeaningTutorial = !!data.hasSeenMeaningTutorial;
        this.hasSeenBonusWordTutorial = !!data.hasSeenBonusWordTutorial;
        this.hasSeenHintTutorial = !!data.hasSeenHintTutorial;
        this.hasReceivedNewPlayerBonus = !!data.hasReceivedNewPlayerBonus;
        this.isMuted = !!data.isMuted;
        this.progressLevelsCount = data.progressLevelsCount || 0;
        this.midrollLevelCounter = data.midrollLevelCounter || 0;
        this.lastAdTime = data.lastAdTime || 0;
        
        this.updateMuteIcon();
        this.applyMuteState();
        this.updateHintsDisplay();
        this.updateHomeLevelCard();
        
        // If we are already in-game, we might need to reload the level if progress changed
        // but typically this happens during splash screen
    }

    async saveToStorage() {
        if (!this._hasInitFinished) {
            console.log("SDK: Save blocked - initialization not complete.");
            return;
        }

        const data = {
            levelProgress: this.levelProgress,
            coins: this.coins,
            currentLevel: this.currentLevelIndex,
            maxLevelReached: this.maxLevelReached,
            hasSeenGridTutorial: this.hasSeenGridTutorial,
            hasSeenShuffleTutorial: this.hasSeenShuffleTutorial,
            hasSeenMeaningTutorial: this.hasSeenMeaningTutorial,
            hasSeenBonusWordTutorial: this.hasSeenBonusWordTutorial,
            hasSeenHintTutorial: this.hasSeenHintTutorial,
            hasReceivedNewPlayerBonus: this.hasReceivedNewPlayerBonus,
            isMuted: this.isMuted,
            progressLevelsCount: this.progressLevelsCount,
            midrollLevelCounter: this.midrollLevelCounter,
            lastAdTime: this.lastAdTime,
            saveTime: Date.now()
        };
        
        // CrazyGames Data Module (Single Source of Truth - Handles Guest & Cloud automatically)
        if (this.isSDKInitialized && this.sdk && this.sdk.data) {
            try {
                // Documents specify strings should be used (localStorage style)
                await this.sdk.data.setItem('wordCrossProgress', JSON.stringify(data));
                console.log("SDK: Progress saved to Data Module");
            } catch (e) {
                console.warn("SDK: Data Module save failed", e);
            }
        }
        
        // Submit to leaderboards
        if (this.isSDKInitialized && this.sdk && this.sdk.leaderboard) {
            try {
                await this.sdk.leaderboard.setScore({
                    leaderboard: 'TotalCoins',
                    score: this.coins
                });
                await this.sdk.leaderboard.setScore({
                    leaderboard: 'LevelsCompleted',
                    score: this.maxLevelReached + 1
                });
            } catch (e) {
                console.warn("Leaderboard submission failed", e);
            }
        }
    }

    async loadFromStorage() {
        console.log("SDK: Loading from Data Module...");
        this._isSyncing = true;
        
        if (this.isSDKInitialized && this.sdk && this.sdk.data) {
            try {
                const dataString = await this.sdk.data.getItem('wordCrossProgress');
                if (dataString) {
                    try {
                        const data = JSON.parse(dataString);
                        console.log("SDK: Progress loaded from Data Module:", data);
                        this.applyData(data);
                    } catch (e) {
                        console.error("SDK: Error parsing Data Module data", e);
                    }
                } else {
                    console.log("SDK: No existing data found in Data Module.");
                }
            } catch (e) {
                console.warn("SDK: Data Module load failed", e);
            }
        }

        this._isSyncing = false;
        
        // Final level load check if we are in game state but not fully ready
        const levelsArr = GET_RAW_ARRAY();
        if (levelsArr.length > 0 && !this.isGameReady) {
            this.loadLevel(this.currentLevelIndex);
        }
    }

    applyMuteState(forceMute) {
        this.isMuted = (forceMute !== undefined) ? forceMute : this.isMuted;
        
        if (this.isMuted) {
            this.bgm.pause();
        } else {
            this.bgm.play().catch(() => {});
        }
        
        Object.values(this.sounds).forEach(s => s.muted = this.isMuted);
        this.bgm.muted = this.isMuted;
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        this.applyMuteState();
        this.updateMuteIcon();
        this.saveToStorage();
    }

    updateMuteIcon() {
        if (!this.muteIcon) return;
        if (this.isMuted) {
            this.muteIcon.innerHTML = `<path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>`;
        } else {
            this.muteIcon.innerHTML = `<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>`;
        }
    }

    updateFloatingRewardBtn() {
        if (this.floatingRewardBtn) {
            if (!this.hasReceivedNewPlayerBonus && (this.homeScreen && !this.homeScreen.classList.contains('hidden'))) {
                this.floatingRewardBtn.classList.remove('hidden');
            } else {
                this.floatingRewardBtn.classList.add('hidden');
            }
        }
    }

    startIdleDetection() {
        if (this.hasReceivedNewPlayerBonus || this.hasDeferredNewPlayerBonus || this.currentLevelIndex < 4) return;
        
        this.stopIdleDetection();
        this.lastInputTime = Date.now();
        
        this.idleTimer = setInterval(() => {
            const now = Date.now();
            if (now - this.lastInputTime >= 4000) {
                // User is idle for 4s
                if (!document.querySelector('#new-player-modal') && !this.isAdShowing && (this.homeScreen && this.homeScreen.classList.contains('hidden'))) {
                    this.showNewPlayerBonusModal();
                }
            }
        }, 1000);
    }

    stopIdleDetection() {
        if (this.idleTimer) {
            clearInterval(this.idleTimer);
            this.idleTimer = null;
        }
    }

    resetIdleTimer() {
        this.lastInputTime = Date.now();
    }

    initDoms() {
        this.gameContainer = document.getElementById('game-container');
        this.gridContainer = document.getElementById('grid-container');
        this.letterWheel = document.getElementById('letter-wheel');
        this.wheelSvg = document.getElementById('wheel-svg');
        this.wordPreview = document.getElementById('word-preview');
        this.levelNumDisplay = document.getElementById('level-num');
        this.coinCountDisplay = document.getElementById('coin-count');
        this.gameCoinCountDisplay = document.getElementById('game-coin-count');
        this.messageContainer = document.getElementById('message-container');
        this.shuffleBtn = document.getElementById('shuffle-btn');
        this.hintBtn = document.getElementById('hint-btn');
        this.homeScreen = document.getElementById('home-screen');
        this.homeLevelDisplay = document.getElementById('home-level-display');
        this.playBtn = document.getElementById('play-btn');
        this.rewardAdBtn = document.getElementById('reward-ad-btn-game');
        
        this.meaningModal = document.getElementById('meaning-modal');
        this.meaningModalBody = document.getElementById('meaning-modal-body');

        this.quitBtn = document.getElementById('quit-btn');
        
        this.bonusBtn = document.getElementById('bonus-btn');
        this.bonusModal = document.getElementById('bonus-modal');
        this.bonusBadge = document.querySelector('.bonus-badge');
        this.bonusList = document.getElementById('bonus-words-list');

        // General Dom
        this.homeRankStat = document.getElementById('home-rank-stat');
        
        this.muteBtn = document.getElementById('mute-btn');
        this.muteIcon = document.getElementById('mute-icon');

        this.loginBtn = document.getElementById('login-btn');
        this.authContainer = document.getElementById('auth-container');
        this.floatingRewardBtn = document.getElementById('floating-reward-btn');

        this.infoBtn = document.getElementById('info-btn');
        this.infoModal = document.getElementById('info-modal');
        this.resetProgBtn = document.getElementById('reset-prog-btn');
        this.closeInfoModal = document.getElementById('close-info-modal');

        // Splash Screen
        this.splashScreen = document.getElementById('splash-screen');
        this.splashProgress = document.getElementById('splash-progress-bar');
        this.splashStatus = document.getElementById('splash-status');

        window.addEventListener('resize', () => {
            if (this.currentLevelIndex !== undefined) {
                this.cacheLetterCenters();
            }
        });
    }

    async updateSplashProgress(percent, status) {
        if (this.splashProgress) {
            this.splashProgress.style.width = percent + '%';
        }
        if (this.splashStatus) {
            this.splashStatus.textContent = status;
        }
        // Small delay for visual feedback
        await new Promise(r => setTimeout(r, 150));
    }

    hideSplashScreen() {
        if (this.splashScreen) {
            this.splashScreen.style.opacity = '0';
            this.splashScreen.style.visibility = 'hidden';
            setTimeout(() => {
                this.splashScreen.style.display = 'none';
            }, 500);
        }
        if (this.gameContainer) {
            this.gameContainer.classList.remove('hidden');
        }
    }

    loadLevel(index) {
        if (index === undefined || index === null) index = 0;
        this.currentLevelIndex = index;
        this.tutorialManager.stop();
        const level = LEVELS[index];
        if (!level) {
            console.error("Level not found at index:", index);
            return;
        }
        this.updateHomeLevelCard();
        this.foundWords = [];
        this.foundBonusWords = [];
        this.currentLevelBonusFound = [];
        this.updateBonusBadge();
        this.selectedLetters = [];
        this.levelStartTime = Date.now();

        this.renderGrid();
        this.currentLetters = [...level.letters];
        this.renderWheel(this.currentLetters);
        this.updateHomeRankDisplay();
    }

    showNewPlayerBonusModal() {
        if (this.hasReceivedNewPlayerBonus) return;
        
        this.stopIdleDetection();

        const overlay = document.createElement('div');
        overlay.id = 'new-player-modal';
        overlay.className = 'celebration-overlay';
        overlay.style.zIndex = '10000000';
        overlay.innerHTML = `
            <div class="celebration-card">
                <div class="celeb-header-group">
                    <div class="celeb-sunburst"></div>
                    <div class="crazygames-badge" style="transform: rotate(-3deg) translateY(0); margin-bottom: 20px;">Limited Offer!</div>
                    <h2 class="celeb-title" style="font-size: 2.5rem;">WELCOME GIFT</h2>
                    <p class="celeb-subtitle">REWARDED BONUS</p>
                </div>
                
                <div class="celeb-reward-badge" style="margin: 25px 0;">
                    <div class="reward-glow"></div>
                    <span class="celeb-stat-label">Exclusive Gift</span>
                    <div class="celeb-reward-text">
                        <svg viewBox="0 0 24 24" width="50" height="50" fill="#ffd700" stroke="#b38f00" stroke-width="1.5">
                            <circle cx="12" cy="12" r="10"/>
                            <circle cx="12" cy="12" r="7" fill="none" stroke="#b38f00" stroke-width="1" stroke-dasharray="2 2"/>
                            <text x="12" y="15.5" text-anchor="middle" font-size="8" font-weight="950" fill="#b38f00" style="font-family: sans-serif;">$</text>
                        </svg>
                        +3,400
                    </div>
                    <div class="ad-tag" style="margin-top: 5px; background: #e67e22; color: white; padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: bold;">AD</div>
                </div>

                <div class="celeb-actions" style="width: 100%; max-width: 280px; display: flex; flex-direction: column; gap: 10px;">
                    <button id="claim-welcome-btn" class="celeb-btn" style="background: linear-gradient(to bottom, #f1c40f, #e67e22); box-shadow: 0 6px #d35400;">
                        WATCH & CLAIM
                    </button>
                    <button id="cancel-welcome-btn" class="celeb-btn celeb-btn-secondary">
                        LATER
                    </button>
                    <p style="color: rgba(255,255,255,0.6); font-size: 0.7rem; margin-top: 5px; font-weight: 600;">Offer stays in the home screen!</p>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const claimBtn = overlay.querySelector('#claim-welcome-btn');
        claimBtn.addEventListener('click', () => {
            if (this.isAdShowing) return;
            this.playSound('click');
            
            // Trigger Rewarded Video
            if (this.isSDKInitialized && this.sdk && this.sdk.ad && typeof this.sdk.ad.requestAd === 'function') {
                this.isAdShowing = true;
                try {
                    this.sdk.ad.requestAd('rewarded', {
                        adStarted: () => {
                            console.log("Rewarded ad for Welcome Bonus started");
                        },
                        adFinished: () => {
                            this.isAdShowing = false;
                            this.coins += 3400;
                            this.hasReceivedNewPlayerBonus = true;
                            this.updateHintsDisplay();
                            this.updateFloatingRewardBtn();
                            this.saveToStorage();
                            
                            this.playSound('celebrate');
                            overlay.remove();
                        },
                        adError: (error) => {
                            this.isAdShowing = false;
                            console.error("Ad error for Welcome Bonus:", error);
                            // Fallback: Give reward anyway to prevent user frustration
                            this.coins += 3400;
                            this.hasReceivedNewPlayerBonus = true;
                            this.updateHintsDisplay();
                            this.updateFloatingRewardBtn();
                            this.saveToStorage();
                            this.showToast("Ad failed, but here's your gift!");
                            this.playSound('celebrate');
                            overlay.remove();
                        }
                    });
                } catch (e) {
                    this.isAdShowing = false;
                    this.showToast("Ad error. Please try again.");
                }
            } else {
                // Fallback for dev
                this.coins += 3400;
                this.hasReceivedNewPlayerBonus = true;
                this.updateHintsDisplay();
                this.updateFloatingRewardBtn();
                this.saveToStorage();
                overlay.remove();

                this.playSound('celebrate');
            }
        });

        const cancelBtn = overlay.querySelector('#cancel-welcome-btn');
        cancelBtn.addEventListener('click', () => {
            this.playSound('click');
            this.hasDeferredNewPlayerBonus = true;
            overlay.remove();
            this.updateFloatingRewardBtn();
            // Idle detection will restart if they keep playing
            this.startIdleDetection();
        });
    }

    forceQuitToMenu() {
        this.stopIdleDetection();
        if (this.isSDKInitialized && this.sdk && this.sdk.game && typeof this.sdk.game.gameplayStop === 'function') {
            try {
                console.log("SDK: gameplayStop (force quit)");
                this.sdk.game.gameplayStop();
            } catch (e) {}
        }
        this.tutorialManager.stop();
        this.currentLevelBonusFound = [];
        this.updateBonusBadge();
        this.updateHintsDisplay();
        
        const header = document.querySelector('header');
        if (header) header.classList.remove('visible');
        
        const gameBoard = document.getElementById('game-board');
        if (gameBoard) gameBoard.classList.remove('visible');
        
        const uiLayer = document.getElementById('ui-layer');
        if (uiLayer) uiLayer.classList.remove('visible');
        
        const interactionArea = document.getElementById('interaction-area');
        if (interactionArea) interactionArea.classList.remove('visible');
        
        if (this.homeScreen) this.homeScreen.classList.remove('hidden');
        
        this.selectedLetters = [];
        this.wheelSvg.innerHTML = '';
        this.wordPreview.textContent = '';
        this.wordPreview.classList.remove('active');
        
        const letters = this.letterWheel.querySelectorAll('.wheel-letter');
        letters.forEach(l => l.classList.remove('selected'));
    }

    renderGrid() {
        const level = LEVELS[this.currentLevelIndex];
        if (!level) {
            console.error("Cannot render grid: Level is null for index", this.currentLevelIndex);
            return;
        }
        this.gridContainer.innerHTML = '';
        
        // Normalize Coordinates and build Grid
        let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
        level.words.forEach(w => {
            w.path.forEach(pos => {
                minR = Math.min(minR, pos.r);
                maxR = Math.max(maxR, pos.r);
                minC = Math.min(minC, pos.c);
                maxC = Math.max(maxC, pos.c);
            });
        });

        const numRows = maxR - minR + 1;
        const numCols = maxC - minC + 1;
        
        // Calculate available space and dynamic tile size
        const board = document.getElementById('game-board');
        const computedStyle = window.getComputedStyle(board);
        const paddingLeft = parseFloat(computedStyle.paddingLeft) || 10;
        const paddingRight = parseFloat(computedStyle.paddingRight) || 10;
        const paddingTop = parseFloat(computedStyle.paddingTop) || 80;
        const paddingBottom = parseFloat(computedStyle.paddingBottom) || 10;
        
        // Use a more reliable way to get dimensions
        const rect = board.getBoundingClientRect();
        let width = (rect.width || window.innerWidth) - paddingLeft - paddingRight;
        let height = (rect.height || (window.innerHeight * 0.5)) - paddingTop - paddingBottom;
        
        // If height is somehow 0 or too small (e.g. before render), fallback to innerHeight-based calculation
        if (height < 100) {
            const headerHeight = 60;
            const iaHeight = Math.min(320, window.innerHeight * 0.4);
            height = window.innerHeight - headerHeight - iaHeight - paddingTop - paddingBottom;
        }

        // Use a fraction of the actual available space
        const availableWidth = Math.max(width * 0.95, 200);
        const availableHeight = Math.max(height * 0.95, 200);
        
        // Calculate base tile size (including gaps)
        const gap = 6; 
        const maxTileWidth = (availableWidth - (numCols - 1) * gap) / numCols;
        const maxTileHeight = (availableHeight - (numRows - 1) * gap) / numRows;
        
        // Ensure tiles fit within boundaries but don't become TOO small
        // A minimum of 28px ensures it might fit more rows
        const minAcceptableSize = 28;
        const calculatedTileSize = Math.min(maxTileWidth, maxTileHeight);
        const tileSize = Math.floor(Math.max(minAcceptableSize, Math.min(65, calculatedTileSize)));
        
        this.gridContainer.style.setProperty('--tile-size', `${tileSize}px`);

        // Setup Grid CSS
        this.gridContainer.style.gridTemplateRows = `repeat(${numRows}, ${tileSize}px)`;
        this.gridContainer.style.gridTemplateColumns = `repeat(${numCols}, ${tileSize}px)`;
        this.gridContainer.style.gap = `${gap}px`;
        
        // Reset margins
        this.gridContainer.style.marginTop = '0';
        
        this.grid = [];
        for (let r = 0; r < numRows; r++) {
            this.grid[r] = [];
            for (let c = 0; c < numCols; c++) {
                const cell = document.createElement('div');
                cell.className = 'grid-tile empty';
                this.gridContainer.appendChild(cell);
                this.grid[r][c] = { dom: cell, char: '', isRevealed: false, r: r, c: c };

                // Click to see meaning
                cell.addEventListener('click', () => {
                    const cellData = this.grid[r][c];
                    if (cellData.isRevealed) {
                        const wordText = this.getWordAtCell(r, c);
                        if (wordText) {
                            this.showWordMeaning(wordText);
                            this.playSound('click');
                        }
                    }
                });
            }
        }

        level.words.forEach(wordObj => {
            wordObj.path.forEach((pos, idx) => {
                const normR = pos.r - minR;
                const normC = pos.c - minC;
                const cell = this.grid[normR][normC];
                cell.dom.className = 'grid-tile occupied hidden';
                cell.char = wordObj.word[idx];
                cell.dom.innerHTML = `<span>${cell.char}</span>`;
            });
        });

        this.levelWords = level.words.map(w => ({
            word: w.word,
            cells: w.path.map(p => this.grid[p.r - minR][p.c - minC])
        }));

        // Pick random cells for stars if level >= 10
        const levelNum = level.level || (this.currentLevelIndex + 1);
        if (levelNum >= 10) {
            const occupiedCells = [];
            this.grid.forEach(row => {
                row.forEach(cell => {
                    if (cell.char) occupiedCells.push(cell);
                });
            });

            if (!this.levelProgress[this.currentLevelIndex]) {
                this.levelProgress[this.currentLevelIndex] = { foundWords: [], bonusWordsFound: [], revealedCells: [], collectedStars: [] };
            }
            
            if (!this.levelProgress[this.currentLevelIndex].starPositions) {
                const numStars = Math.floor(Math.random() * 2) + 1; // 1 or 2 stars
                // Random but pseudo-deterministic seed based on level num
                const seed = levelNum * 12345;
                const seededRandom = () => {
                    const x = Math.sin(seed) * 10000;
                    return x - Math.floor(x);
                };
                const shuffled = [...occupiedCells].sort(() => seededRandom() - 0.5);
                this.levelProgress[this.currentLevelIndex].starPositions = shuffled.slice(0, numStars).map(c => ({r: c.r, c: c.c}));
                this.saveToStorage();
            }

            this.levelProgress[this.currentLevelIndex].starPositions.forEach(pos => {
                const cell = this.grid[pos.r][pos.c];
                if (cell) {
                    cell.hasStar = true;
                    if (!this.levelProgress[this.currentLevelIndex].collectedStars) {
                        this.levelProgress[this.currentLevelIndex].collectedStars = [];
                    }
                    const isCollected = this.levelProgress[this.currentLevelIndex].collectedStars.some(cp => cp.r === pos.r && cp.c === pos.c);
                    if (!isCollected) {
                        const star = document.createElement('div');
                        star.className = 'grid-star';
                        star.innerHTML = '★';
                        cell.dom.appendChild(star);
                        cell.starDom = star;
                    }
                }
            });
        }

        this.restoreRevealedWords();
    }

    restoreRevealedWords() {
        if (!this.grid) return;
        
        // Restore from this.foundWords (words found during current session)
        if (this.foundWords && this.foundWords.length > 0) {
            this.foundWords.forEach(word => {
                const match = this.levelWords.find(w => w.word === word);
                if (match) {
                    match.cells.forEach(cell => {
                        cell.isRevealed = true;
                        cell.dom.classList.remove('hidden');
                        cell.dom.classList.add('revealed');
                    });
                }
            });
        }

        // Restore saved progress from storage
        const savedProgress = this.levelProgress[this.currentLevelIndex];
        if (savedProgress) {
            // Restore normal found words from storage if not already in session foundWords
            if (savedProgress.foundWords) {
                savedProgress.foundWords.forEach(word => {
                    if (!this.foundWords.includes(word)) {
                        this.foundWords.push(word);
                    }
                    const match = this.levelWords.find(w => w.word === word);
                    if (match) {
                        match.cells.forEach(cell => {
                            cell.isRevealed = true;
                            cell.dom.classList.remove('hidden');
                            cell.dom.classList.add('revealed');
                        });
                    }
                });
            }
            
            // Restore bonus words
            if (savedProgress.bonusWordsFound) {
                savedProgress.bonusWordsFound.forEach(word => {
                    if (!this.foundBonusWords.includes(word)) {
                        this.foundBonusWords.push(word);
                    }
                    if (!this.currentLevelBonusFound.includes(word)) {
                        this.currentLevelBonusFound.push(word);
                    }
                });
                this.updateBonusBadge();
            }
            
            // Restore individually revealed cells (hints)
            if (savedProgress.revealedCells) {
                savedProgress.revealedCells.forEach(key => {
                    const [r, c] = key.split('_').map(Number);
                    if (this.grid[r] && this.grid[r][c]) {
                        const cell = this.grid[r][c];
                        if (!cell.isRevealed) {
                            cell.isRevealed = true;
                            cell.dom.classList.remove('hidden');
                            cell.dom.classList.add('revealed');
                        }
                    }
                });
            }
        }
    }

    getWordAtCell(r, c) {
        if (!this.levelWords) return null;
        for (const w of this.levelWords) {
            if (w.cells.some(cell => cell.r === r && cell.c === c)) {
                return w.word;
            }
        }
        return null;
    }

    showWordMeaningFromCell(r, c) {
        const word = this.getWordAtCell(r, c);
        if (word) {
            this.showWordMeaning(word);
        }
    }

    renderWheel(letters) {
        if (!this.letterWheel) return;
        this.currentLetters = letters;
        let rect = this.letterWheel.getBoundingClientRect();
        
        let width = rect.width || 300;
        let height = rect.height || 300;
        
        const centerX = width / 2;
        const centerY = height / 2;
        
        let radiusScale = 0.75;
        if (letters.length >= 7) {
            radiusScale = 0.82;
        }
        if (letters.length >= 9) {
            radiusScale = 0.88;
        }
        const radius = Math.min(centerX, centerY) * radiusScale;

        this.letterWheel.dataset.letters = letters.length;
        
        // Find existing letters
        const existingLetters = Array.from(this.letterWheel.querySelectorAll('.wheel-letter'));
        
        // Mark all as unused
        existingLetters.forEach(el => el._used = false);

        letters.forEach((letter, i) => {
            const angle = (i / letters.length) * Math.PI * 2 - Math.PI / 2;
            const x = centerX + radius * Math.cos(angle);
            const y = centerY + radius * Math.sin(angle);
            
            // Try to find a button with the SAME letter that hasn't been used yet
            let btn = existingLetters.find(el => el.textContent === letter && !el._used);
            
            if (!btn) {
                btn = document.createElement('div');
                btn.className = 'wheel-letter';
                btn.textContent = letter;
                this.letterWheel.appendChild(btn);
            }
            
            btn._used = true;
            // Temporarily disable transition during re-renders to prevent flying letters
            // but keep it for manual shuffles
            const isManualShuffle = this.letterWheel.classList.contains('shuffle-wheel-anim');
            if (this.letterWheel.classList.contains('visible') && !isManualShuffle) {
                btn.style.transition = 'none';
            }
            
            btn.style.left = `${x}px`;
            btn.style.top = `${y}px`;
            btn.dataset.char = letter;
            btn.dataset.index = i;
            
            // Re-enable transition in next frame
            if (!isManualShuffle) {
                setTimeout(() => {
                    btn.style.transition = '';
                }, 50);
            }
        });

        // Optimization: Pre-calculate centers for fast distance checks
        this.cacheLetterCenters();

        // Remove unused buttons
        existingLetters.forEach(el => {
            if (!el._used) el.remove();
        });
    }

    attachEvents() {
        // Universal interaction listener for idle detection
        window.addEventListener('pointerdown', () => this.resetIdleTimer());
        window.addEventListener('keydown', () => this.resetIdleTimer());
        
        // Pointer Events for Wheel
        this.letterWheel.addEventListener('pointerdown', (e) => {
            const letterBtn = e.target.closest('.wheel-letter');
            if (letterBtn) {
                this.startSelection(letterBtn);
            }
        });

        window.addEventListener('pointermove', (e) => {
            if (!this.isDragging) return;
            
            this.lastX = e.clientX;
            this.lastY = e.clientY;

            if (!this.isRAFActive) {
                this.isRAFActive = true;
                requestAnimationFrame(() => {
                    if (this.isDragging) {
                        this.checkProximitySelection(this.lastX, this.lastY);
                        this.updateWheelLines(this.lastX, this.lastY);
                    }
                    this.isRAFActive = false;
                });
            }
        });

        window.addEventListener('pointerup', () => {
            if (!this.isDragging) return;
            this.endSelection();
        });

        this.shuffleBtn.addEventListener('click', () => {
            if (this.tutorialManager.active) return;
            this.playSound('click');
            this.shuffleLetters();
        });
        this.hintBtn.addEventListener('click', () => {
            if (this.tutorialManager.active) return;
            this.playSound('click');
            this.useHint();
        });
        
        if (this.playBtn) {
            this.playBtn.addEventListener('click', () => {
                this.playSound('click');
                if (this.homeScreen) this.homeScreen.classList.add('hidden');
                this.startGame();
            });
        }

        this.infoBtn.addEventListener('click', () => {
            this.playSound('click');
            if (this.infoModal) this.infoModal.classList.remove('hidden');
        });

        if (this.closeInfoModal) {
            this.closeInfoModal.addEventListener('click', () => {
                this.playSound('click');
                this.infoModal.classList.add('hidden');
            });
        }
        
        if (this.muteBtn) {
            this.muteBtn.addEventListener('click', () => {
                this.playSound('click');
                this.toggleMute();
            });
        }

        if (this.loginBtn) {
            if (this.resetProgBtn) {
                this.resetProgBtn.addEventListener('click', () => this.resetProgress());
            }

            this.loginBtn.addEventListener('click', () => {
                this.playSound('click');
                this.handleLogin();
            });
        }

        if (this.floatingRewardBtn) {
            this.floatingRewardBtn.addEventListener('click', () => {
                this.playSound('click');
                this.showNewPlayerBonusModal();
            });
        }

        const homeCoinsBtn = document.querySelector('.home-coins-btn');
        if (homeCoinsBtn) {
            // Coin store navigation removed per user request
        }
        
        if (this.rewardAdBtn) {
            this.rewardAdBtn.addEventListener('click', () => {
                if (this.tutorialManager.active) return;
                this.playSound('click');
                this.watchRewardedAdForCoins();
            });
        }

        this.quitBtn.addEventListener('click', () => {
            if (this.tutorialManager.active) return;
            this.playSound('click');
            this.quitLevel();
        });

        this.bonusBtn.addEventListener('click', () => {
            if (this.tutorialManager.active) return;
            this.playSound('click');
            this.showBonusModal();
        });

        // Generic close modal handler for any .close-modal button
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                this.playSound('click');
                const modal = btn.closest('.modal');
                if (modal) modal.classList.add('hidden');
            });
        });

        this.bonusModal.addEventListener('click', (e) => {
            if (e.target === this.bonusModal) this.bonusModal.classList.add('hidden');
        });

        // Handle Escape key and Browser Back button
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const openModal = document.querySelector('.modal:not(.hidden)');
                if (openModal) {
                    openModal.classList.add('hidden');
                } else if (this.homeScreen && this.homeScreen.classList.contains('hidden')) {
                    this.quitLevel();
                }
            }
        });

        // Add popstate for mobile back button
        window.addEventListener('popstate', () => {
            const openModal = document.querySelector('.modal:not(.hidden)');
            if (openModal) {
                openModal.classList.add('hidden');
            } else if (this.homeScreen && this.homeScreen.classList.contains('hidden')) {
                this.quitLevel();
            }
        });
        
        // Push initial state for popstate to work
        history.pushState({ main: true }, "");
    }

    quitLevel() {
        this.stopIdleDetection();

        if (this.sdk && this.sdk.game && typeof this.sdk.game.gameplayStop === 'function') {
            try {
                this.sdk.game.gameplayStop();
            } catch (e) {}
        }
        this.tutorialManager.stop();
        this.currentLevelBonusFound = [];
        this.updateBonusBadge();
        
        // Hide game elements
        const header = document.querySelector('header');
        if (header) header.classList.remove('visible');
        
        const gameBoard = document.getElementById('game-board');
        if (gameBoard) gameBoard.classList.remove('visible');
        
        const uiLayer = document.getElementById('ui-layer');
        if (uiLayer) uiLayer.classList.remove('visible');
        
        const interactionArea = document.getElementById('interaction-area');
        if (interactionArea) interactionArea.classList.remove('visible');
        
        if (this.homeScreen) {
            this.homeScreen.classList.remove('hidden');
            this.updateFloatingRewardBtn();
        }

        // Reset state
        this.selectedLetters = [];
        this.wheelSvg.innerHTML = '';
        this.wordPreview.textContent = '';
        this.wordPreview.classList.remove('active');
        
        const letters = this.letterWheel.querySelectorAll('.wheel-letter');
        letters.forEach(l => l.classList.remove('selected'));
    }

    updateBonusBadge() {
        const count = this.currentLevelBonusFound.length;
        this.bonusBadge.textContent = count;
        // Always show the bonus button as requested
        this.bonusBtn.style.display = 'flex';
    }

    showBonusModal() {
        this.bonusList.innerHTML = '';
        if (this.currentLevelBonusFound.length === 0) {
            const empty = document.createElement('p');
            empty.textContent = 'No bonus words yet!';
            empty.style.color = '#6e4125';
            empty.style.width = '100%';
            empty.style.textAlign = 'center';
            empty.style.fontWeight = 'bold';
            empty.style.gridColumn = '1 / -1';
            this.bonusList.appendChild(empty);
        } else {
            this.currentLevelBonusFound.forEach(word => {
                const el = document.createElement('div');
                el.className = 'bonus-word-item';
                el.textContent = word;
                this.bonusList.appendChild(el);
            });
        }
        this.bonusModal.classList.remove('hidden');
    }

    spawnMagicParticles() {
        const startPos = this.wordPreview.getBoundingClientRect();
        const endPos = this.bonusBtn.getBoundingClientRect();

        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                const particle = document.createElement('div');
                particle.className = 'magic-particle';
                particle.innerHTML = '★';
                particle.style.left = `${startPos.left + startPos.width / 2}px`;
                particle.style.top = `${startPos.top}px`;
                document.body.appendChild(particle);

                // Random spread for "explosion" effect at start
                const spreadX = (Math.random() - 0.5) * 100;
                const spreadY = (Math.random() - 0.5) * 100;

                requestAnimationFrame(() => {
                    particle.style.transform = `translate(${spreadX}px, ${spreadY}px) scale(1.5)`;
                    
                    setTimeout(() => {
                        particle.style.left = `${endPos.left + endPos.width / 2}px`;
                        particle.style.top = `${endPos.top + endPos.height / 2}px`;
                        particle.style.transform = 'scale(0.5)';
                        particle.style.opacity = '0';
                        
                        setTimeout(() => {
                            particle.remove();
                            this.bonusBtn.classList.add('pulse-once');
                            setTimeout(() => this.bonusBtn.classList.remove('pulse-once'), 500);
                        }, 800);
                    }, 200);
                });
            }, i * 100);
        }
    }

    cacheLetterCenters() {
        const containerRect = this.letterWheel.getBoundingClientRect();
        this.letterCenters = Array.from(this.letterWheel.querySelectorAll('.wheel-letter')).map(btn => {
            const rect = btn.getBoundingClientRect();
            return {
                dom: btn,
                // Center in viewport coordinates
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
                // Center in wheel-container relative coordinates
                relX: (rect.left + rect.width / 2) - containerRect.left,
                relY: (rect.top + rect.height / 2) - containerRect.top
            };
        });
    }

    checkProximitySelection(currX, currY) {
        if (!this.isDragging || this.selectedLetters.length === 0) return;

        // Selection threshold (distance from letter center to pointer)
        const threshold = 35; 
        const thresholdSq = threshold * threshold;

        for (const center of this.letterCenters) {
            const btn = center.dom;
            const distSq = Math.pow(center.x - currX, 2) + Math.pow(center.y - currY, 2);

            if (distSq < thresholdSq) {
                // If it's the last selected letter, do nothing
                if (btn === this.selectedLetters[this.selectedLetters.length - 1]) {
                    continue;
                }

                // If it's the previous letter, undo last selection
                if (this.selectedLetters.length > 1 && btn === this.selectedLetters[this.selectedLetters.length - 2]) {
                    const last = this.selectedLetters.pop();
                    last.classList.remove('selected');
                    this.playSound('swipe');
                    this.showPreview();
                    continue;
                }

                // If it's already in the selection (but not the previous one), ignore to avoid jumps
                if (this.selectedLetters.includes(btn)) {
                    continue;
                }

                // Otherwise, add new letter
                this.selectedLetters.push(btn);
                btn.classList.add('selected');
                
                // Add pulse animation
                btn.classList.remove('pulse-once');
                void btn.offsetWidth; // Force reflow
                btn.classList.add('pulse-once');
                
                this.playSound('swipe');
                this.showPreview();
                
                // Haptic feedback if available
                if (window.navigator.vibrate) window.navigator.vibrate(10);
            }
        }
    }

    startGame(from = 'home') {
        this.gameFrom = from;
        this.startIdleDetection();
        this.lastWordFoundTime = Date.now();
        this.levelStartTime = Date.now();
        
        // Attempt to play music now that user interacted
        if (!this.isMuted) {
            this.bgm.play().catch(() => {});
        }

        if (this.isSDKInitialized && this.sdk && this.sdk.game && typeof this.sdk.game.gameplayStart === 'function') {
            try {
                console.log("SDK: gameplayStart");
                this.sdk.game.gameplayStart();
            } catch (e) {
                console.warn("SDK gameplayStart failed", e);
            }
        }
        if (this.homeScreen) this.homeScreen.classList.add('hidden');

        // Show game elements and reset animations
        document.querySelector('header').classList.remove('header-leaving');
        document.querySelector('header').classList.add('visible');
        
        const board = document.getElementById('game-board');
        board.classList.remove('game-leaving-top');
        board.classList.add('visible');
        
        const ia = document.getElementById('interaction-area');
        ia.classList.remove('game-leaving-bottom');
        ia.classList.add('visible');
        
        document.getElementById('ui-layer').classList.add('visible');
        
        // Refresh grid and wheel after visibility to ensure correct sizing and coordinates
        setTimeout(() => {
            this.renderGrid();
            this.renderWheel(this.currentLetters);
        }, 150);
        
        // Reset Level State ONLY if we are starting fresh or don't have progress yet
        // In most cases, foundWords and bonusWords were already restored in loadLevel -> restoreRevealedWords
        if (from !== 'splash' && from !== 'level_selector' && this.foundWords.length === 0) {
            this.foundWords = [];
            this.foundBonusWords = [];
            this.currentLevelBonusFound = [];
        }
        
        this.updateBonusBadge();
        this.selectedLetters = [];
        this.wordPreview.textContent = '';
        this.wordPreview.classList.remove('active', 'shake');
        
        // Clear previous grid and lines
        this.gridContainer.innerHTML = '';
        this.wheelSvg.innerHTML = '';
        
        const level = LEVELS[this.currentLevelIndex];
        
        this.renderGrid();
        // Re-render wheel now that it's visible to get correct coordinates
        this.renderWheel(level.letters);
        this.updateHintsDisplay();
        
        // Ensure tutorial starts when game is truly started
        setTimeout(() => {
            this.tutorialManager.start();
        }, 100);
    }

    showToast(message) {
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        // Clean up existing toast before showing new one
        const existingToast = container.querySelector('.toast-message');
        if (existingToast) {
            existingToast.remove();
        }

        const toast = document.createElement('div');
        toast.className = 'toast-message';
        
        toast.innerHTML = `<span class="toast-text">${message}</span>`;
        
        container.appendChild(toast);
        
        // Trigger animation
        requestAnimationFrame(() => {
            toast.classList.add('active');
        });

        setTimeout(() => {
            toast.classList.remove('active');
            setTimeout(() => toast.remove(), 400);
        }, 2000);
    }

    showMessage(text, type = 'success') {
        const msg = document.createElement('div');
        msg.className = type === 'bonus' ? 'bonus-text' : 
                     type === 'info' ? 'bonus-text' : 'success-text';
        msg.textContent = text;
        this.messageContainer.appendChild(msg);
        setTimeout(() => msg.remove(), 1000);
    }

    startSelection(element) {
        this.cacheLetterCenters(); // Ensure coordinates are fresh
        this.isDragging = true;
        this.selectedLetters = [element];
        element.classList.add('selected');
        this.playSound('swipe');
        this.showPreview();
        
        if (window.navigator.vibrate) window.navigator.vibrate(10);
    }

    showPreview() {
        const word = this.selectedLetters.map(el => el.textContent).join('');
        this.wordPreview.textContent = word;
        if (word.length > 0) {
            this.wordPreview.classList.add('active');
        } else {
            this.wordPreview.classList.remove('active');
        }
    }

    updateWheelLines(currX, currY) {
        this.wheelSvg.innerHTML = '';
        if (this.selectedLetters.length === 0) return;

        const containerRect = this.letterWheel.getBoundingClientRect();
        const svgBox = this.wheelSvg.viewBox.baseVal;
        const scaleX = svgBox.width / containerRect.width;
        const scaleY = svgBox.height / containerRect.height;

        // Lines between selected letters
        for (let i = 0; i < this.selectedLetters.length - 1; i++) {
            const startBtn = this.selectedLetters[i];
            const endBtn = this.selectedLetters[i+1];
            
            const startCenter = this.letterCenters.find(lc => lc.dom === startBtn);
            const endCenter = this.letterCenters.find(lc => lc.dom === endBtn);
            
            if (startCenter && endCenter) {
                this.drawLine(
                    startCenter.relX * scaleX,
                    startCenter.relY * scaleY,
                    endCenter.relX * scaleX,
                    endCenter.relY * scaleY
                );
            }
        }

        // Line from last letter to current pointer
        const lastBtn = this.selectedLetters[this.selectedLetters.length - 1];
        const lastCenter = this.letterCenters.find(lc => lc.dom === lastBtn);
        if (lastCenter) {
            this.drawLine(
                lastCenter.relX * scaleX,
                lastCenter.relY * scaleY,
                (currX - containerRect.left) * scaleX,
                (currY - containerRect.top) * scaleY
            );
        }
    }

    drawLine(x1, y1, x2, y2) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        this.wheelSvg.appendChild(line);
    }

    endSelection() {
        this.resetIdleTimer();
        this.isDragging = false;
        const word = this.selectedLetters.map(el => el.textContent).join('');
        const selectedDoms = [...this.selectedLetters];
        this.checkWord(word, selectedDoms);

        this.selectedLetters.forEach(el => el.classList.remove('selected'));
        this.selectedLetters = [];
        this.wordPreview.classList.remove('active');
        this.wheelSvg.innerHTML = '';
    }

    checkWord(word, selectedDoms = []) {
        if (word.length < 2) return;
        
        const wordMatch = this.levelWords.find(w => w.word === word);
        const level = LEVELS[this.currentLevelIndex];
        
        if (wordMatch) {
            if (this.foundWords.includes(word)) {
                this.showMessage('Already Found!', 'info');
                this.triggerShake();
                this.playSound('invalid');
                if (window.navigator.vibrate) window.navigator.vibrate(30);
                return;
            }
            
            const praises = [
                'Amazing!', 'Excellent!', 'Fantastic!', 'Brilliant!', 
                'Great!', 'Well Done!', 'Awesome!', 'Perfect!',
                'Spectacular!', 'Superb!', 'Marvelous!', 'Incredible!',
                'Outstanding!', 'Terrific!', 'Magnificent!', 'Genius!',
                'Fabulous!', 'Phenomenal!', 'Bravo!', 'Sensational!'
            ];
            const randomPraise = praises[Math.floor(Math.random() * praises.length)];
            
            this.foundWords.push(word);
            this.playSound('valid');
            this.speakMessage(randomPraise);
            this.showMessage(randomPraise, 'success');
            this.lastWordFoundTime = Date.now();

            if (this.tutorialManager.active) {
                this.tutorialManager.notifyWordFound(word);
            }

            // Save progress
            if (!this.levelProgress[this.currentLevelIndex]) {
                this.levelProgress[this.currentLevelIndex] = { foundWords: [], bonusWordsFound: [], revealedCells: [] };
            }
            if (!this.levelProgress[this.currentLevelIndex].foundWords) {
                this.levelProgress[this.currentLevelIndex].foundWords = [];
            }
            if (!this.levelProgress[this.currentLevelIndex].foundWords.includes(word)) {
                this.levelProgress[this.currentLevelIndex].foundWords.push(word);
                this.saveToStorage();
            }
            
            // Start the flying animation
            this.flyLettersToGrid(wordMatch, selectedDoms);

            // Trigger Meaning Tutorial if it's Level 3 and not seen yet
            const currentLevel = LEVELS[this.currentLevelIndex];
            const levelNum = currentLevel ? currentLevel.level : (this.currentLevelIndex + 1);
            
            if (levelNum === 3 && !this.hasSeenMeaningTutorial && !this.tutorialManager.active) {
                console.log("Triggering Meaning Tutorial for Level 3...");
                // Wait for the word to be revealed on the grid first
                setTimeout(() => {
                    this.tutorialManager.showMeaningTutorial(wordMatch);
                }, 1000);
            }
        } else if (level.bonusWords && level.bonusWords.includes(word)) {
            if (this.foundBonusWords.includes(word)) {
                this.showMessage('Already Found!', 'info');
                this.triggerShake();
                this.playSound('invalid');
                if (window.navigator.vibrate) window.navigator.vibrate(30);
            } else {
                this.foundBonusWords.push(word);
                this.currentLevelBonusFound.push(word);
                this.updateBonusBadge();
                this.spawnMagicParticles();
                this.playSound('valid');
                this.lastWordFoundTime = Date.now();
                
                this.coins += 25;
                this.updateHintsDisplay();
                this.speakMessage('Bonus Word!');
                this.showMessage('Bonus Word! +25', 'bonus');

                // Trigger tutorial for bonus word if not seen yet
                if (!this.hasSeenBonusWordTutorial) {
                    this.tutorialManager.showBonusWordTutorial();
                }
                
                // Save progress
                if (!this.levelProgress[this.currentLevelIndex]) {
                    this.levelProgress[this.currentLevelIndex] = { bonusWordsFound: [] };
                }
                if (!this.levelProgress[this.currentLevelIndex].bonusWordsFound.includes(word)) {
                    this.levelProgress[this.currentLevelIndex].bonusWordsFound.push(word);
                    this.saveToStorage();
                }
            }
        } else {
            this.triggerShake();
            this.playSound('invalid');
            if (window.navigator.vibrate) window.navigator.vibrate(50);
            
            // Trigger tutorial for hints/ads if not seen yet
            if (!this.hasSeenHintTutorial && !this.tutorialManager.active) {
                this.tutorialManager.showHintTutorial();
            }
        }
    }

    triggerShake() {
        this.wordPreview.classList.add('shake', 'active');
        setTimeout(() => {
            this.wordPreview.classList.remove('shake');
            if (!this.isDragging) this.wordPreview.classList.remove('active');
        }, 400);
    }

    revealWord(wordObj) {
        wordObj.cells.forEach(cell => {
            this.revealCell(cell);
        });
    }

    flyLettersToGrid(wordObj, selectedDoms) {
        if (!selectedDoms || selectedDoms.length === 0) {
            this.revealWord(wordObj);
            return;
        }
        
        let revealsCompleted = 0;
        const totalCells = wordObj.cells.length;

        wordObj.cells.forEach((gridCell, index) => {
            const wheelEl = selectedDoms[index];
            if (!wheelEl) {
                // If mismatch for some reason, just reveal
                this.revealCell(gridCell);
                revealsCompleted++;
                if (revealsCompleted === totalCells) this.checkLevelCompletion();
                return;
            }
            
            const wheelRect = wheelEl.getBoundingClientRect();
            const gridRect = gridCell.dom.getBoundingClientRect();
            
            // Create flying letter
            const flyer = document.createElement('div');
            flyer.className = 'flying-letter';
            flyer.textContent = wheelEl.textContent;
            
            // Copy styles from the wheel letter
            const computedStyle = window.getComputedStyle(wheelEl);
            flyer.style.width = `${wheelRect.width}px`;
            flyer.style.height = `${wheelRect.height}px`;
            flyer.style.left = `${wheelRect.left}px`;
            flyer.style.top = `${wheelRect.top}px`;
            flyer.style.fontSize = computedStyle.fontSize;
            flyer.style.lineHeight = computedStyle.lineHeight;
            
            document.body.appendChild(flyer);
            
            // Staggered launch
            const delay = index * 100;
            setTimeout(() => {
                flyer.classList.add('moving');
                flyer.style.left = `${gridRect.left}px`;
                flyer.style.top = `${gridRect.top}px`;
                flyer.style.width = `${gridRect.width}px`;
                flyer.style.height = `${gridRect.height}px`;
                flyer.style.transform = 'rotate(720deg) scale(1.1)';
                
                // Spawn magic trail
                const trailInterval = setInterval(() => {
                    const rect = flyer.getBoundingClientRect();
                    this.spawnTinySparkle(rect.left + rect.width / 2, rect.top + rect.height / 2);
                }, 40);
                
                setTimeout(() => {
                    clearInterval(trailInterval);
                    flyer.remove();
                    this.revealCell(gridCell);
                    revealsCompleted++;
                    
                    // Destination impact effect
                    for(let i = 0; i < 6; i++) {
                        this.spawnTinySparkle(gridRect.left + gridRect.width / 2, gridRect.top + gridRect.height / 2, true);
                    }

                    // Check completion after all staggered animations finish
                    if (revealsCompleted === totalCells) {
                        this.checkLevelCompletion();
                    }
                }, 600);
            }, delay);
        });
    }

    revealCell(cell) {
        cell.dom.classList.remove('hint-pulse');
        if (cell.isRevealed) return;
        cell.dom.classList.remove('hidden');
        cell.dom.classList.add('revealed');
        cell.dom.classList.add('animate');
        cell.isRevealed = true;

        if (cell.hasStar && cell.starDom) {
            this.handleStarCollection(cell);
        }

        // Revealed cell handling
        cell.dom.classList.add('clickable');
        cell.dom.addEventListener('click', () => {
            this.showWordMeaningFromCell(cell.r, cell.c);
        });
    }

    handleStarCollection(cell) {
        const starDom = cell.starDom;
        cell.starDom = null; // Prevent double trigger
        
        // Mark as collected in progress
        if (!this.levelProgress[this.currentLevelIndex]) {
            this.levelProgress[this.currentLevelIndex] = { collectedStars: [] };
        }
        if (!this.levelProgress[this.currentLevelIndex].collectedStars) {
            this.levelProgress[this.currentLevelIndex].collectedStars = [];
        }
        
        this.levelProgress[this.currentLevelIndex].collectedStars.push({r: cell.r, c: cell.c});
        this.saveToStorage();

        // Animation logic
        this.animateStarToCounter(starDom);
    }

    animateStarToCounter(starDom) {
        const starRect = starDom.getBoundingClientRect();
        const coinCounter = document.getElementById('game-coin-count') || document.querySelector('.stat-bubble.coins');
        if (!coinCounter) return;
        
        const targetRect = coinCounter.getBoundingClientRect();

        // Create flying star
        const flyer = document.createElement('div');
        flyer.className = 'flying-star';
        flyer.innerHTML = '★';
        flyer.style.left = `${starRect.left}px`;
        flyer.style.top = `${starRect.top}px`;
        flyer.style.width = `${starRect.width}px`;
        flyer.style.height = `${starRect.height}px`;
        
        document.body.appendChild(flyer);

        // Hide original
        starDom.style.display = 'none';

        // Animate
        requestAnimationFrame(() => {
            flyer.style.transition = 'all 1.2s cubic-bezier(0.6, -0.28, 0.735, 0.045)';
            flyer.style.left = `${targetRect.left + targetRect.width / 2 - 12}px`;
            flyer.style.top = `${targetRect.top + targetRect.height / 2 - 12}px`;
            flyer.style.transform = 'scale(1.5) rotate(1080deg)';
            flyer.style.opacity = '0.5';

            // Particles
            const pInterval = setInterval(() => {
                const r = flyer.getBoundingClientRect();
                this.spawnTinySparkle(r.left + r.width/2, r.top + r.height/2);
            }, 60);

            setTimeout(() => {
                clearInterval(pInterval);
                flyer.remove();
                
                // Add coins
                this.coins += 50;
                this.updateHintsDisplay();
                this.playSound('bonus');
                this.speakMessage('Star Bonus!');
                this.showMessage('Star Bonus! +50', 'success');
                
                // Coin impact effect
                for(let i = 0; i < 10; i++) {
                    this.spawnTinySparkle(targetRect.left + targetRect.width/2, targetRect.top + targetRect.height/2, true);
                }
                
                // Pulse original coin counter
                const bubble = coinCounter.closest('.stat-bubble') || coinCounter;
                bubble.classList.add('pulse-once');
                setTimeout(() => bubble.classList.remove('pulse-once'), 600);
                
            }, 1200);
        });
    }

    spawnTinySparkle(x, y, burst = false) {
        const sparkle = document.createElement('div');
        sparkle.className = 'magic-sparkle';
        const icons = ['✦', '★', '✧', '♦'];
        sparkle.innerHTML = icons[Math.floor(Math.random() * icons.length)];
        
        sparkle.style.left = `${x}px`;
        sparkle.style.top = `${y}px`;
        sparkle.style.fontSize = burst ? `${Math.random() * 20 + 20}px` : `${Math.random() * 10 + 10}px`;
        
        document.body.appendChild(sparkle);
        
        if (burst) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * 60 + 20;
            const tx = Math.cos(angle) * dist;
            const ty = Math.sin(angle) * dist;
            
            requestAnimationFrame(() => {
                sparkle.style.transform = `translate(${tx}px, ${ty}px) scale(0)`;
                sparkle.style.opacity = '0';
            });
        } else {
            const tx = (Math.random() - 0.5) * 20;
            const ty = (Math.random() - 0.5) * 20;
            
            requestAnimationFrame(() => {
                sparkle.style.transform = `translate(${tx}px, ${ty}px) scale(0)`;
                sparkle.style.opacity = '0';
            });
        }
        
        setTimeout(() => sparkle.remove(), 800);
    }

    async nextLevel() {
        console.log("SDK EVENT: Handing level completion for index:", this.currentLevelIndex);
        if (this.tutorialManager.active) this.tutorialManager.stop();
        console.log("Entering nextLevel, current index:", this.currentLevelIndex);
        
        // gameplayStop should be called when finishing the gameplay loop
        if (this.isSDKInitialized && this.sdk && this.sdk.game && typeof this.sdk.game.gameplayStop === 'function') {
            try {
                console.log("SDK: gameplayStop (nextLevel)");
                this.sdk.game.gameplayStop();
            } catch (e) {
                console.warn("SDK gameplayStop failed", e);
            }
        }
        
        try {
            this.showCelebration();
        } catch (e) {
            console.error("Celebration failed", e);
            // Fallback: finalize immediately if UI fails
            this.finalizeLevelComplete();
        }
    }

    showCelebration() {
        console.log("Showing celebration...");
        this.playSound('celebrate');
        
        if (this.bgm) {
            this.bgm.volume = 0.05;
        }
        
        // Trigger leaving animation for gameplay elements
        document.getElementById('game-board').classList.add('game-leaving-top');
        document.getElementById('interaction-area').classList.add('game-leaving-bottom');
        document.querySelector('header').classList.add('header-leaving');

        // Delay to let the exit animations be visible before overlay covers the screen
        setTimeout(() => {
            const startTime = this.levelStartTime || Date.now();
            const timeTakenMs = Date.now() - startTime;
            const seconds = Math.max(1, Math.floor(timeTakenMs / 1000));
            const minutes = Math.floor(seconds / 60);
            const displayTime = minutes > 0 ? `${minutes}m ${seconds % 60}s` : `${seconds}s`;
            
            const bonusCount = (this.currentLevelBonusFound || []).length;
            const coinsEarned = 100;
            
            const currentProgress = this.progressLevelsCount || 0;
            const nextProgress = (currentProgress + 1);
            const isProgressFull = nextProgress >= 5;
            
            const container = document.getElementById('game-container') || document.body;
            const overlay = document.createElement('div');
            overlay.id = 'completion-overlay';
            overlay.className = 'celebration-overlay';
            overlay.innerHTML = `
                <div class="celebration-card">
                    <div class="celeb-header-group">
                        <div class="celeb-sunburst"></div>
                        <h2 class="celeb-title">EXCELLENT!</h2>
                        <p class="celeb-subtitle">LEVEL COMPLETE</p>
                    </div>
                    
                    <div class="celeb-stats-container">
                        <div class="celeb-stats">
                            <div class="celeb-stat-item">
                                <span class="celeb-stat-label">Time</span>
                                <span class="celeb-stat-value">${displayTime}</span>
                            </div>
                            <div class="celeb-stat-item">
                                <span class="celeb-stat-label">Bonus</span>
                                <span class="celeb-stat-value">${bonusCount}</span>
                            </div>
                        </div>

                        <div class="celeb-progress-container">
                            <span class="celeb-progress-label">GIFT PROGRESS</span>
                            <div class="celeb-progress-track">
                                <div class="celeb-progress-fill" style="width: ${(currentProgress / 5) * 100}%"></div>
                                <div class="celeb-gift-icon">
                                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v10H4V12"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>
                                </div>
                            </div>
                        </div>

                        <div class="celeb-reward-badge">
                            <div class="reward-glow"></div>
                            <span class="celeb-stat-label">Reward</span>
                            <div class="celeb-reward-text">
                                <svg viewBox="0 0 24 24" width="45" height="45" fill="#ffd700" stroke="#b38f00" stroke-width="1.5">
                                    <circle cx="12" cy="12" r="10"/>
                                    <text x="12" y="16" text-anchor="middle" font-size="11" font-weight="bold" fill="#b38f00">$</text>
                                </svg>
                                +${coinsEarned}
                            </div>
                        </div>
                    </div>
                    
                    <div class="celeb-actions">
                        <button id="double-reward-btn" class="celeb-btn-ad">
                            <span class="btn-icon">
                                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M5 3l14 9-14 9V3z"/></svg>
                            </span> DOUBLE REWARD
                        </button>
                        <button id="next-level-btn-celeb" class="celeb-btn-secondary">CLAIM REWARD</button>
                    </div>
                </div>
            `;
            container.appendChild(overlay);

            // Animate progress bar filling with sound
            setTimeout(() => {
                const bar = overlay.querySelector('.celeb-progress-fill');
                const progressContainer = overlay.querySelector('.celeb-progress-container');
                
                if (bar) {
                    bar.style.width = `${(nextProgress / 5) * 100}%`;
                    
                    let pulses = 0;
                    const totalPulses = 6;
                    const soundInterval = setInterval(() => {
                        this.playSound('click');
                        pulses++;
                        if (pulses >= totalPulses) clearInterval(soundInterval);
                    }, 150);
                }

                if (isProgressFull && progressContainer) {
                    progressContainer.classList.add('full');
                    
                    setTimeout(() => {
                        this.handleGiftClaimSequence(overlay);
                    }, 1500);
                }
            }, 600);

            const nextBtn = document.getElementById('next-level-btn-celeb');
            if (nextBtn) {
                nextBtn.addEventListener('click', async () => {
                    if (isProgressFull) return; // Wait for claim if it's full

                    this.progressLevelsCount = nextProgress;
                    overlay.remove();
                    this.coins += coinsEarned;

                    // Restore gameplay visibility
                    document.getElementById('game-board').classList.remove('game-leaving-top');
                    document.getElementById('interaction-area').classList.remove('game-leaving-bottom');
                    document.querySelector('header').classList.remove('header-leaving');

                    this.finalizeLevelComplete();
                });
            }

            const doubleBtn = document.getElementById('double-reward-btn');
            if (doubleBtn) {
                doubleBtn.addEventListener('click', () => {
                if (isProgressFull || this.isAdShowing) return;
                
                if (this.sdk && this.sdk.ad) {
                    this.isAdShowing = true;
                    try {
                        this.sdk.ad.requestAd('rewarded', {
                            adStarted: () => {
                                console.log('Double reward ad started');
                            },
                            adFinished: () => {
                                this.isAdShowing = false;
                                console.log('Double reward ad finished');
                                this.watchedRewardAdInLastLevel = true;
                                this.progressLevelsCount = nextProgress;
                                overlay.remove();
                                this.coins += (coinsEarned * 2);

                                // Restore gameplay visibility
                                document.getElementById('game-board').classList.remove('game-leaving-top');
                                document.getElementById('interaction-area').classList.remove('game-leaving-bottom');
                                document.querySelector('header').classList.remove('header-leaving');

                                this.finalizeLevelComplete();
                            },
                            adError: () => {
                                this.isAdShowing = false;
                                console.warn('Ad error, giving reward anyway');
                                this.watchedRewardAdInLastLevel = true;
                                this.progressLevelsCount = nextProgress;
                                overlay.remove();
                                this.coins += (coinsEarned * 2);

                                // Restore gameplay visibility - matching adFinished
                                document.getElementById('game-board').classList.remove('game-leaving-top');
                                document.getElementById('interaction-area').classList.remove('game-leaving-bottom');
                                document.querySelector('header').classList.remove('header-leaving');
                                
                                this.finalizeLevelComplete();
                            }
                        });
                    } catch (e) {
                        this.isAdShowing = false;
                        console.warn('Rewarded ad failed', e);
                        nextBtn.click();
                    }
                } else {
                    // Fallback
                    nextBtn.click();
                }
            });
            }
        }, 800);
    }

    handleGiftClaimSequence(overlay) {
        const statsContainer = overlay.querySelector('.celeb-stats-container');
        const card = overlay.querySelector('.celebration-card');
        const titleGroup = overlay.querySelector('.celeb-header-group');
        const actionsGroup = overlay.querySelector('.celeb-actions');
        
        // Hide previous content with a smooth transition
        const hideStyle = {
            transition: 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
            opacity: '0',
            transform: 'scale(0.9) translateY(-20px)',
            pointerEvents: 'none'
        };

        if (statsContainer) Object.assign(statsContainer.style, hideStyle);
        if (titleGroup) Object.assign(titleGroup.style, hideStyle);
        if (actionsGroup) Object.assign(actionsGroup.style, hideStyle);
        
        setTimeout(() => {
            card.innerHTML = '';
            this.playSound('celebrate');
            
            const giftSequence = document.createElement('div');
            giftSequence.className = 'gift-box-center';
            giftSequence.innerHTML = `
                <div class="celeb-header-group" style="margin-bottom: 0;">
                    <div class="celeb-sunburst"></div>
                    <div class="crazygames-badge" style="transform: rotate(-3deg) translateY(0); margin-bottom: 10px;">CrazyGames</div>
                    <h2 class="celeb-title" style="letter-spacing: 2px; font-weight: 950; text-transform: uppercase; font-size: 2.2rem; margin: 5px 0;">Coin Treasure</h2>
                    <p class="celeb-subtitle" style="color: #ffd700; font-weight: 800; font-size: 0.9rem; letter-spacing: 3px;">MAGNIFICENT REWARD!</p>
                </div>

                <div class="large-gift-box-container" style="display: flex; justify-content: center; align-items: center; position: relative;">
                    <div class="glow-effect" style="position: absolute; width: 250px; height: 250px; background: radial-gradient(circle, rgba(255, 215, 0, 0.3) 0%, transparent 70%); border-radius: 50%; filter: blur(30px); animation: giftGlowPulse 2s infinite alternate;"></div>
                    <div class="large-gift-box active-gift" id="main-mystery-gift" style="animation: giftTada 1.5s infinite; cursor: pointer; z-index: 5;">
                        <svg viewBox="0 0 24 24" fill="#f1c40f" style="width: 100%; height: 100%; filter: drop-shadow(0 15px 30px rgba(0,0,0,0.4));">
                            <path d="M20,6H17.82A3,3,0,0,0,12,4.5,3,3,0,0,0,6.18,6H4A2,2,0,0,0,2,8v3a2,2,0,0,0,1,1.72V19a2,2,0,0,0,2,2H19a2,2,0,0,0,2,-2V12.72A2,2,0,0,0,22,11V8A2,2,0,0,0,20,6ZM15,6a1,1,0,1,1,1,1A1,1,0,0,1,15,6ZM8,6a1,1,0,1,1,1,1A1,1,0,0,1,8,6ZM4,8H11v3H4V8ZM19,19H5V13H19V19Zm1,-8H13V8h7v3Z"/>
                        </svg>
                    </div>
                </div>
                
                <div class="gift-reveal-container" style="text-align: center; width: 100%;">
                    <p style="color: #fff; opacity: 0.9; margin-bottom: 25px; font-size: 1rem; font-weight: 600; line-height: 1.5; padding: 0 20px;">Open this amazing chest to claim a massive coin reward!</p>
                    
                    <div class="celeb-actions" style="display: flex; flex-direction: column; align-items: center; gap: 15px; width: 100%;">
                        <button id="claim-gift-btn-ad" class="premium-btn" style="display: flex; align-items: center; justify-content: center; gap: 15px; padding: 18px 30px; border-radius: 50px; font-family: 'Outfit', sans-serif;">
                            <span class="btn-icon">
                                <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M5 3l14 9-14 9V3z"/></svg>
                            </span>
                            <div style="display: flex; flex-direction: column; align-items: flex-start; text-align: left;">
                                <span style="font-size: 0.7rem; font-weight: 800; opacity: 0.9; line-height: 1.1; letter-spacing: 1px;">WATCH TO OPEN</span>
                                <span style="font-size: 1.3rem; font-weight: 950; line-height: 1.1; letter-spacing: 1px;">2,300 COINS</span>
                            </div>
                        </button>
                        <button id="skip-gift-btn" class="celeb-btn-secondary">NO THANKS (GET 100)</button>
                    </div>
                </div>
            `;
            card.appendChild(giftSequence);
            
            const claimAdBtn = document.getElementById('claim-gift-btn-ad');
            const skipBtn = document.getElementById('skip-gift-btn');
            const giftBox = document.getElementById('main-mystery-gift');

            const handleClaim = () => {
                if (this.isAdShowing) return;
                this.playSound('click');
                
                if (this.isSDKInitialized && this.sdk && this.sdk.ad) {
                    this.isAdShowing = true;
                    try {
                        this.sdk.ad.requestAd('rewarded', {
                            adStarted: () => {
                                console.log("Chest reward ad started");
                                giftBox.style.animation = 'giftOpen 0.5s forwards';
                            },
                            adFinished: () => {
                                this.isAdShowing = false;
                                this.rewardGift(2200 + 100, overlay);
                            },
                            adError: (error) => {
                                this.isAdShowing = false;
                                console.error("Chest reward ad error", error);
                                // Give the full intended reward even on failure
                                this.rewardGift(2200 + 100, overlay);
                            }
                        });
                    } catch (e) {
                        this.isAdShowing = false;
                        this.rewardGift(2200 + 100, overlay);
                    }
                } else {
                    giftBox.style.animation = 'giftOpen 0.5s forwards';
                    setTimeout(() => this.rewardGift(2300, overlay), 500);
                }
            };

            claimAdBtn.addEventListener('click', handleClaim);
            giftBox.addEventListener('click', handleClaim);

            skipBtn.addEventListener('click', () => {
                this.rewardGift(100, overlay, false);
            });
        }, 600);
    }

    rewardGift(amount, overlay, isClaimed = true) {
        if (!overlay || !overlay.parentElement) return; // Prevent double reward if already removed
        
        if (isClaimed) {
            this.playSound('valid');
        }
        
        this.coins += amount;
        this.progressLevelsCount = 0;
        this.watchedRewardAdInLastLevel = (amount > 100);
        
        // Restore gameplay visibility
        document.getElementById('game-board').classList.remove('game-leaving-top');
        document.getElementById('interaction-area').classList.remove('game-leaving-bottom');
        const header = document.querySelector('header');
        if (header) header.classList.remove('header-leaving');
        
        overlay.remove();
        this.finalizeLevelComplete();
    }

    async finalizeLevelComplete() {
        if (this.bgm) {
            this.bgm.volume = 0.3;
        }

        // happyTime should be called when the level is fully completed successfully
        if (this.isSDKInitialized && this.sdk && this.sdk.game && typeof this.sdk.game.happyTime === 'function') {
            try {
                console.log("SDK: happyTime (level complete finalized)");
                this.sdk.game.happyTime();
            } catch (e) {
                console.warn("SDK happyTime failed", e);
            }
        }
        
        this.updateHintsDisplay();
        const board = document.getElementById('game-board');
        const ia = document.getElementById('interaction-area');
        const header = document.querySelector('header');
        const uiLayer = document.getElementById('ui-layer');

        // Midroll Ad Logic
        this.midrollLevelCounter++;
        if (this.midrollLevelCounter >= 7) {
            this.midrollLevelCounter = 0;
            if (!this.watchedRewardAdInLastLevel) {
                if (this.sdk && this.sdk.ad) {
                    try {
                        this.sdk.ad.requestAd('interstitial', {
                            adStarted: () => console.log("Interstitial started"),
                            adFinished: () => console.log("Interstitial finished"),
                            adError: (err) => console.log("Interstitial error", err)
                        });
                    } catch (e) {
                        console.warn("Midroll ad failed", e);
                    }
                }
            } else {
                console.log("Skipping midroll because rewarded ad was watched in this level");
            }
        }
        
        // Reset reward ad flag for the next level
        this.watchedRewardAdInLastLevel = false;

        // Ensure all leaving animations are reset and hide them to prepare for entrance
        board.classList.remove('visible', 'game-leaving-top');
        ia.classList.remove('visible', 'game-leaving-bottom');
        header.classList.remove('visible', 'header-leaving');
        uiLayer.classList.remove('visible');
        
        this.currentLevelIndex++;
        this.maxLevelReached = Math.max(this.maxLevelReached, this.currentLevelIndex);
        this.saveToStorage();
        
        if (this.currentLevelIndex >= LEVELS.length) {
            this.currentLevelIndex = 0;
            this.saveToStorage();
            this.returnToHome();
        } else {
            this.loadLevel(this.currentLevelIndex);
            
            if (this.isSDKInitialized && this.sdk && this.sdk.game && typeof this.sdk.game.gameplayStart === 'function') {
                try {
                    console.log("SDK: gameplayStart (reload/next)");
                    this.sdk.game.gameplayStart();
                } catch(e) {}
            }

            // Trigger the entrance slide-in animations
            setTimeout(() => {
                board.classList.add('visible');
                ia.classList.add('visible');
                header.classList.add('visible');
                uiLayer.classList.add('visible');
                
                // Re-render grid and wheel now that board is visible and dimensions are accurate
                this.renderGrid();
                this.renderWheel(this.currentLetters);
                
                // Trigger tutorial check for the new level
                setTimeout(() => {
                    this.tutorialManager.start();
                }, 100);
            }, 150);
        }
    }
    
    returnToHome() {
        if (this.isSDKInitialized && this.sdk && this.sdk.game && typeof this.sdk.game.gameplayStop === 'function') {
            try {
                console.log("SDK: gameplayStop (return to home)");
                this.sdk.game.gameplayStop();
            } catch (e) {}
        }
        this.updateHomeRankDisplay();
        const header = document.querySelector('header');
        if (header) header.classList.remove('visible');
        
        const gameBoard = document.getElementById('game-board');
        if (gameBoard) gameBoard.classList.remove('visible');
        
        const uiLayer = document.getElementById('ui-layer');
        if (uiLayer) uiLayer.classList.remove('visible');
        
        const interactionArea = document.getElementById('interaction-area');
        if (interactionArea) interactionArea.classList.remove('visible');
        
        if (this.homeScreen) this.homeScreen.classList.remove('hidden');
    }

    shuffleLetters() {
        if (!this.canShuffle) return;
        
        this.playSound('shuffle');
        const level = LEVELS[this.currentLevelIndex];
        
        // Trigger button and wheel animations
        this.shuffleBtn.classList.add('shuffle-anim');
        this.letterWheel.classList.add('shuffle-wheel-anim');
        
        // Disable shuffle button and start cooldown
        this.canShuffle = false;
        this.shuffleBtn.disabled = true;
        this.shuffleBtn.style.position = 'relative';
        
        // Create or get cooldown overlay
        let cooldownOverlay = this.shuffleBtn.querySelector('.cooldown-overlay');
        if (!cooldownOverlay) {
            cooldownOverlay = document.createElement('div');
            cooldownOverlay.className = 'cooldown-overlay';
            this.shuffleBtn.appendChild(cooldownOverlay);
        }
        
        let timeLeft = 5;
        cooldownOverlay.textContent = timeLeft;
        cooldownOverlay.style.display = 'flex';
        
        const countdownInterval = setInterval(() => {
            timeLeft--;
            if (timeLeft > 0) {
                cooldownOverlay.textContent = timeLeft;
            } else {
                clearInterval(countdownInterval);
            }
        }, 1000);

        this.shuffleCooldownTimer = setTimeout(() => {
            this.canShuffle = true;
            this.shuffleBtn.disabled = false;
            cooldownOverlay.style.display = 'none';
            this.shuffleCooldownTimer = null;
        }, 5000);
        
        setTimeout(() => {
            this.shuffleBtn.classList.remove('shuffle-anim');
            this.letterWheel.classList.remove('shuffle-wheel-anim');
        }, 600);

        const shuffled = [...level.letters].sort(() => Math.random() - 0.5);
        this.renderWheel(shuffled);
    }

    useHint() {
        if (this.coins >= 240) {
            const unrevealed = [];
            this.levelWords.forEach(w => {
                w.cells.forEach(cell => {
                    if (!cell.isRevealed) {
                        unrevealed.push(cell);
                    }
                });
            });

            if (unrevealed.length > 0) {
                this.coins -= 240;
                this.playSound('hint');
                const randomCell = unrevealed[Math.floor(Math.random() * unrevealed.length)];
                
                // Use the standard revealCell to ensure star collection
                this.revealCell(randomCell);
                
                // Add specific hint feedback pulse
                randomCell.dom.classList.add('hint-pulse');

                // Save progress
                if (!this.levelProgress[this.currentLevelIndex]) {
                    this.levelProgress[this.currentLevelIndex] = { foundWords: [], bonusWordsFound: [], revealedCells: [] };
                }
                if (!this.levelProgress[this.currentLevelIndex].revealedCells) {
                    this.levelProgress[this.currentLevelIndex].revealedCells = [];
                }
                const cellKey = `${randomCell.r}_${randomCell.c}`;
                if (!this.levelProgress[this.currentLevelIndex].revealedCells.includes(cellKey)) {
                    this.levelProgress[this.currentLevelIndex].revealedCells.push(cellKey);
                }
                
                // Remove hint pulse after some time
                setTimeout(() => {
                    if (randomCell.dom) {
                        randomCell.dom.classList.remove('hint-pulse');
                    }
                }, 4500);

                this.saveToStorage();
                this.updateHintsDisplay();
                
                // Check if level completed via hints
                this.checkLevelCompletion();
            }
        } else {
            this.showToast('Not enough coins! Need 240.');
        }
    }

    updateHintsDisplay() {
        if (this.coinCountDisplay) this.coinCountDisplay.textContent = this.coins;
        if (this.gameCoinCountDisplay) this.gameCoinCountDisplay.textContent = this.coins;
        this.saveToStorage();
    }

    updateHomeRankDisplay() {
        if (this.homeRankStat) {
            const levelNum = LEVELS[this.currentLevelIndex] ? LEVELS[this.currentLevelIndex].level : (this.currentLevelIndex + 1);
            this.homeRankStat.textContent = `Level ${levelNum}`;
        }
    }

    updateAdCooldownUI() {
        const now = Date.now();
        const timePassed = now - (this.lastAdTime || 0);
        const remaining = Math.max(0, this.adCooldownDuration - timePassed);
        const seconds = Math.ceil(remaining / 1000);

        if (this.rewardAdBtn) {
            const btn = this.rewardAdBtn;
            const timerEl = btn.querySelector('.cooldown-timer');
            if (remaining > 0) {
                btn.classList.add('cooldown-active');
                if (!timerEl) {
                    const el = document.createElement('span');
                    el.className = 'cooldown-timer';
                    btn.appendChild(el);
                    el.textContent = `${seconds}s`;
                } else {
                    timerEl.textContent = `${seconds}s`;
                }
            } else {
                btn.classList.remove('cooldown-active');
                if (timerEl) timerEl.remove();
            }
        }
    }

    async watchAd() {
        const now = Date.now();
        if (now - (this.lastAdTime || 0) < this.adCooldownDuration) {
            this.showToast(`Please wait ${Math.ceil((this.adCooldownDuration - (now - this.lastAdTime)) / 1000)}s`);
            return;
        }
        if (this.isAdShowing) return;
        this.playSound('click');
        
        if (this.isSDKInitialized && this.sdk && this.sdk.ad) {
            this.isAdShowing = true;
            try {
                this.sdk.ad.requestAd('rewarded', {
                    adStarted: () => {
                        console.log("Free coins ad started");
                    },
                    adError: (error) => {
                        console.error("Free coins ad error", error);
                        this.isAdShowing = false;
                        // Give reward anyway on fail
                        this.coins += 1000;
                        this.lastAdTime = Date.now();
                        this.saveToStorage();
                        this.updateHintsDisplay();
                        this.showToast('Ad failed, but here are your coins!');
                        this.playSound('celebrate');
                    },
                    adFinished: () => {
                        this.isAdShowing = false;
                        this.coins += 1000;
                        this.lastAdTime = Date.now();
                        this.saveToStorage();
                        this.updateHintsDisplay();
                        this.showToast('+1,000 Coins Received!');
                        this.playSound('celebrate');
                    }
                });
            } catch (e) {
                console.error("Error requesting ad", e);
                this.isAdShowing = false;
            }
        } else {
            // Test Mode fallback
            this.coins += 1000;
            this.lastAdTime = Date.now();
            this.saveToStorage();
            this.updateHintsDisplay();
            this.showToast("Test Mode: +1,000 Coins Received!");
        }
    }

    async showWordMeaning(word) {
        if (this.isFetchingMeaning) return;
        word = word.toUpperCase();
        
        window.dispatchEvent(new CustomEvent('wordMeaningShown', { detail: { word } }));
        
        this.meaningModal.classList.remove('hidden');
        
        const meaning = (window.WORD_MEANINGS ? window.WORD_MEANINGS[word] : null) || "Sorry, I don't have a definition for this word yet!";
        this.renderMeaning(word, meaning);
    }

    renderMeaning(word, meaning) {
        this.meaningModalBody.innerHTML = `
            <div class="meaning-modal-content">
                <h2 class="meaning-word">${word}</h2>
                <p class="meaning-text">${meaning}</p>
                <div style="margin-top: 20px;">
                    <button class="celeb-btn close-meaning-btn" style="width: auto; padding: 10px 40px;">OK</button>
                </div>
            </div>
        `;
        
        const closeBtn = this.meaningModalBody.querySelector('.close-meaning-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.playSound('click');
                this.meaningModal.classList.add('hidden');
            });
        }
    }

    checkLevelCompletion() {
        let allRevealed = true;
        this.levelWords.forEach(w => {
            const wordRevealed = w.cells.every(cell => cell.isRevealed);
            if (wordRevealed && !this.foundWords.includes(w.word)) {
                this.foundWords.push(w.word);
                
                // Sync with levelProgress
                if (!this.levelProgress[this.currentLevelIndex]) {
                    this.levelProgress[this.currentLevelIndex] = { foundWords: [], bonusWordsFound: [], revealedCells: [] };
                }
                if (!this.levelProgress[this.currentLevelIndex].foundWords) {
                    this.levelProgress[this.currentLevelIndex].foundWords = [];
                }
                if (!this.levelProgress[this.currentLevelIndex].foundWords.includes(w.word)) {
                    this.levelProgress[this.currentLevelIndex].foundWords.push(w.word);
                    this.saveToStorage();
                }
            }
            if (!wordRevealed) allRevealed = false;
        });

        if (allRevealed) {
            const currentLevel = LEVELS[this.currentLevelIndex];
            const levelNum = currentLevel ? currentLevel.level : (this.currentLevelIndex + 1);
            
            // If it's the last word of Level 3 and tutorial is about to show,
            // we delay nextLevel significantly to allow user to read it.
            const extraDelay = (levelNum === 3 && !this.hasSeenMeaningTutorial) ? 6000 : 0;
            
            console.log(`Check completion: All revealed! Triggering nextLevel in ${1000 + extraDelay}ms...`);
            // Final safety: check if modal is already showing
            if (!document.getElementById('completion-overlay')) {
                setTimeout(() => this.nextLevel(), 1000 + extraDelay);
            }
        }
    }

    watchRewardedAdForCoins() {
        this.watchAd();
    }
}

// Start game
window.addEventListener('DOMContentLoaded', async () => {
    const brandScreen = document.getElementById('brand-loading-screen');
    const splashScreen = document.getElementById('splash-screen');

    const hasCached = localStorage.getItem('assetsCached');

    if (hasCached) {
        brandScreen.style.display = 'none';
        splashScreen.style.display = 'flex';
        new Game();
        return;
    }

    // List of assets to cache
    const assetsToCache = [
        'https://od.lk/s/MjNfNzc1NzE5OTVf/Untitled%20design_20260501_194041_0000.png',
        'https://www.transparenttextures.com/patterns/wood-pattern.png'
    ];

    const audioToCache = [
        'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
        'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3',
        'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',
        'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3',
        'https://assets.mixkit.co/active_storage/sfx/2569/2569-preview.mp3',
        'https://assets.mixkit.co/active_storage/sfx/2567/2567-preview.mp3',
        'https://assets.mixkit.co/active_storage/sfx/2570/2570-preview.mp3',
        'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3',
        'https://od.lk/s/MjNfNzc1NzIwMDRf/saturday_toy_box%20%28edited%20with%20Audjust%29.mp3'
    ];

    const cacheImage = (src) => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = resolve;
            img.onerror = resolve; // Resolve anyway to not block
            img.src = src;
        });
    };

    const cacheAudio = (src) => {
        return new Promise((resolve) => {
            const audio = new Audio();
            audio.oncanplaythrough = resolve;
            audio.onerror = resolve; // Resolve anyway to not block
            // timeout fallback
            setTimeout(resolve, 3000);
            audio.src = src;
            audio.load();
        });
    };

    // Keep brand screen for at least 2 seconds for visual effect
    const minBrandTime = new Promise(resolve => setTimeout(resolve, 2000));
    
    try {
        await Promise.all([
            ...assetsToCache.map(src => cacheImage(src)),
            ...audioToCache.map(src => cacheAudio(src)),
            minBrandTime
        ]);
        localStorage.setItem('assetsCached', 'true');
    } catch (e) {
        console.warn("Asset caching issue:", e);
    }

    // Hide brand screen, show real splash
    brandScreen.style.opacity = '0';
    brandScreen.style.visibility = 'hidden';
    setTimeout(() => {
        brandScreen.style.display = 'none';
    }, 800); // match transition
    
    splashScreen.style.display = 'flex';

    new Game();
});
