const TEST_SIZE = 20;

const screens = {
  setup: document.querySelector("#setupScreen"),
  bank: document.querySelector("#bankScreen"),
  quiz: document.querySelector("#quizScreen"),
  result: document.querySelector("#resultScreen")
};

const startButton = document.querySelector("#startButton");
const bankButton = document.querySelector("#bankButton");
const restartButton = document.querySelector("#restartButton");
const tryAgainButton = document.querySelector("#tryAgainButton");
const nextButton = document.querySelector("#nextButton");
const saveBankButton = document.querySelector("#saveBankButton");
const clearBankButton = document.querySelector("#clearBankButton");
const questionText = document.querySelector("#questionText");
const progressText = document.querySelector("#progressText");
const scoreBadge = document.querySelector("#scoreBadge");
const answersList = document.querySelector("#answersList");
const feedback = document.querySelector("#feedback");
const resultTitle = document.querySelector("#resultTitle");
const resultText = document.querySelector("#resultText");
const reviewList = document.querySelector("#reviewList");
const bankStatus = document.querySelector("#bankStatus");
const questionInput = document.querySelector("#questionInput");
const importMessage = document.querySelector("#importMessage");

let testQuestions = [];
let currentIndex = 0;
let score = 0;
let selectedAnswers = [];

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function validateQuestions(questions) {
  return questions.filter((item) => {
    return (
      item &&
      typeof item.question === "string" &&
      Array.isArray(item.answers) &&
      item.answers.length >= 2 &&
      item.answers.includes(item.correctAnswer)
    );
  });
}

function getQuestionBank() {
  const saved = localStorage.getItem("teacherQuestionBank");

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return validateQuestions(parsed);
    } catch {
      return validateQuestions(window.QUESTION_BANK || []);
    }
  }

  return validateQuestions(window.QUESTION_BANK || []);
}

function updateBankStatus() {
  const questions = getQuestionBank();
  bankStatus.textContent = `Сейчас в банке ${questions.length} вопросов. Тестер выберет 20 случайных вопросов и покажет результат в конце.`;
}

function showScreen(name) {
  Object.entries(screens).forEach(([screenName, screen]) => {
    screen.classList.toggle("hidden", screenName !== name);
  });
}

function startTest() {
  const validQuestions = getQuestionBank();

  if (validQuestions.length < TEST_SIZE) {
    showBank(`Нужно минимум ${TEST_SIZE} корректных вопросов. Сейчас найдено: ${validQuestions.length}.`, true);
    return;
  }

  testQuestions = shuffle(validQuestions).slice(0, TEST_SIZE).map((item) => ({
    ...item,
    answers: shuffle(item.answers)
  }));
  currentIndex = 0;
  score = 0;
  selectedAnswers = [];
  showScreen("quiz");
  renderQuestion();
}

function renderQuestion() {
  const current = testQuestions[currentIndex];
  const questionNumber = currentIndex + 1;

  progressText.textContent = `Вопрос ${questionNumber} из ${TEST_SIZE}`;
  questionText.textContent = current.question;
  scoreBadge.textContent = `${score} / ${TEST_SIZE}`;
  answersList.innerHTML = "";
  feedback.classList.add("hidden");
  feedback.textContent = "";
  nextButton.disabled = true;
  nextButton.textContent = currentIndex === TEST_SIZE - 1 ? "Показать результат" : "Следующий вопрос";

  current.answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.className = "answer";
    button.type = "button";
    button.innerHTML = `
      <span class="answerMark">${String.fromCharCode(65 + index)}</span>
      <span>${answer}</span>
    `;
    button.addEventListener("click", () => chooseAnswer(answer));
    answersList.appendChild(button);
  });
}

function chooseAnswer(answer) {
  const current = testQuestions[currentIndex];
  const isCorrect = answer === current.correctAnswer;

  selectedAnswers[currentIndex] = {
    question: current.question,
    selected: answer,
    correct: current.correctAnswer,
    explanation: current.explanation || "",
    source: current.source || "",
    isCorrect
  };

  if (isCorrect) {
    score += 1;
    feedback.innerHTML = buildFeedbackHtml("Верно.", current);
  } else {
    feedback.innerHTML = buildFeedbackHtml(`Неверно. Правильный ответ: ${current.correctAnswer}`, current);
  }

  scoreBadge.textContent = `${score} / ${TEST_SIZE}`;
  feedback.classList.remove("hidden");
  nextButton.disabled = false;

  [...answersList.querySelectorAll(".answer")].forEach((button) => {
    const answerText = button.querySelector("span:last-child").textContent;
    button.disabled = true;

    if (answerText === current.correctAnswer) {
      button.classList.add("correct");
    } else if (answerText === answer) {
      button.classList.add("wrong");
    }
  });
}

function buildFeedbackHtml(summary, question) {
  const parts = [`<p><strong>${summary}</strong></p>`];

  if (question.explanation) {
    parts.push(`<p>${escapeHtml(question.explanation)}</p>`);
  }

  if (question.source) {
    parts.push(`<p><strong>Источник:</strong> ${escapeHtml(question.source)}</p>`);
  }

  return parts.join("");
}

function nextQuestion() {
  if (currentIndex < TEST_SIZE - 1) {
    currentIndex += 1;
    renderQuestion();
    return;
  }

  renderResult();
}

function renderResult() {
  const percent = Math.round((score / TEST_SIZE) * 100);
  resultTitle.textContent = `${score} из ${TEST_SIZE} (${percent}%)`;
  resultText.textContent = getResultMessage(percent);
  reviewList.innerHTML = "";

  selectedAnswers.forEach((item, index) => {
    const reviewItem = document.createElement("div");
    reviewItem.className = `reviewItem ${item.isCorrect ? "correct" : "wrong"}`;
    reviewItem.innerHTML = `
      <strong>${index + 1}. ${item.question}</strong>
      <p>Ответ ученика: ${item.selected}</p>
      <p>Правильный ответ: ${item.correct}</p>
      ${item.explanation ? `<p>${escapeHtml(item.explanation)}</p>` : ""}
      ${item.source ? `<p>Источник: ${escapeHtml(item.source)}</p>` : ""}
    `;
    reviewList.appendChild(reviewItem);
  });

  showScreen("result");
}

function getResultMessage(percent) {
  if (percent >= 90) return "Отличный результат.";
  if (percent >= 70) return "Хороший результат, но есть что повторить.";
  if (percent >= 50) return "Базовый уровень есть, стоит разобрать ошибки.";
  return "Нужно повторить тему и пройти тест еще раз.";
}

function showBank(message = "", isError = false) {
  const savedRawText = localStorage.getItem("teacherQuestionBankRaw") || "";
  questionInput.value = savedRawText;
  setImportMessage(message, isError);
  showScreen("bank");
}

function saveBank() {
  const rawText = questionInput.value.trim();
  const parsedQuestions = parseQuestionMarkdown(rawText);

  if (parsedQuestions.length < TEST_SIZE) {
    setImportMessage(`Найдено ${parsedQuestions.length} вопросов. Нужно минимум ${TEST_SIZE}.`, true);
    return;
  }

  localStorage.setItem("teacherQuestionBank", JSON.stringify(parsedQuestions));
  localStorage.setItem("teacherQuestionBankRaw", rawText);
  setImportMessage(`Готово: сохранено ${parsedQuestions.length} вопросов.`, false);
  updateBankStatus();
}

function clearBank() {
  localStorage.removeItem("teacherQuestionBank");
  localStorage.removeItem("teacherQuestionBankRaw");
  questionInput.value = "";
  setImportMessage("Пользовательский банк очищен. Сейчас используются примерные вопросы из questions.js.", false);
  updateBankStatus();
}

function setImportMessage(message, isError) {
  importMessage.textContent = message;
  importMessage.classList.toggle("hidden", !message);
  importMessage.classList.toggle("error", isError);
}

function parseQuestionMarkdown(text) {
  const blocks = text
    .split(/\n(?=##\s+\d+\.)/g)
    .map((block) => block.trim())
    .filter(Boolean);

  return validateQuestions(blocks.map(parseQuestionBlock));
}

function parseQuestionBlock(block) {
  const questionMatch = block.match(/^##\s+\d+\.\s+(.+)$/m);
  const correctMatch = block.match(/\*\*Правильный ответ:\*\*\s*([A-D])/i);
  const explanationMatch = block.match(/\*\*Обоснование:\*\*\s*([\s\S]*?)(?=\n\*\*Файл|\n\*\*Файлы|\n---|\n#|\n##|$)/i);
  const sourceMatch = block.match(/\*\*Файл(?:ы)?-источник(?:и)?:\*\*\s*([\s\S]*?)(?=\n---|\n#|\n##|$)/i);

  const options = {};
  block.replace(/^([A-D])\.\s+(.+)$/gm, (_, letter, value) => {
    options[letter.toUpperCase()] = value
      .replace(/\s*✅\s*/g, "")
      .replace(/\s*\(Правильный ответ\)\s*/gi, "")
      .trim();
    return "";
  });

  const correctLetter = correctMatch?.[1]?.toUpperCase();
  const answers = ["A", "B", "C", "D"].map((letter) => options[letter]).filter(Boolean);

  return {
    question: questionMatch?.[1]?.trim() || "",
    answers,
    correctAnswer: correctLetter ? options[correctLetter] : "",
    explanation: cleanMultiline(explanationMatch?.[1] || ""),
    source: cleanMultiline(sourceMatch?.[1] || "")
  };
}

function cleanMultiline(value) {
  return value
    .replace(/\*\*/g, "")
    .replace(/[«»]/g, "\"")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

startButton.addEventListener("click", startTest);
bankButton.addEventListener("click", () => showBank());
restartButton.addEventListener("click", startTest);
tryAgainButton.addEventListener("click", startTest);
nextButton.addEventListener("click", nextQuestion);
saveBankButton.addEventListener("click", saveBank);
clearBankButton.addEventListener("click", clearBank);
updateBankStatus();
