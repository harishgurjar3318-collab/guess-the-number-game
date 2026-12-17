let secretNumber;
let attempts;
let score;
let gameOver;

const guessForm = document.getElementById("guessForm");
const guessInput = document.getElementById("guessInput");
const message = document.getElementById("message");
const attemptsDisplay = document.getElementById("attempts");
const scoreDisplay = document.getElementById("score");
const restartBtn = document.getElementById("restartBtn");
const guessBtn = document.getElementById("guessBtn");

// Start a new game
function startGame() {
    secretNumber = Math.floor(Math.random() * 100) + 1;
    attempts = 0;
    score = 100;
    gameOver = false;

    attemptsDisplay.textContent = attempts;
    scoreDisplay.textContent = score;

    message.textContent = "Let's start the game! Good Luck 🍀";
    message.style.color = "#444";

    guessInput.value = "";
    guessInput.disabled = false;
    guessBtn.disabled = false;

    guessInput.focus();
}

// Check the user's guess
guessForm.addEventListener("submit", function(event) {
    event.preventDefault();

    if (gameOver) return;

    const guess = Number(guessInput.value);

    if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
        message.textContent = "Please enter a number between 1 and 100!";
        message.style.color = "red";
        return;
    }

    attempts++;
    attemptsDisplay.textContent = attempts;

    if (guess === secretNumber) {
        score = Math.max(10, 110 - attempts * 10);

        message.textContent =
            `🎉 Congratulations! You won! The number was ${secretNumber}.`;

        message.style.color = "green";
        gameOver = true;

    } else {
        score = Math.max(0, 100 - attempts * 10);

        if (guess < secretNumber) {
            message.textContent = "📈 Too Low! Try a bigger number.";
        } else {
            message.textContent = "📉 Too High! Try a smaller number.";
        }

        message.style.color = "#764ba2";
    }

    scoreDisplay.textContent = score;

    if (gameOver) {
        guessInput.disabled = true;
        guessBtn.disabled = true;
    }

    guessInput.value = "";
    if (!gameOver) guessInput.focus();
});

// Restart the game
restartBtn.addEventListener("click", startGame);

// Start automatically
startGame();
