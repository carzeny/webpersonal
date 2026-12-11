const states = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas',
  'Chihuahua', 'Coahuila', 'Colima', 'Durango', 'Guanajuato', 'Guerrero', 'Hidalgo',
  'Jalisco', 'México', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca',
  'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora',
  'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas',
]
const maxErrors = 3
const normalizeLetter = (letter) => letter.toLocaleLowerCase('es-MX').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const levels = {
  easy: (length) => length <= 7,
  normal: (length) => length >= 8 && length <= 10,
  hard: (length) => length >= 11,
}

const level = document.querySelector('#hangman-level')
const best = document.querySelector('#hangman-best')
const start = document.querySelector('#hangman-start')
const round = document.querySelector('#hangman-round')
const clock = document.querySelector('#hangman-clock')
const errorCount = document.querySelector('#hangman-errors')
const image = document.querySelector('#hangman-image')
const word = document.querySelector('#hangman-word')
const form = document.querySelector('#hangman-guess')
const input = document.querySelector('#hangman-letter')
const submit = document.querySelector('#hangman-submit')
const used = document.querySelector('#hangman-used')
const feedback = document.querySelector('#hangman-feedback')
const result = document.querySelector('#hangman-result')
const resultTitle = document.querySelector('#hangman-result-title')
const finalTime = document.querySelector('#hangman-final-time')
const replay = document.querySelector('#hangman-replay')

const sessionBest = new Map()
const seconds = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const formatTime = (ms) => `${seconds.format(ms / 1000)} s`
const timeKey = (difficulty) => `soyevolucion:ahorcado:best-ms:${difficulty}`

let activeLevel = level.value
let state = ''
let guessed = new Set()
let errors = 0
let startedAt = 0
let timer
let playing = false

function readBest(difficulty) {
  const session = sessionBest.get(difficulty)
  try {
    const value = window.localStorage.getItem(timeKey(difficulty))
    const stored = Number(value)
    if (value !== null && Number.isSafeInteger(stored) && stored >= 0) return Math.min(session ?? stored, stored)
  } catch {
    return session
  }
  return session
}

function displayBest() {
  const record = readBest(level.value)
  best.textContent = record === undefined
    ? 'Aún no hay un tiempo guardado para este nivel.'
    : `Mejor tiempo de este nivel: ${formatTime(record)}`
}

function saveBest(duration) {
  const previous = readBest(activeLevel)
  if (previous !== undefined && duration >= previous) return false
  sessionBest.set(activeLevel, duration)
  try {
    window.localStorage.setItem(timeKey(activeLevel), String(duration))
  } catch {
    // Si el almacenamiento está bloqueado, el récord queda en memoria.
  }
  return previous !== undefined
}

function renderWord(reveal = false) {
  const words = state.split(' ').map((part) => [...part].map((letter) =>
    reveal || guessed.has(normalizeLetter(letter)) ? letter : '_',
  ))
  const spoken = words.map((part) => part.map((letter) => letter === '_' ? 'letra oculta' : letter).join(', '))
  word.setAttribute('aria-label', reveal ? state : spoken.join('; '))
  const parts = words.map((part) => {
    const span = document.createElement('span')
    span.className = 'break-all'
    span.setAttribute('aria-hidden', 'true')
    span.textContent = part.join(' ')
    return span
  })
  word.replaceChildren(...parts)
}

function setClock(ms) {
  clock.textContent = `Tiempo: ${formatTime(ms)}`
}

function tick() {
  setClock(performance.now() - startedAt)
  timer = window.setTimeout(tick, 100)
}

function startGame() {
  if (playing) return
  window.clearTimeout(timer)
  activeLevel = level.value
  const inLevel = levels[activeLevel]
  const choices = states.filter((name) => name !== state && inLevel(name.replaceAll(' ', '').length))
  state = choices[Math.floor(Math.random() * choices.length)]
  guessed = new Set()
  errors = 0
  playing = true
  level.disabled = true
  start.hidden = true
  round.hidden = false
  result.hidden = true
  feedback.textContent = ''
  input.value = ''
  input.disabled = submit.disabled = false
  errorCount.textContent = `Errores: 0 de ${maxErrors}`
  used.textContent = 'Letras probadas: ninguna'
  image.src = '/1.png'
  renderWord()
  startedAt = performance.now()
  tick()
  input.focus()
}

function finishGame(won) {
  const duration = Math.round(performance.now() - startedAt)
  window.clearTimeout(timer)
  playing = false
  level.disabled = false
  input.disabled = submit.disabled = true
  const record = won && saveBest(duration)
  image.src = won ? '/genio.png' : '/4.png'
  resultTitle.textContent = won
    ? `¡Ganaste!${record ? ' ¡Nuevo récord!' : ''}`
    : `Terminó la partida. El estado era ${state}.`
  finalTime.textContent = `Tiempo de la partida: ${formatTime(duration)}`
  setClock(duration)
  renderWord(true)
  displayBest()
  result.hidden = false
  resultTitle.focus()
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  if (!playing) return
  const letter = normalizeLetter(input.value.trim())
  input.value = ''
  if (!/^[a-z]$/.test(letter)) {
    feedback.textContent = 'Escribe una letra para continuar.'
    input.focus()
    return
  }
  if (guessed.has(letter)) {
    feedback.textContent = `Ya probaste la letra ${letter.toUpperCase()}.`
    input.focus()
    return
  }

  guessed.add(letter)
  used.textContent = `Letras probadas: ${[...guessed].join(', ').toUpperCase()}`
  const target = normalizeLetter(state)
  if (target.includes(letter)) {
    feedback.textContent = `La letra ${letter.toUpperCase()} está en el nombre.`
  } else {
    errors++
    errorCount.textContent = `Errores: ${errors} de ${maxErrors}`
    image.src = `/${errors + 1}.png`
    feedback.textContent = `La letra ${letter.toUpperCase()} no está en el nombre.`
  }

  if (errors === maxErrors) finishGame(false)
  else if ([...target].every((character) => character === ' ' || guessed.has(character))) finishGame(true)
  else {
    renderWord()
    input.focus()
  }
})

level.addEventListener('change', displayBest)
start.addEventListener('click', startGame)
replay.addEventListener('click', startGame)
displayBest()
