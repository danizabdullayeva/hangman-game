import { CATEGORIES } from './data.js';

const MAX_LIVES = 8;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const state = {
  currentScreen: 'menu-screen',
  category: '',
  secretWord: '',
  guessedLetters: new Set(),
  lives: MAX_LIVES,
  isGameOver: false,
  isPaused: false,
  usedWords: {}
};

// DOM Elements
const screens = document.querySelectorAll('.screen');
const categoryGrid = document.getElementById('category-grid');
const currentCategoryEl = document.getElementById('current-category');
const healthBarFill = document.getElementById('health-bar-fill');
const wordDisplay = document.getElementById('word-display');
const keyboardEl = document.getElementById('keyboard');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const modalContinueBtn = document.getElementById('modal-continue-btn');

/**
 * Switch visible screen section
 */
function showScreen(screenId) {
  screens.forEach((screen) => {
    screen.classList.toggle('active', screen.id === screenId);
  });
  state.currentScreen = screenId;
}

/**
 * Render category cards from data.js
 */
function renderCategories() {
  categoryGrid.innerHTML = '';
  Object.keys(CATEGORIES).forEach((category) => {
    const button = document.createElement('button');
    button.className = 'category-card';
    button.textContent = category;
    button.setAttribute('role', 'listitem');
    button.addEventListener('click', () => startRound(category));
    categoryGrid.appendChild(button);
  });
}

/**
 * Pick an unplayed random word from the selected category
 */
function pickRandomWord(category) {
  const pool = CATEGORIES[category];
  if (!state.usedWords[category] || state.usedWords[category].size >= pool.length) {
    state.usedWords[category] = new Set();
  }

  const available = pool.filter((word) => !state.usedWords[category].has(word));
  const selected = available[Math.floor(Math.random() * available.length)];
  state.usedWords[category].add(selected);
  return selected.toUpperCase();
}

/**
 * Initialize a new round for the given category
 */
function startRound(category) {
  state.category = category;
  state.secretWord = pickRandomWord(category);
  state.guessedLetters.clear();
  state.lives = MAX_LIVES;
  state.isGameOver = false;
  state.isPaused = false;

  currentCategoryEl.textContent = category;
  closeModal();
  updateHealthBar();
  renderWordTiles();
  renderKeyboard();
  showScreen('game-screen');
}

/**
 * Update health bar width based on remaining lives
 */
function updateHealthBar() {
  const percentage = Math.max(0, (state.lives / MAX_LIVES) * 100);
  healthBarFill.style.width = `${percentage}%`;
}

/**
 * Render letter slots grouped by word so multi-word phrases wrap cleanly
 */
function renderWordTiles() {
  wordDisplay.innerHTML = '';
  const words = state.secretWord.split(' ');

  words.forEach((word) => {
    const wordGroup = document.createElement('div');
    wordGroup.className = 'word-group';

    for (const char of word) {
      const tile = document.createElement('div');
      tile.className = 'letter-tile';
      const isLetter = /[A-Z]/.test(char);

      if (!isLetter || state.guessedLetters.has(char)) {
        tile.textContent = char;
        tile.classList.add('revealed');
      }

      wordGroup.appendChild(tile);
    }

    wordDisplay.appendChild(wordGroup);
  });
}

/**
 * Render the 3x9 A-Z interactive keyboard
 */
function renderKeyboard() {
  keyboardEl.innerHTML = '';

  ALPHABET.forEach((letter) => {
    const keyBtn = document.createElement('button');
    keyBtn.className = 'key-btn';
    keyBtn.textContent = letter;
    keyBtn.dataset.letter = letter;
    keyBtn.disabled = state.guessedLetters.has(letter);
    keyBtn.addEventListener('click', () => handleGuess(letter));
    keyboardEl.appendChild(keyBtn);
  });
}

/**
 * Process a letter guess from click or physical keyboard
 */
function handleGuess(letter) {
  if (
    state.currentScreen !== 'game-screen' ||
    state.isGameOver ||
    state.isPaused ||
    state.guessedLetters.has(letter)
  ) {
    return;
  }

  state.guessedLetters.add(letter);

  const keyBtn = keyboardEl.querySelector(`[data-letter="${letter}"]`);
  if (keyBtn) {
    keyBtn.disabled = true;
  }

  if (state.secretWord.includes(letter)) {
    renderWordTiles();
    checkWinCondition();
  } else {
    state.lives -= 1;
    updateHealthBar();
    checkLoseCondition();
  }
}

/**
 * Check if all letters in the secret word have been guessed
 */
function checkWinCondition() {
  const lettersOnly = state.secretWord.replace(/[^A-Z]/g, '').split('');
  const won = lettersOnly.every((char) => state.guessedLetters.has(char));

  if (won) {
    state.isGameOver = true;
    setTimeout(() => openModal('You Win'), 350);
  }
}

/**
 * Check if health has reached zero and reveal the answer
 */
function checkLoseCondition() {
  if (state.lives <= 0) {
    state.isGameOver = true;
    for (const char of state.secretWord) {
      if (/[A-Z]/.test(char)) {
        state.guessedLetters.add(char);
      }
    }
    renderWordTiles();
    setTimeout(() => openModal('You Lose'), 450);
  }
}

/**
 * Open Paused / Win / Lose modal overlay
 */
function openModal(title) {
  modalTitle.textContent = title;
  modalContinueBtn.textContent = title === 'Paused' ? 'CONTINUE' : 'PLAY AGAIN';
  modalOverlay.classList.remove('hidden');
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  state.isPaused = false;
}

/**
 * Bind UI navigation and keyboard events
 */
function initEventListeners() {
  document.getElementById('play-btn').addEventListener('click', () => {
    showScreen('category-screen');
  });

  document.getElementById('how-to-play-btn').addEventListener('click', () => {
    showScreen('instructions-screen');
  });

  document.getElementById('back-from-instructions').addEventListener('click', () => {
    showScreen('menu-screen');
  });

  document.getElementById('back-from-category').addEventListener('click', () => {
    showScreen('menu-screen');
  });

  document.getElementById('menu-toggle-btn').addEventListener('click', () => {
    if (!state.isGameOver) {
      state.isPaused = true;
      openModal('Paused');
    }
  });

  modalContinueBtn.addEventListener('click', () => {
    if (state.isGameOver) {
      startRound(state.category);
    } else {
      closeModal();
    }
  });

  document.getElementById('modal-new-category-btn').addEventListener('click', () => {
    closeModal();
    showScreen('category-screen');
  });

  document.getElementById('modal-quit-btn').addEventListener('click', () => {
    closeModal();
    showScreen('menu-screen');
  });

  window.addEventListener('keydown', (event) => {
    if (state.currentScreen !== 'game-screen') return;

    if (event.key === 'Escape' && !state.isGameOver) {
      if (state.isPaused) {
        closeModal();
      } else {
        state.isPaused = true;
        openModal('Paused');
      }
      return;
    }

    const pressed = event.key.toUpperCase();
    if (/^[A-Z]$/.test(pressed)) {
      handleGuess(pressed);
    }
  });
}

// Bootstrap Application
renderCategories();
initEventListeners();
