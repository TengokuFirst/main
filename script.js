const sourceOrder = ['telegram', 'github', 'steam'];
let avatars = [];
let avatarIndex = 0;
const avatar = document.querySelector('#profile-avatar');
const avatarBox = document.querySelector('.avatar-box');
const previousAvatar = document.querySelector('.avatar-arrow.prev');
const nextAvatar = document.querySelector('.avatar-arrow.next');
const profileStatus = document.querySelector('#profile-status');

const safeUrl = (value, allowTelegram = false) => {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, document.baseURI);
    const allowed = allowTelegram ? ['https:', 'tg:'] : ['https:'];
    return allowed.includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const showAvatar = (index) => {
  if (!avatars.length) return;
  avatarIndex = (index + avatars.length) % avatars.length;
  avatar.src = avatars[avatarIndex].url;
  avatar.alt = `Аватар профиля: ${avatars[avatarIndex].nickname}`;
};

previousAvatar.addEventListener('click', () => showAvatar(avatarIndex - 1));
nextAvatar.addEventListener('click', () => showAvatar(avatarIndex + 1));

async function loadProfile() {
  try {
    const response = await fetch('profile.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`profile.json: HTTP ${response.status}`);
    const data = await response.json();
    const profiles = data?.profiles;
    if (!profiles || typeof profiles !== 'object') {
      throw new Error('В profile.json отсутствует объект profiles');
    }

    const availableSources = sourceOrder
      .map((source) => [source, profiles[source]])
      .filter(([, profile]) => profile && typeof profile === 'object');
    const primary = availableSources.find(([, profile]) =>
      typeof profile.nickname === 'string' && profile.nickname.trim()
    ) || availableSources.find(([, profile]) =>
      profile.avatar_url || profile.profile_url || profile.about
    );
    if (!primary) throw new Error('В profile.json нет данных профиля');

    const [primarySource, primaryProfile] = primary;
    const nickname = typeof primaryProfile.nickname === 'string'
      ? primaryProfile.nickname.trim()
      : '';
    document.querySelector('#profile-nickname').textContent = nickname || primarySource;
    document.title = `${nickname || primarySource} — TengokuFirst.ru`;

    const aboutProfile = availableSources.find(([, profile]) =>
      typeof profile.about === 'string' && profile.about.trim()
    )?.[1];
    const aboutSection = document.querySelector('#profile-about-section');
    if (aboutProfile) {
      document.querySelector('#profile-about').textContent = aboutProfile.about.trim();
      aboutSection.hidden = false;
    }

    avatars = availableSources.flatMap(([source, profile]) => {
      const url = safeUrl(profile.avatar_url);
      return url ? [{ source, nickname: profile.nickname || source, url }] : [];
    });
    avatarBox.hidden = avatars.length === 0;
    previousAvatar.hidden = avatars.length < 2;
    nextAvatar.hidden = avatars.length < 2;
    showAvatar(0);

    document.querySelectorAll('[data-profile-source]').forEach((row) => {
      const profile = profiles[row.dataset.profileSource];
      const url = safeUrl(profile?.profile_url, true);
      if (!profile || !url) {
        row.hidden = true;
        return;
      }

      row.href = url;
      row.target = '_blank';
      row.rel = 'noopener noreferrer';
      row.querySelector('[data-profile-nickname]').textContent =
        typeof profile.nickname === 'string' && profile.nickname.trim()
          ? profile.nickname.trim()
          : url;
      row.hidden = false;
    });

    const updatedAt = new Date(data.updated_at);
    profileStatus.textContent = Number.isNaN(updatedAt.getTime())
      ? 'Данные загружены из profile.json'
      : `Обновлено: ${new Intl.DateTimeFormat('ru-RU', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(updatedAt)}`;

    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.content = aboutProfile
        ? aboutProfile.about.trim()
        : `Профиль ${nickname || primarySource}`;
    }
  } catch (error) {
    console.error('Не удалось загрузить профиль из profile.json:', error);
    profileStatus.textContent = 'Не удалось загрузить данные профиля.';
  }
}

void loadProfile();

document.querySelectorAll('.item-card[data-href]').forEach((card) => {
  card.addEventListener('click', (event) => {
    if (event.target.closest('a') || window.getSelection().toString()) return;
    window.open(card.dataset.href, '_blank', 'noopener,noreferrer');
  });
});
const audio = document.querySelector('.player-audio');
const toggle = document.querySelector('.player-toggle');
const timeline = document.querySelector('.player-timeline');
const progress = document.querySelector('.player-progress');
const time = document.querySelector('.player-time');
const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
toggle.addEventListener('click', () => audio.paused ? audio.play() : audio.pause());
audio.addEventListener('play', () => { toggle.textContent = '❚❚'; toggle.setAttribute('aria-label', 'Пауза'); });
audio.addEventListener('pause', () => { toggle.textContent = '▶'; toggle.setAttribute('aria-label', 'Воспроизвести'); });
audio.addEventListener('timeupdate', () => {
  progress.style.width = audio.duration ? `${audio.currentTime / audio.duration * 100}%` : '0';
  time.textContent = formatTime(audio.currentTime);
});
timeline.addEventListener('click', (event) => {
  if (audio.duration) audio.currentTime = event.offsetX / timeline.clientWidth * audio.duration;
});
