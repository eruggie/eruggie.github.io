const gallery = document.querySelector('.gallery');
const stage = gallery.querySelector('.stage');
const thumbnails = [...gallery.querySelectorAll('.controls a')];
const motion = gallery.querySelector('.motion');
const dialog = document.querySelector('dialog');
const video = gallery.querySelector('video');
const clip = gallery.querySelector('.clip');
const still = gallery.querySelector('.still');
const statusText = gallery.querySelector('[role="status"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let selected = 0;
let timer;
let rotating = !reducedMotion.matches;

function selectImage(index) {
  thumbnails[selected].removeAttribute('aria-current');
  selected = (index + thumbnails.length) % thumbnails.length;
  const thumbnail = thumbnails[selected];
  thumbnail.setAttribute('aria-current', 'true');
  stage.href = thumbnail.href;
  stage.replaceChildren(thumbnail.querySelector('img').cloneNode());
  dialog.querySelector('img').replaceWith(stage.firstElementChild.cloneNode());
  statusText.textContent = '';
}

function updateMotion() {
  clearInterval(timer);
  const running = rotating && !document.hidden && !dialog.open && video.hidden;
  document.body.classList.toggle('playing', running);
  motion.textContent = rotating ? motion.dataset.stop : motion.dataset.play;
  if (running) timer = setInterval(() => selectImage(selected + 1), 10000);
}

function syncPlayer() {
  const running = !video.paused && !video.ended;
  clip.textContent = running ? clip.dataset.pause : clip.dataset.play;
  clip.classList.toggle('running', running);
}

function showImage() {
  video.pause();
  video.hidden = true;
  still.hidden = true;
  motion.hidden = false;
  stage.hidden = false;
  if (video.hasAttribute('src')) {
    video.removeAttribute('src');
    video.load();
  }
  syncPlayer();
}

function videoError() {
  if (video.hidden) return;
  showImage();
  statusText.textContent = statusText.dataset.error;
}

clip.addEventListener('click', async () => {
  if (!video.paused) {
    video.pause();
    return;
  }
  if (video.hidden) {
    rotating = false;
    updateMotion();
    statusText.textContent = '';
    video.poster = stage.href;
    video.src = thumbnails[selected].dataset.video;
    video.hidden = false;
    still.hidden = false;
    motion.hidden = true;
    stage.hidden = true;
  }
  try {
    await video.play();
  } catch (error) {
    if (error.name !== 'AbortError') videoError();
  }
});

video.addEventListener('error', videoError);
for (const event of ['play', 'pause', 'ended']) video.addEventListener(event, syncPlayer);
still.addEventListener('click', () => {
  showImage();
  clip.focus();
});

function choose(index) {
  rotating = false;
  showImage();
  updateMotion();
  selectImage(index);
}

thumbnails.forEach((link, index) => {
  link.addEventListener('click', event => {
    event.preventDefault();
    choose(index);
  });
});

function navigate(event) {
  if (event.target === video) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  choose(selected + (event.key === 'ArrowRight' ? 1 : -1));
  if (!dialog.open) thumbnails[selected].focus();
}

gallery.addEventListener('keydown', navigate);
dialog.addEventListener('keydown', navigate);
stage.addEventListener('click', event => {
  if (!dialog.showModal) return;
  event.preventDefault();
  dialog.querySelector('img').replaceWith(stage.firstElementChild.cloneNode());
  dialog.showModal();
  updateMotion();
});
dialog.addEventListener('close', updateMotion);
motion.addEventListener('click', () => {
  rotating = !rotating;
  updateMotion();
});
reducedMotion.addEventListener('change', () => {
  rotating = !reducedMotion.matches && video.hidden;
  updateMotion();
});
document.addEventListener('visibilitychange', updateMotion);
gallery.querySelector('.actions').hidden = false;
updateMotion();
