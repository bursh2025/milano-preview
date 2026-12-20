(() => {
  const tracks = [
    {
      id:'01a1a3ac-7439-7ded-aaf6-19a78c8d5f69', dish:'Fusilli',
      description:['Фузилли алла водка','со страчателлой'], price:24,
      original:{title:'Indecision', artist:'Sampha', apple:921596742},
      local:{title:'Slowly', artist:'Tokyo Music Walker', file:'tokyo-music-walker-slowly', seconds:249.68}
    },
    {
      id:'01a1a3ac-2b2c-7535-87e9-1fff2a8d2bb6', dish:'Ravioli',
      description:['Равиоли с креветкой','и шалфеем'], price:29,
      original:{title:'Je te laisserai des mots', artist:'Patrick Watson', apple:884244564},
      local:{title:'Embrace Me', artist:'Ethereal 88', file:'ethereal88-embrace-me', seconds:106.42}
    },
    {
      id:'01a1a3a3-dce2-7853-903e-b5d754a7a4a4', dish:'Arancini',
      description:['Аранчини с лососем','и творожным сыром'], price:24,
      original:{title:'Fade Into You (Live)', artist:'White Sun', apple:1707627107},
      local:{title:'Dancing Into The Twilight', artist:'| e s c p | & Enlia', file:'fsm-team-escp-enlia-dancing-into-the-twilight', seconds:224.16}
    },
    {
      id:'01a1a3aa-f420-7470-a28b-bf98802a2450', dish:'Paccheri',
      description:['Паккери с говядиной','и сальсой из перца'], price:26,
      original:{title:'Summersurf', artist:'Löwenzahnhonig', apple:1808704390},
      local:{title:'Privy', artist:'Joe Crotty', file:'joe-crotty-privy', seconds:237.35}
    },
    {
      id:'01a1a3ad-41ea-779c-89c9-78fdf9f356cd', dish:'Risotto',
      description:['Ризотто миланезе','с томлёной говядиной'], price:28,
      original:{title:'Life Will Be', artist:'Cleo Sol', apple:1708972368},
      local:{title:'Take Me to the Moon', artist:'| e s c p | & Enlia', file:'fsm-team-escp-enlia-take-me-to-the-moon', seconds:212.98}
    }
  ];
  const root = document.getElementById('milano-on-air');
  if (!root) return;
  const embedded = !!root.closest('#radio');
  const audioBase = new URL('audio/', document.currentScript.src);
  const $ = selector => (embedded ? root : document).querySelector(selector);
  const table = $('.m-table'), platter = $('.m-platter');
  const photos = Array.from(platter.querySelectorAll('img'));
  const play = $('.m-play'), speaker = $('.m-audio'), save = $('.m-save');
  const audio = $('audio'), seek = $('.m-seek input'), stream = $('.stream');
  const tabs = embedded ? [] : Array.from(document.querySelectorAll('[data-source]'));
  const pad = n => String(n).padStart(2,'0');
  const time = s => Math.floor(s/60) + ':' + pad(Math.floor(s%60));
  const key = 'milano-list-v1';
  let favorites = new Set();
  function readFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(saved)) favorites = new Set(saved);
    } catch { /* Local previews may run with storage disabled. */ }
  }
  let mode = embedded || location.hash === '#local' ? 'local' : 'original';
  let index = 0, dishIndex = 0, generation = 0, hold = null;
  const rows = embedded ? [] : tracks.map((track,i) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.className = 'song';
    button.type = 'button';
    button.innerHTML = '<span class="num"></span><img alt=""><b></b><span class="artist"></span><span class="course" lang="it"></span><span class="action" aria-hidden="true"></span>';
    button.querySelector('.num').textContent = pad(i+1);
    button.querySelector('img').src = photos[i].src;
    button.querySelector('.course').textContent = track.dish;
    button.onclick = () => {
      if (index === i && mode === 'local') togglePlayback();
      else if (index !== i) select(i, mode === 'local');
      if (mode === 'original') table.scrollIntoView({block:'nearest'});
    };
    item.append(button);
    $('.queue ol').append(item);
    return button;
  });
  // The home menu owns the saved dishes, including changes made in its dialogs.
  const menuCards = embedded ? tracks.map(track =>
    document.querySelector('.dish[data-id="' + track.id + '"]')) : [];
  if (embedded) {
    const watch = new MutationObserver(favoriteState);
    for (const card of menuCards) {
      if (card) watch.observe(card.querySelector('.save'), {attributeFilter:['aria-pressed']});
    }
  } else readFavorites();
  function favoriteState() {
    const selected = embedded
      ? menuCards[dishIndex]?.querySelector('.save').getAttribute('aria-pressed') === 'true'
      : favorites.has(tracks[dishIndex].id);
    save.setAttribute('aria-pressed',String(selected));
    save.setAttribute('aria-label',selected ? 'Убрать из «Мой выбор»' : 'Добавить в «Мой выбор»');
  }
  function renderPlayback() {
    const active = !audio.paused && !audio.ended;
    mini?.playback(active);
    table.classList.toggle('paused', !active);
    table.classList.toggle('sound', !audio.muted);
    // The remote player controls its own sound. Its cross-origin playback state is private.
    table.style.setProperty('--play', mode === 'original' || active ? 'running' : 'paused');
    play.setAttribute('aria-label', active ? 'Пауза' : 'Воспроизвести');
    speaker.setAttribute('aria-label', audio.muted ? 'Включить звук' : 'Выключить звук');
    rows.forEach((row,i) => {
      const song = tracks[i][mode];
      row.setAttribute('aria-current',String(i===index));
      const verb = mode === 'original' ? 'Выбрать' : i===index && active ? 'Приостановить' : 'Слушать';
      row.setAttribute('aria-label',verb+' '+song.artist+' — '+song.title+', '+tracks[i].dish);
      row.querySelector('.action').textContent = mode === 'original' ? (i===index?'●':'›') : (i===index && active?'Ⅱ':'▶');
    });
  }
  function progress() {
    const total = Number.isFinite(audio.duration) && audio.duration>0 ? audio.duration : tracks[index].local.seconds;
    const current = audio.currentTime || 0;
    seek.max = total;
    seek.value = current;
    seek.style.setProperty('--fill',100*current/total+'%');
    mini?.progress(current/total);
    $('.m-elapsed').textContent = time(current);
    $('.m-end').textContent = time(Math.round(total));
    seek.setAttribute('aria-valuetext',time(current)+' из '+time(Math.round(total)));
  }
  function report(message) {
    $('.error').hidden = !message;
    $('.error').textContent = message;
  }
  async function start() {
    const attempt = generation;
    report('');
    try { await audio.play(); }
    catch (error) {
      if (attempt === generation && error.name !== 'AbortError')
        report(error.name==='NotAllowedError' ? 'Нажмите на воспроизведение, чтобы включить музыку.' : 'Трек недоступен. Выберите другой.');
    }
  }
  const hand = $('.m-waiter');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Only swap the photograph once the whole plate has cleared the table.
  function createPlateService(slot, images, reduced, onPlateChange) {
    const tray = slot.querySelector('.m-carry');
    const disc = slot.querySelector('.m-plate');
    const grip = slot.querySelectorAll('.m-palm, .m-thumb');
    const description = slot.closest('.m-table').querySelector('.m-track');
    let visible = images.findIndex(photo => !photo.hidden);
    let requested = visible, returning = false, motions = [];
    onPlateChange(visible);

    function serve() {
      if (visible === requested) return;
      images[visible].hidden = true;
      images[requested].hidden = false;
      visible = requested;
      onPlateChange(visible);
      // Each new dish is set down in its upright position.
      for (const spin of disc.getAnimations?.() || []) spin.currentTime = 0;
    }
    function settle() {
      for (const motion of motions) {
        motion.onfinish = null;
        motion.cancel();
      }
      motions = [];
      serve();
      slot.classList.remove('m-serving');
    }
    function turnAround() {
      returning = !returning;
      for (const motion of motions) motion.reverse();
    }
    function lift() {
      returning = false;
      slot.classList.add('m-serving');
      const timing = {duration:860, fill:'both'};
      // Move the hand, plate and rim together while they are in contact.
      const carry = tray.animate([
        {offset:0, transform:'none'},
        {offset:.31, transform:'none', easing:'ease-in-out'},
        {offset:.46, transform:'translate(-1%, -1.6%) rotate(-1.5deg) scale(1.045)', easing:'cubic-bezier(.48,.04,.7,.76)'},
        {offset:1, transform:'translate(min(-158%, -54cqw), var(--exit-y, -54%)) rotate(-11deg) scale(1.065)'}
      ], timing);
      const reach = [
        {offset:0, transform:'rotate(calc(var(--arm) - 9deg)) translateX(-104%)', easing:'cubic-bezier(.22,.62,.27,1)'},
        {offset:.29, transform:'rotate(var(--arm)) translateX(-1.5%)', easing:'ease-out'},
        {offset:.36, transform:'rotate(var(--arm)) translateX(0)'},
        {offset:1, transform:'rotate(var(--arm)) translateX(0)'}
      ];
      const shadow = slot.querySelector('.m-saucer').animate([
        {offset:.31, boxShadow:'var(--resting-shadow)'},
        {offset:.48, boxShadow:'var(--lifted-shadow)'},
        {offset:1, boxShadow:'var(--lifted-shadow)'}
      ], timing);
      const label = description.animate([
        {offset:.48, opacity:1, transform:'translateY(0)', easing:'ease-in-out'},
        {offset:.85, opacity:0, transform:'translateY(-7px)'},
        {offset:1, opacity:0, transform:'translateY(-7px)'}
      ], timing);
      motions = [carry, shadow, label, ...Array.from(grip, part => part.animate(reach, timing))];
      carry.onfinish = () => {
        if (returning) return settle();
        serve();
        turnAround();
      };
    }
    reduced.addEventListener?.('change', settle);
    document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); });
    return (i, animate=true) => {
      requested = i;
      if (!animate || reduced.matches || document.hidden || !tray?.animate) return settle();
      if (motions.length) {
        // A second skip can turn the moving tray back without a jump or a queue.
        if (returning !== (visible === requested)) turnAround();
      } else if (visible !== requested) lift();
    };
  }
  const serveDish = createPlateService(platter, photos, reduce, i => {
    dishIndex = i;
    const dish = tracks[i];
    $('.m-track h2').textContent = dish.dish;
    $('.m-details p').replaceChildren(dish.description[0],document.createElement('br'),dish.description[1]);
    $('.m-details strong span').textContent = menuCards[i]?.dataset.cost || dish.price;
    favoriteState();
  });
  let gesture = [];
  function stopGesture() {
    gesture.forEach(animation => animation.cancel());
    gesture = [];
    hand?.removeAttribute('style');
  }
  function tapPlay() {
    if (!hand || reduce.matches || !hand.animate) return;
    stopGesture();
    const bounds = table.getBoundingClientRect();
    const button = play.getBoundingClientRect();
    const x = button.left + button.width/2 - bounds.left;
    const y = button.top + button.height/2 - bounds.top;
    // Pivot around the pad of the index finger, keeping the sleeve below the table edge.
    const height = (bounds.height - y) * 1.49;
    Object.assign(hand.style, {left:x+'px', top:y+'px', height:height+'px'});
    const pose = (dx,dy,angle,scale) =>
      'translate(-41.5%, -4.2%) translate('+dx+'%, '+dy+'%) rotate('+angle+'deg) scale('+scale+')';
    const duration = 1550;
    gesture = [
      hand.animate([
        {offset:0, opacity:1, transform:pose(55,83,-8,1.08), easing:'cubic-bezier(.15,.55,.18,1)'},
        {offset:.32, transform:pose(-1,-2,-29,1.045), easing:'ease-in'},
        {offset:.41, transform:pose(0,0,-28,1), easing:'ease-out'},
        {offset:.53, transform:pose(0,0,-27,1), easing:'ease-in-out'},
        {offset:.66, transform:pose(-1,-2.3,-29,1.05), easing:'cubic-bezier(.5,0,.7,.5)'},
        {offset:1, opacity:1, transform:pose(66,86,-17,1.08)}
      ], duration),
      play.animate([
        {offset:0, scale:1}, {offset:.31, scale:1}, {offset:.42, scale:.88},
        {offset:.52, scale:.9}, {offset:.65, scale:1.04}, {offset:.76, scale:1}, {offset:1, scale:1}
      ], duration)
    ];
    gesture[0].onfinish = stopGesture;
  }
  reduce.addEventListener?.('change', stopGesture);
  function togglePlayback() {
    if (mode !== 'local') return;
    if (audio.paused) {
      start();
      if (!mini?.visible()) tapPlay();
    } else {
      stopGesture();
      audio.pause();
    }
  }
  function select(i, resume=false) {
    stopGesture();
    generation++;
    index = (i+tracks.length)%tracks.length;
    const song = tracks[index][mode];
    audio.pause();
    stream?.replaceChildren();
    report('');
    serveDish(index, !mini?.visible());
    $('.m-number b').textContent = pad(index+1);
    if (mode === 'original') {
      if (audio.hasAttribute('src')) { audio.removeAttribute('src'); audio.load(); }
      const frame = document.createElement('iframe');
      frame.title = song.artist+' — '+song.title+' · Apple Music';
      frame.allow = 'encrypted-media';
      frame.src = 'https://embed.music.apple.com/us/song/'+song.apple;
      $('.listen').href = 'https://music.apple.com/us/song/'+song.apple;
      stream.append(frame);
    } else {
      $('.record b').textContent = song.title;
      $('.record span').textContent = song.artist;
      mini?.track(song, photos[index]);
      audio.src = new URL(song.file+'.mp3', audioBase).href;
      progress();
      if (resume) start();
    }
    renderPlayback();
  }
  function showSource(source) {
    mode = source;
    root.className = mode;
    tabs.forEach(tab => tab.setAttribute('aria-pressed',String(tab.dataset.source===mode)));
    const original = mode==='original';
    $('.legend h2').textContent = original ? 'Плейлист Helios' : 'Плейлист Milano';
    $('.legend a').hidden = !original;
    $('.hint').textContent = original
      ? 'Треки подобраны по кадрам ролика. Версия Indecision предположительная. Для прослушивания нужен интернет. Длина фрагмента зависит от Apple Music.'
      : 'Пять полных записей доступны без интернета. После окончания трека блюдо сменится автоматически.';
    rows.forEach((row,i)=>{
      row.querySelector('b').textContent = tracks[i][mode].title;
      row.querySelector('.artist').textContent = tracks[i][mode].artist;
    });
    select(index);
  }
  tabs.forEach(tab=>tab.onclick=()=>{
    if (tab.dataset.source===mode) return;
    showSource(tab.dataset.source);
    try {history.replaceState(null,'','#'+mode)} catch { /* File URL in a restricted webview. */ }
  });
  const skip = delta => select(index+delta,!audio.paused);
  $('.m-prev').onclick = () => skip(-1);
  $('.m-next').onclick = () => skip(1);
  play.onclick = togglePlayback;
  speaker.onclick = () => {audio.muted = !audio.muted};
  // Both control surfaces drive the same audio element and playlist.
  function mountMiniPlayer() {
    const bar = document.createElement('aside');
    bar.className = 'radio-mini';
    bar.setAttribute('aria-label', 'Radio Milano');
    bar.innerHTML = '<button type="button" class="mini-track"><span class="mini-cover"><img alt=""></span><span class="mini-info"><b></b><small></small></span></button>';
    const back = bar.querySelector('.mini-track');
    const cover = back.querySelector('img');
    const title = back.querySelector('b');
    const artist = back.querySelector('small');
    back.onclick = () => {
      play.focus({preventScroll:true});
      root.scrollIntoView({block:'center', behavior:reduce.matches ? 'instant' : 'smooth'});
    };
    function control(button, label) {
      const copy = button.cloneNode(true);
      copy.onclick = button.onclick;
      copy.setAttribute('aria-label', label);
      bar.append(copy);
      return copy;
    }
    control($('.m-prev'), 'Предыдущий трек');
    const toggle = control(play, 'Воспроизвести');
    control($('.m-next'), 'Следующий трек');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'mini-close';
    close.setAttribute('aria-label', 'Закрыть мини-плеер и поставить музыку на паузу');
    close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
    bar.append(close);
    document.body.append(bar);
    // Keep resume controls available on ordinary pauses, until explicitly closed.
    let enabled = false;
    audio.addEventListener('playing', () => {
      if (audio.paused || enabled) return;
      enabled = true;
      updateVisibility();
    });
    close.onclick = () => {
      enabled = false;
      audio.pause();
      updateVisibility();
    };
    const visible = () => bar.classList.contains('is-visible');
    // A direct jump from the hero to the menu can skip the radio entirely.
    function updateVisibility() {
      const past = enabled && table.getBoundingClientRect().bottom <= 0;
      if (past === visible()) return;
      bar.inert = !past;
      bar.classList.toggle('is-visible', past);
    }
    for (const event of ['scroll','resize','pageshow'])
      window.addEventListener(event, updateVisibility, {passive:true});
    updateVisibility();
    return {
      visible,
      track(song, photo) {
        cover.src = photo.src;
        title.textContent = song.title;
        artist.textContent = song.artist;
        back.setAttribute('aria-label', 'К Radio Milano. '+song.title+' — '+song.artist);
      },
      playback(active) {
        bar.classList.toggle('playing', active);
        toggle.setAttribute('aria-label', active ? 'Пауза' : 'Воспроизвести');
      },
      progress(fraction) {
        bar.style.setProperty('--played', (fraction * 100)+'%');
      }
    };
  }
  const mini = embedded ? mountMiniPlayer() : null;
  save.onclick = () => {
    if (embedded) {
      menuCards[dishIndex]?.querySelector('.save').click();
      return;
    }
    readFavorites();
    const id = tracks[dishIndex].id;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    try {localStorage.setItem(key,JSON.stringify([...favorites]))} catch { /* Keep in memory. */ }
    favoriteState();
    $('.m-sr').textContent = favorites.has(id) ? 'Добавлено в «Мой выбор»' : 'Убрано из выбора';
  };
  if (!embedded) window.addEventListener('storage',() => {readFavorites();favoriteState()});
  seek.oninput = () => {audio.currentTime = Number(seek.value);progress()};
  for (const event of ['timeupdate','durationchange','loadedmetadata']) audio.addEventListener(event,progress);
  for (const event of ['play','pause','volumechange']) audio.addEventListener(event,renderPlayback);
  audio.onended = () => {if (mode==='local' && audio.ended) select(index+1,true)};
  audio.onerror = () => {if(mode==='local' && audio.error) report('Не удалось открыть MP3. Выберите другой трек.')};
  platter.onpointerdown = e => {
    if (e.isPrimary && e.button===0) {
      hold = [e.clientX,e.clientY];
      platter.setPointerCapture(e.pointerId);
    }
  };
  platter.onpointerup = e => {
    if (!hold || !e.isPrimary) return;
    const x=e.clientX-hold[0],y=e.clientY-hold[1];
    hold=null;
    if(Math.abs(x)>36 && Math.abs(x)>Math.abs(y)*1.4) skip(x<0?1:-1);
  };
  platter.onpointercancel = () => {hold=null};
  if (embedded) select(0);
  else showSource(mode);
})();
