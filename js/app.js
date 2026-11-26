/**
 * Main interactive controller for "A Little Book About You"
 */
(function () {
  "use strict";

  const TOTAL_PAGES = 6;
  const audio = new window.DiaryAudio();
  const storage = window.DiaryStorage;

  let state = storage.loadState();
  let currentPage = 1;
  let isTurning = false;
  let isEditMode = false;
  let lightboxIndex = 0;
  let lightboxCollection = [];
  let toastTimer = null;

  // In-memory object URLs for blobs restored from IndexedDB or newly uploaded
  const objectUrls = new Map();

  // DOM References
  const bookCoverScene = document.getElementById("bookCoverScene");
  const openDiaryScene = document.getElementById("openDiaryScene");
  const openDiaryBtn = document.getElementById("openDiaryBtn");
  const closeBookBtn = document.getElementById("closeBookBtn");
  const prevPageBtn = document.getElementById("prevPageBtn");
  const nextPageBtn = document.getElementById("nextPageBtn");
  const pageIndicatorText = document.getElementById("pageIndicatorText");
  const pageTurnLeaf = document.getElementById("pageTurnLeaf");
  const ribbonTabs = Array.from(document.querySelectorAll(".ribbon-tab"));
  const spreads = Array.from(document.querySelectorAll(".diary-spread"));

  const musicToggleBtn = document.getElementById("musicToggleBtn");
  const musicStatusLabel = document.getElementById("musicStatusLabel");
  const editModeBtn = document.getElementById("editModeBtn");
  const personalizeBtn = document.getElementById("personalizeBtn");

  const polaroidBoardLeft = document.getElementById("polaroidBoardLeft");
  const polaroidBoardRight = document.getElementById("polaroidBoardRight");
  const photoUploadInput = document.getElementById("photoUploadInput");

  const vintageEnvelope = document.getElementById("vintageEnvelope");
  const notesColumnLeft = document.getElementById("notesColumnLeft");
  const notesColumnRight = document.getElementById("notesColumnRight");

  const filmReelBoard = document.getElementById("filmReelBoard");
  const videoUploadInput = document.getElementById("videoUploadInput");

  // Page 5 (10 photos) & Page 6 (5 videos)
  const page5GridLeft = document.getElementById("page5GridLeft");
  const page5GridRight = document.getElementById("page5GridRight");
  const page5CounterBadge = document.getElementById("page5CounterBadge");
  const page5BatchUploadInput = document.getElementById("page5BatchUploadInput");

  const page6GridLeft = document.getElementById("page6GridLeft");
  const page6GridRight = document.getElementById("page6GridRight");
  const page6CounterBadge = document.getElementById("page6CounterBadge");
  const page6BatchUploadInput = document.getElementById("page6BatchUploadInput");

  // Lightbox
  const photoLightbox = document.getElementById("photoLightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lightboxCloseBtn = document.getElementById("lightboxCloseBtn");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxDate = document.getElementById("lightboxDate");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxNote = document.getElementById("lightboxNote");
  const lightboxPrevBtn = document.getElementById("lightboxPrevBtn");
  const lightboxNextBtn = document.getElementById("lightboxNextBtn");

  // Personalization Drawer
  const personalizeDrawer = document.getElementById("personalizeDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const closeDrawerBtn = document.getElementById("closeDrawerBtn");
  const studioPhotoInput = document.getElementById("studioPhotoInput");
  const studioPhotoList = document.getElementById("studioPhotoList");
  const studioNotesList = document.getElementById("studioNotesList");
  const addSweetNoteBtn = document.getElementById("addSweetNoteBtn");
  const studioVideoInput = document.getElementById("studioVideoInput");
  const studioVideoList = document.getElementById("studioVideoList");
  const studioPage5PhotoInput = document.getElementById("studioPage5PhotoInput");
  const studioPage5PhotoList = document.getElementById("studioPage5PhotoList");
  const studioPage6VideoInput = document.getElementById("studioPage6VideoInput");
  const studioPage6VideoList = document.getElementById("studioPage6VideoList");
  const quickAudioInput = document.getElementById("quickAudioInput");
  const studioAudioInput = document.getElementById("studioAudioInput");
  const studioMusicPlayBtn = document.getElementById("studioMusicPlayBtn");
  const clearCustomAudioBtn = document.getElementById("clearCustomAudioBtn");
  const studioAudioName = document.getElementById("studioAudioName");
  const inputMusicTitle = document.getElementById("inputMusicTitle");
  const inputOfflineMusicPath = document.getElementById("inputOfflineMusicPath");
  const inputMusicVolume = document.getElementById("inputMusicVolume");
  const musicVolumeValue = document.getElementById("musicVolumeValue");
  const inputMusicLoop = document.getElementById("inputMusicLoop");
  const exportSavedEditsBtn = document.getElementById("exportSavedEditsBtn");
  const copyEditsBtn = document.getElementById("copyEditsBtn");
  const resetDiaryBtn = document.getElementById("resetDiaryBtn");

  const diaryToast = document.getElementById("diaryToast");

  // Field bindings between state keys and studio input IDs
  const TEXT_FIELD_MAP = {
    recipientName: "inputRecipientName",
    senderName: "inputSenderName",
    specialDate: "inputSpecialDate",
    coverTitle: "inputCoverTitle",
    coverSubtitle: "inputCoverSubtitle",
    page1Heading: "inputPage1Heading",
    page1Body: "inputPage1Body",
    page1SideNote: "inputPage1SideNote",
    page2Heading: "inputPage2Heading",
    page2Intro: "inputPage2Intro",
    page3Heading: "inputPage3Heading",
    page4Heading: "inputPage4Heading",
    page4Letter: "inputPage4Letter",
    page4Closing: "inputPage4Closing",
    page5Heading: "inputPage5Heading",
    page5Intro: "inputPage5Intro",
    page6Heading: "inputPage6Heading",
    page6Intro: "inputPage6Intro"
  };

  /* ========================================================================
     Initialization
     ======================================================================== */
  async function init() {
    await hydrateStoredMedia();
    bindAllText();
    renderPhotos();
    renderSweetNotes();
    renderVideos();
    renderPage5Photos();
    renderPage6Videos();
    populateStudioInputs();
    updateMusicUI(false);
    updatePageControls();
    attachEventListeners();
  }

  async function hydrateStoredMedia() {
    for (const photo of state.photos) {
      if (!photo.isSample && !objectUrls.has(photo.id)) {
        const blob = await storage.getBlob(photo.id);
        if (blob) {
          objectUrls.set(photo.id, URL.createObjectURL(blob));
        }
      }
    }
    for (const slot of state.page5Photos || []) {
      if (slot.id && !objectUrls.has(slot.id)) {
        const blob = await storage.getBlob(slot.id);
        if (blob) {
          objectUrls.set(slot.id, URL.createObjectURL(blob));
        }
      }
    }
    for (const video of state.videos) {
      if (!objectUrls.has(video.id)) {
        const blob = await storage.getBlob(video.id);
        if (blob) {
          objectUrls.set(video.id, URL.createObjectURL(blob));
        }
      }
    }
    for (const slot of state.page6Videos || []) {
      if (slot.id && !objectUrls.has(slot.id)) {
        const blob = await storage.getBlob(slot.id);
        if (blob) {
          objectUrls.set(slot.id, URL.createObjectURL(blob));
        }
      }
    }
    audio.setVolume(state.musicVolume ?? 0.55);
    audio.setLoop(state.musicLoop !== false);
    if (state.offlineMusicPath) {
      audio.setOfflineTrackPath(state.offlineMusicPath);
    }
    if (state.customAudioMeta && state.customAudioMeta.id) {
      const audioBlob = await storage.getBlob(state.customAudioMeta.id);
      if (audioBlob) {
        const url = URL.createObjectURL(audioBlob);
        objectUrls.set(state.customAudioMeta.id, url);
        audio.setCustomAudio(url);
      }
    }
  }

  /* ========================================================================
     Helpers & Text Binding
     ======================================================================== */
  function showToast(message) {
    diaryToast.textContent = message;
    diaryToast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      diaryToast.hidden = true;
    }, 2600);
  }

  function persistState() {
    storage.saveState(state);
  }

  function bindAllText() {
    const boundElements = document.querySelectorAll("[data-bind]");
    boundElements.forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (key === "page3Note1") {
        const first = state.page3Notes[0];
        el.textContent = first ? first.text : "";
      } else if (Object.prototype.hasOwnProperty.call(state, key)) {
        el.textContent = state[key];
      }
    });

    if (state.coverTitle) {
      document.title = `${state.coverTitle} — Birthday Diary`;
    }
  }

  function getPhotoUrl(photo) {
    return objectUrls.get(photo.id) || photo.src || "";
  }

  /* ========================================================================
     Opening & Closing Book + Page Turning
     ======================================================================== */
  function openDiary() {
    bookCoverScene.classList.add("is-opening");

    // Start music only after user interaction
    if (!audio.isPlaying) {
      audio.start();
      updateMusicUI(true);
    }

    window.setTimeout(() => {
      bookCoverScene.classList.add("is-hidden");
      bookCoverScene.classList.remove("is-opening");
      bookCoverScene.setAttribute("aria-hidden", "true");

      openDiaryScene.classList.remove("is-hidden");
      openDiaryScene.classList.add("is-entering");
      openDiaryScene.setAttribute("aria-hidden", "false");

      requestAnimationFrame(() => {
        openDiaryScene.classList.remove("is-entering");
      });
    }, 520);
  }

  function closeDiaryToCover() {
    pauseAllVideos();
    openDiaryScene.classList.add("is-hidden");
    openDiaryScene.setAttribute("aria-hidden", "true");

    bookCoverScene.classList.remove("is-hidden");
    bookCoverScene.setAttribute("aria-hidden", "false");
  }

  function goToPage(targetPage) {
    if (isTurning || targetPage === currentPage) return;
    if (targetPage < 1 || targetPage > TOTAL_PAGES) return;

    const direction = targetPage > currentPage ? "next" : "prev";
    isTurning = true;
    pauseAllVideos();
    audio.playPageTurn();

    const isMobile = window.matchMedia("(max-width: 920px)").matches;
    if (!isMobile) {
      pageTurnLeaf.classList.remove("is-turning-next", "is-turning-prev");
      void pageTurnLeaf.offsetWidth; // trigger reflow for animation
      pageTurnLeaf.classList.add(
        direction === "next" ? "is-turning-next" : "is-turning-prev"
      );
    }

    const switchDelay = isMobile ? 60 : 300;
    const finishDelay = isMobile ? 220 : 630;

    window.setTimeout(() => {
      currentPage = targetPage;
      spreads.forEach((spread) => {
        const pageNum = Number(spread.getAttribute("data-page"));
        if (pageNum === currentPage) {
          spread.hidden = false;
          spread.classList.add("is-fade-in");
        } else {
          spread.hidden = true;
          spread.classList.remove("is-fade-in");
        }
      });
      updatePageControls();
    }, switchDelay);

    window.setTimeout(() => {
      pageTurnLeaf.classList.remove("is-turning-next", "is-turning-prev");
      isTurning = false;
    }, finishDelay);
  }

  function updatePageControls() {
    const padded = String(currentPage).padStart(2, "0");
    pageIndicatorText.textContent = `Page ${padded} of 0${TOTAL_PAGES}`;
    prevPageBtn.disabled = currentPage <= 1;
    nextPageBtn.disabled = currentPage >= TOTAL_PAGES;

    ribbonTabs.forEach((tab) => {
      const pageNum = Number(tab.getAttribute("data-goto-page"));
      tab.classList.toggle("is-active", pageNum === currentPage);
    });
  }

  function updateMusicUI(playing) {
    musicToggleBtn.setAttribute("aria-pressed", String(playing));
    const title = (state.musicTitle || "").trim();
    const shortTitle = title && title !== "Built-in Music Box Waltz"
      ? (title.length > 16 ? `${title.slice(0, 15)}…` : title)
      : "Music";
    musicStatusLabel.textContent = playing ? `${shortTitle} On` : `${shortTitle} Off`;
    musicToggleBtn.title = title ? `Active track: ${title}` : "Play or mute background music";
    if (studioMusicPlayBtn) {
      studioMusicPlayBtn.textContent = playing ? "Pause Music" : "Play Music";
    }
  }

  /* ========================================================================
     PAGE 02: Polaroid Photo Gallery & Lightbox
     ======================================================================== */
  function renderPhotos() {
    polaroidBoardLeft.innerHTML = "";
    polaroidBoardRight.innerHTML = "";

    const validPhotos = state.photos.filter(
      (p) => p.isSample || Boolean(p.src) || objectUrls.has(p.id)
    );

    if (validPhotos.length === 0) {
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "diary-intro-note";
      emptyMsg.textContent = "No photographs yet—upload your favorite moments to pin Polaroids here.";
      polaroidBoardLeft.appendChild(emptyMsg);
    } else {
      const leftCount =
        validPhotos.length <= 3 ? 1 : Math.floor(validPhotos.length / 2);
      validPhotos.forEach((photo, index) => {
        const card = createPolaroidElement(photo, {
          onOpen: () => openLightbox(index, validPhotos),
          onDelete: () => deletePhoto(photo.id)
        });
        if (index < leftCount) {
          polaroidBoardLeft.appendChild(card);
        } else {
          polaroidBoardRight.appendChild(card);
        }
      });
    }

    renderStudioPhotoList();
  }

  function createPolaroidElement(photo, options) {
    const opts = options || {};
    const card = document.createElement("figure");
    card.className = opts.compact ? "polaroid-card polaroid-card--compact" : "polaroid-card";
    card.style.transform = `rotate(${photo.angle || 0}deg)`;
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View enlarged photo: ${photo.caption}`);

    const tape = document.createElement("div");
    tape.className = "polaroid-tape";
    tape.setAttribute("aria-hidden", "true");

    const wrap = document.createElement("div");
    wrap.className = "polaroid-photo-wrap";

    const img = document.createElement("img");
    img.src = getPhotoUrl(photo);
    img.alt = photo.caption || "Birthday memory photograph";
    img.loading = "lazy";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "polaroid-delete-btn";
    delBtn.setAttribute("aria-label", `Remove photo ${photo.caption}`);
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (opts.onDelete) opts.onDelete();
    });

    wrap.appendChild(img);
    wrap.appendChild(delBtn);

    const meta = document.createElement("figcaption");
    meta.className = "polaroid-meta";

    const syncStudio = opts.onSyncStudio || renderStudioPhotoList;

    const dateEl = document.createElement("span");
    dateEl.className = "polaroid-date";
    dateEl.textContent = photo.date || "Sweet Memory";
    dateEl.setAttribute("data-editable", "photo-date");
    dateEl.addEventListener("click", (e) => {
      if (isEditMode) e.stopPropagation();
    });
    dateEl.addEventListener("input", () => {
      photo.date = dateEl.textContent;
      persistState();
      syncStudio();
    });

    const captionEl = document.createElement("p");
    captionEl.className = "polaroid-caption";
    captionEl.textContent = photo.caption || "A favorite moment";
    captionEl.setAttribute("data-editable", "photo-caption");
    captionEl.addEventListener("click", (e) => {
      if (isEditMode) e.stopPropagation();
    });
    captionEl.addEventListener("input", () => {
      photo.caption = captionEl.textContent;
      persistState();
      syncStudio();
    });

    const noteEl = document.createElement("p");
    noteEl.className = "polaroid-note";
    noteEl.textContent = photo.note || "";
    noteEl.setAttribute("data-editable", "photo-note");
    noteEl.addEventListener("click", (e) => {
      if (isEditMode) e.stopPropagation();
    });
    noteEl.addEventListener("input", () => {
      photo.note = noteEl.textContent;
      persistState();
      syncStudio();
    });

    if (isEditMode) {
      dateEl.contentEditable = "true";
      captionEl.contentEditable = "true";
      noteEl.contentEditable = "true";
    }

    meta.appendChild(dateEl);
    meta.appendChild(captionEl);
    if (!opts.compact || photo.note) {
      meta.appendChild(noteEl);
    }

    card.appendChild(tape);
    card.appendChild(wrap);
    card.appendChild(meta);

    card.addEventListener("click", () => {
      if (isEditMode) return;
      if (opts.onOpen) opts.onOpen();
    });

    card.addEventListener("keydown", (e) => {
      if (!isEditMode && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        if (opts.onOpen) opts.onOpen();
      }
    });

    return card;
  }

  async function handlePhotoUpload(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;

    const angles = [-3.6, 2.4, -1.9, 3.1, -2.5, 1.8];
    // Remove default sample placeholders once user adds real photos? Keep them optional,
    // or remove samples only if all current photos are samples to give a clean start:
    const hasOnlySamples = state.photos.every((p) => p.isSample);
    if (hasOnlySamples) {
      state.photos = [];
    }

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const id = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await storage.saveBlob(id, file);
      objectUrls.set(id, URL.createObjectURL(file));

      const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      state.photos.push({
        id,
        isSample: false,
        src: "",
        date: "Memory",
        caption: cleanName || "Our special moment",
        note: "Click to view full memory",
        angle: angles[(state.photos.length + i) % angles.length]
      });
    }

    persistState();
    renderPhotos();
    showToast(`Added ${files.length} Polaroid${files.length > 1 ? "s" : ""}`);
  }

  async function deletePhoto(id) {
    state.photos = state.photos.filter((p) => p.id !== id);
    if (objectUrls.has(id)) {
      URL.revokeObjectURL(objectUrls.get(id));
      objectUrls.delete(id);
    }
    await storage.deleteBlob(id);
    persistState();
    renderPhotos();
  }

  function openLightbox(index, collection) {
    if (Array.isArray(collection)) {
      lightboxCollection = collection;
    } else if (!lightboxCollection.length) {
      lightboxCollection = state.photos.filter((p) => p.isSample || objectUrls.has(p.id));
    }
    if (!lightboxCollection.length) return;

    lightboxIndex = ((index % lightboxCollection.length) + lightboxCollection.length) % lightboxCollection.length;
    const photo = lightboxCollection[lightboxIndex];

    lightboxImg.src = getPhotoUrl(photo);
    lightboxImg.alt = photo.caption || "Enlarged memory";
    lightboxDate.textContent = photo.date || "";
    lightboxCaption.textContent = photo.caption || "";
    lightboxNote.textContent = photo.note || "";

    photoLightbox.hidden = false;
    lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    photoLightbox.hidden = true;
  }

  /* ========================================================================
     PAGE 03: Interactive Envelope & Folded Sweet Notes
     ======================================================================== */
  function renderSweetNotes() {
    notesColumnLeft.innerHTML = "";
    notesColumnRight.innerHTML = "";

    // Note 0 is tucked inside the vintage envelope on Page 3 Left
    const first = state.page3Notes[0];
    const envNote = document.querySelector("[data-bind='page3Note1']");
    if (envNote && first) {
      envNote.textContent = first.text;
    }

    const remaining = state.page3Notes.slice(1);
    remaining.forEach((note, idx) => {
      const card = createSweetNoteCard(note, idx);
      if (idx === 0) {
        notesColumnLeft.appendChild(card);
      } else {
        notesColumnRight.appendChild(card);
      }
    });

    renderStudioNotesList();
  }

  function createSweetNoteCard(note, idx) {
    const variants = [
      "scrap-note-card--ruled",
      "scrap-note-card--stamp",
      "scrap-note-card--folded"
    ];
    const rotations = ["-1.4deg", "1.3deg", "-1.1deg", "1.6deg"];

    const card = document.createElement("div");
    card.className = `scrap-note-card ${variants[idx % variants.length]}`;
    card.style.transform = `rotate(${rotations[idx % rotations.length]})`;
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Toggle folded note: ${note.tag || "Note"}`);

    const header = document.createElement("div");
    header.className = "scrap-note-header";
    header.innerHTML = `<span>✦ ${escapeHtml(note.tag || "Little note")}</span><span>♡</span>`;

    const body = document.createElement("p");
    body.className = "scrap-note-body";
    body.textContent = note.text;
    body.setAttribute("data-editable", "sweet-note");

    if (isEditMode) {
      body.contentEditable = "true";
    }

    body.addEventListener("click", (e) => {
      if (isEditMode) e.stopPropagation();
    });
    body.addEventListener("input", () => {
      note.text = body.textContent;
      persistState();
      renderStudioNotesList();
    });

    const cue = document.createElement("span");
    cue.className = "scrap-fold-cue";
    cue.textContent = "Tap to fold / unfold";

    card.appendChild(header);
    card.appendChild(body);
    card.appendChild(cue);

    const toggleFold = () => {
      if (isEditMode) return;
      card.classList.toggle("is-folded");
    };

    card.addEventListener("click", toggleFold);
    card.addEventListener("keydown", (e) => {
      if (!isEditMode && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        toggleFold();
      }
    });

    return card;
  }

  /* ========================================================================
     PAGE 04: Vintage Film Frames & Video Playback
     ======================================================================== */
  function renderVideos() {
    filmReelBoard.innerHTML = "";

    const validVideos = state.videos.filter((v) => objectUrls.has(v.id));

    if (!validVideos.length) {
      const placeholder = document.createElement("div");
      placeholder.className = "empty-film-placeholder";
      placeholder.innerHTML = `
        <div style="font-size: 1.8rem;">🎞️</div>
        <p>Your film reel is ready—click "Add Personal Videos" above to place clips inside vintage frames.</p>
      `;
      filmReelBoard.appendChild(placeholder);
    } else {
      validVideos.forEach((vid) => {
        filmReelBoard.appendChild(
          createFilmFrameElement(vid, {
            onDelete: () => deleteVideo(vid.id),
            onSyncStudio: renderStudioVideoList
          })
        );
      });
    }

    renderStudioVideoList();
  }

  function createFilmFrameElement(vid, options) {
    const opts = options || {};
    const syncStudio = opts.onSyncStudio || renderStudioVideoList;
    const card = document.createElement("div");
    card.className = "film-frame-card";

    const box = document.createElement("div");
    box.className = "film-video-box";

    const videoEl = document.createElement("video");
    videoEl.src = objectUrls.get(vid.id);
    videoEl.setAttribute("playsinline", "");
    videoEl.setAttribute("webkit-playsinline", "");
    videoEl.preload = "metadata";
    videoEl.controls = false;

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "film-play-overlay";
    playBtn.setAttribute("aria-label", `Play or pause video: ${vid.caption}`);
    playBtn.innerHTML = `<span class="film-play-circle">▶</span>`;

    const syncPlayUI = () => {
      const playing = !videoEl.paused && !videoEl.ended;
      playBtn.classList.toggle("is-playing", playing);
      playBtn.innerHTML = `<span class="film-play-circle">${playing ? "❚❚" : "▶"}</span>`;
    };

    playBtn.addEventListener("click", () => {
      if (videoEl.paused || videoEl.ended) {
        // Pause background music gently while watching a personal video
        if (audio.isPlaying) {
          audio.stop();
          updateMusicUI(false);
        }
        videoEl.play();
      } else {
        videoEl.pause();
      }
      syncPlayUI();
    });

    videoEl.addEventListener("play", syncPlayUI);
    videoEl.addEventListener("pause", syncPlayUI);
    videoEl.addEventListener("ended", syncPlayUI);

    box.appendChild(videoEl);
    box.appendChild(playBtn);

    const meta = document.createElement("div");
    meta.className = "film-meta";

    const textWrap = document.createElement("div");
    const cap = document.createElement("p");
    cap.className = "film-caption";
    cap.textContent = vid.caption || "Moving Memory";
    cap.setAttribute("data-editable", "video-caption");
    cap.addEventListener("input", () => {
      vid.caption = cap.textContent;
      persistState();
      syncStudio();
    });

    const desc = document.createElement("p");
    desc.className = "film-desc";
    desc.textContent = vid.description || "Captured with love";
    desc.setAttribute("data-editable", "video-desc");
    desc.addEventListener("input", () => {
      vid.description = desc.textContent;
      persistState();
      syncStudio();
    });

    if (isEditMode) {
      cap.contentEditable = "true";
      desc.contentEditable = "true";
    }

    textWrap.appendChild(cap);
    textWrap.appendChild(desc);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "film-remove-btn";
    removeBtn.setAttribute("aria-label", `Remove video ${vid.caption}`);
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      if (opts.onDelete) opts.onDelete();
    });

    meta.appendChild(textWrap);
    meta.appendChild(removeBtn);

    card.appendChild(box);
    card.appendChild(meta);
    return card;
  }

  function pauseAllVideos() {
    document.querySelectorAll(".film-video-box video").forEach((v) => {
      if (!v.paused) v.pause();
    });
  }

  async function handleVideoUpload(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("video/"));
    if (!files.length) return;

    for (const file of files) {
      const id = `video-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await storage.saveBlob(id, file);
      objectUrls.set(id, URL.createObjectURL(file));

      const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      state.videos.push({
        id,
        caption: cleanName || "Our Moving Memory",
        description: "Tap play to relive this moment"
      });
    }

    persistState();
    renderVideos();
    showToast(`Added ${files.length} video${files.length > 1 ? "s" : ""}`);
  }

  async function deleteVideo(id) {
    state.videos = state.videos.filter((v) => v.id !== id);
    if (objectUrls.has(id)) {
      URL.revokeObjectURL(objectUrls.get(id));
      objectUrls.delete(id);
    }
    await storage.deleteBlob(id);
    persistState();
    renderVideos();
  }

  /* ========================================================================
     PAGE 05: Ten Cherished Frames (10-Photo Album)
     ======================================================================== */
  function renderPage5Photos() {
    if (!page5GridLeft || !page5GridRight) return;
    page5GridLeft.innerHTML = "";
    page5GridRight.innerHTML = "";

    const slots = state.page5Photos || [];
    const filledPhotos = slots.filter(
      (s) => Boolean(s.src) || (s.id && objectUrls.has(s.id))
    );
    if (page5CounterBadge) {
      page5CounterBadge.textContent = `${filledPhotos.length} / 10 Photos`;
    }

    slots.forEach((slot, idx) => {
      const targetBoard = idx < 5 ? page5GridLeft : page5GridRight;
      if (Boolean(slot.src) || (slot.id && objectUrls.has(slot.id))) {
        const filledIdx = filledPhotos.indexOf(slot);
        const card = createPolaroidElement(slot, {
          compact: true,
          onOpen: () => openLightbox(filledIdx, filledPhotos),
          onDelete: () => clearPage5Slot(idx),
          onSyncStudio: renderStudioPage5PhotoList
        });
        targetBoard.appendChild(card);
      } else {
        const emptySlot = document.createElement("button");
        emptySlot.type = "button";
        emptySlot.className = "photo-slot-empty";
        emptySlot.setAttribute("aria-label", `Add photo for slot ${idx + 1} of 10`);
        emptySlot.innerHTML = `
          <span class="slot-number-tag">#${String(idx + 1).padStart(2, "0")}</span>
          <span class="slot-plus-icon" aria-hidden="true">+</span>
          <span class="slot-prompt-text">Add Photo</span>
        `;
        emptySlot.addEventListener("click", () => pickSingleFile("image/*", (file) => assignPage5SlotFile(idx, file)));
        targetBoard.appendChild(emptySlot);
      }
    });

    renderStudioPage5PhotoList();
  }

  async function assignPage5SlotFile(slotIndex, file) {
    if (!file || !file.type.startsWith("image/")) return;
    const slot = state.page5Photos[slotIndex];
    if (!slot) return;

    if (slot.id && objectUrls.has(slot.id)) {
      URL.revokeObjectURL(objectUrls.get(slot.id));
      objectUrls.delete(slot.id);
      await storage.deleteBlob(slot.id);
    }

    const id = `p5-photo-${slotIndex}-${Date.now()}`;
    await storage.saveBlob(id, file);
    objectUrls.set(id, URL.createObjectURL(file));

    const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    slot.id = id;
    slot.src = "";
    slot.date = `Photo #${String(slotIndex + 1).padStart(2, "0")}`;
    slot.caption = cleanName || "A favorite moment";
    persistState();
    renderPage5Photos();
  }

  async function handlePage5BatchUpload(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;

    let added = 0;
    for (const file of files) {
      const nextIdx = state.page5Photos.findIndex((s) => !s.src && (!s.id || !objectUrls.has(s.id)));
      if (nextIdx === -1) break;
      await assignPage5SlotFile(nextIdx, file);
      added += 1;
    }

    if (added < files.length) {
      showToast(`Added ${added} photo${added === 1 ? "" : "s"} — Page 05 holds up to 10 photos`);
    } else {
      showToast(`Added ${added} photo${added === 1 ? "" : "s"} to Page 05`);
    }
  }

  async function clearPage5Slot(slotIndex) {
    const slot = state.page5Photos[slotIndex];
    if (!slot) return;
    if (slot.id && objectUrls.has(slot.id)) {
      URL.revokeObjectURL(objectUrls.get(slot.id));
      objectUrls.delete(slot.id);
    }
    if (slot.id) {
      await storage.deleteBlob(slot.id);
    }
    slot.id = null;
    slot.src = "";
    slot.date = `Photo #${String(slotIndex + 1).padStart(2, "0")}`;
    slot.caption = "A favorite moment";
    slot.note = "";
    persistState();
    renderPage5Photos();
  }

  /* ========================================================================
     PAGE 06: Five Reels in Motion (5-Video Showcase)
     ======================================================================== */
  function renderPage6Videos() {
    if (!page6GridLeft || !page6GridRight) return;
    page6GridLeft.innerHTML = "";
    page6GridRight.innerHTML = "";

    const slots = state.page6Videos || [];
    const filledCount = slots.filter((s) => s.id && objectUrls.has(s.id)).length;
    if (page6CounterBadge) {
      page6CounterBadge.textContent = `${filledCount} / 5 Videos`;
    }

    slots.forEach((slot, idx) => {
      const targetBoard = idx < 2 ? page6GridLeft : page6GridRight;
      if (slot.id && objectUrls.has(slot.id)) {
        const frame = createFilmFrameElement(slot, {
          onDelete: () => clearPage6Slot(idx),
          onSyncStudio: renderStudioPage6VideoList
        });
        targetBoard.appendChild(frame);
      } else {
        const emptyReel = document.createElement("button");
        emptyReel.type = "button";
        emptyReel.className = "video-slot-empty";
        emptyReel.setAttribute("aria-label", `Add video for reel ${idx + 1} of 5`);
        emptyReel.innerHTML = `
          <div class="video-slot-empty-left">
            <span class="video-slot-reel-badge">REEL #0${idx + 1}</span>
            <div>
              <p class="video-slot-empty-title">Add Video Memory #${idx + 1}</p>
              <p class="video-slot-empty-sub">Tap to pick a personal clip (MP4 / MOV / WebM)</p>
            </div>
          </div>
          <span class="slot-plus-icon" aria-hidden="true">+</span>
        `;
        emptyReel.addEventListener("click", () => pickSingleFile("video/*", (file) => assignPage6SlotFile(idx, file)));
        targetBoard.appendChild(emptyReel);
      }
    });

    renderStudioPage6VideoList();
  }

  async function assignPage6SlotFile(slotIndex, file) {
    if (!file || !file.type.startsWith("video/")) return;
    const slot = state.page6Videos[slotIndex];
    if (!slot) return;

    if (slot.id && objectUrls.has(slot.id)) {
      URL.revokeObjectURL(objectUrls.get(slot.id));
      objectUrls.delete(slot.id);
      await storage.deleteBlob(slot.id);
    }

    const id = `p6-video-${slotIndex}-${Date.now()}`;
    await storage.saveBlob(id, file);
    objectUrls.set(id, URL.createObjectURL(file));

    const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    slot.id = id;
    slot.caption = cleanName || `Reel #0${slotIndex + 1}`;
    slot.description = "Tap play to relive this moment";
    persistState();
    renderPage6Videos();
  }

  async function handlePage6BatchUpload(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("video/"));
    if (!files.length) return;

    let added = 0;
    for (const file of files) {
      const nextIdx = state.page6Videos.findIndex((s) => !s.id || !objectUrls.has(s.id));
      if (nextIdx === -1) break;
      await assignPage6SlotFile(nextIdx, file);
      added += 1;
    }

    if (added < files.length) {
      showToast(`Added ${added} video${added === 1 ? "" : "s"} — Page 06 holds up to 5 videos`);
    } else {
      showToast(`Added ${added} video${added === 1 ? "" : "s"} to Page 06`);
    }
  }

  async function clearPage6Slot(slotIndex) {
    const slot = state.page6Videos[slotIndex];
    if (!slot) return;
    if (slot.id && objectUrls.has(slot.id)) {
      URL.revokeObjectURL(objectUrls.get(slot.id));
      objectUrls.delete(slot.id);
    }
    if (slot.id) {
      await storage.deleteBlob(slot.id);
    }
    slot.id = null;
    slot.caption = `Reel #0${slotIndex + 1}`;
    slot.description = "Tap play to relive this moment";
    persistState();
    renderPage6Videos();
  }

  function pickSingleFile(acceptType, onSelected) {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = acceptType;
    picker.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) onSelected(file);
    });
    picker.click();
  }

  /* ========================================================================
     Quick Edit Mode & Personalization Studio Drawer
     ======================================================================== */
  function toggleEditMode() {
    isEditMode = !isEditMode;
    document.body.classList.toggle("is-edit-mode", isEditMode);
    editModeBtn.setAttribute("aria-pressed", String(isEditMode));

    document.querySelectorAll("[data-editable]").forEach((el) => {
      el.contentEditable = isEditMode ? "true" : "false";
    });

    showToast(isEditMode ? "Quick Edit on — click any text to edit" : "Edits saved");
  }

  function openPersonalizeDrawer() {
    populateStudioInputs();
    personalizeDrawer.hidden = false;
    personalizeBtn.setAttribute("aria-expanded", "true");
    closeDrawerBtn.focus();
  }

  function closePersonalizeDrawer() {
    personalizeDrawer.hidden = true;
    personalizeBtn.setAttribute("aria-expanded", "false");
  }

  function populateStudioInputs() {
    Object.entries(TEXT_FIELD_MAP).forEach(([key, inputId]) => {
      const input = document.getElementById(inputId);
      if (input) {
        input.value = state[key] || "";
      }
    });

    if (inputMusicTitle) inputMusicTitle.value = state.musicTitle || "Built-in Music Box Waltz";
    if (inputOfflineMusicPath) inputOfflineMusicPath.value = state.offlineMusicPath || "";
    const volPct = Math.round((state.musicVolume ?? 0.55) * 100);
    if (inputMusicVolume) inputMusicVolume.value = String(volPct);
    if (musicVolumeValue) musicVolumeValue.textContent = `${volPct}%`;
    if (inputMusicLoop) inputMusicLoop.checked = state.musicLoop !== false;

    if (state.customAudioMeta) {
      studioAudioName.textContent = `Active offline file: ${state.customAudioMeta.name}`;
    } else if (state.offlineMusicPath) {
      studioAudioName.textContent = `Active folder track: ${state.offlineMusicPath}`;
    } else {
      studioAudioName.textContent = "Active audio: Built-in Music Box Waltz";
    }

    renderStudioPhotoList();
    renderStudioNotesList();
    renderStudioVideoList();
    renderStudioPage5PhotoList();
    renderStudioPage6VideoList();
  }

  function renderStudioPhotoList() {
    if (!studioPhotoList) return;
    studioPhotoList.innerHTML = "";

    state.photos.forEach((photo) => {
      const item = document.createElement("div");
      item.className = "studio-media-item";

      const top = document.createElement("div");
      top.className = "studio-media-top";

      const thumb = document.createElement("img");
      thumb.className = "studio-thumb";
      thumb.src = getPhotoUrl(photo);
      thumb.alt = "";

      const dateInput = document.createElement("input");
      dateInput.type = "text";
      dateInput.value = photo.date || "";
      dateInput.placeholder = "Date label (e.g., May 2025)";
      dateInput.addEventListener("input", () => {
        photo.date = dateInput.value;
        persistState();
        renderPhotos();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "studio-btn studio-btn--danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => deletePhoto(photo.id));

      top.appendChild(thumb);
      top.appendChild(dateInput);
      top.appendChild(delBtn);

      const capInput = document.createElement("input");
      capInput.type = "text";
      capInput.value = photo.caption || "";
      capInput.placeholder = "Photo caption";
      capInput.addEventListener("input", () => {
        photo.caption = capInput.value;
        persistState();
        renderPhotos();
      });

      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.value = photo.note || "";
      noteInput.placeholder = "Little side note";
      noteInput.addEventListener("input", () => {
        photo.note = noteInput.value;
        persistState();
        renderPhotos();
      });

      item.appendChild(top);
      item.appendChild(capInput);
      item.appendChild(noteInput);
      studioPhotoList.appendChild(item);
    });
  }

  function renderStudioNotesList() {
    if (!studioNotesList) return;
    studioNotesList.innerHTML = "";

    state.page3Notes.forEach((note, idx) => {
      const item = document.createElement("div");
      item.className = "studio-media-item";

      const tagInput = document.createElement("input");
      tagInput.type = "text";
      tagInput.value = note.tag || "";
      tagInput.placeholder = "Note label";
      tagInput.addEventListener("input", () => {
        note.tag = tagInput.value;
        persistState();
        renderSweetNotes();
      });

      const textInput = document.createElement("input");
      textInput.type = "text";
      textInput.value = note.text || "";
      textInput.placeholder = "Sweet message";
      textInput.addEventListener("input", () => {
        note.text = textInput.value;
        persistState();
        renderSweetNotes();
      });

      item.appendChild(tagInput);
      item.appendChild(textInput);

      if (idx > 0) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "studio-btn studio-btn--danger";
        delBtn.textContent = "Remove Note";
        delBtn.addEventListener("click", () => {
          state.page3Notes = state.page3Notes.filter((n) => n.id !== note.id);
          persistState();
          renderSweetNotes();
        });
        item.appendChild(delBtn);
      }

      studioNotesList.appendChild(item);
    });
  }

  function renderStudioVideoList() {
    if (!studioVideoList) return;
    studioVideoList.innerHTML = "";

    state.videos.forEach((vid) => {
      const item = document.createElement("div");
      item.className = "studio-media-item";

      const capInput = document.createElement("input");
      capInput.type = "text";
      capInput.value = vid.caption || "";
      capInput.placeholder = "Video caption";
      capInput.addEventListener("input", () => {
        vid.caption = capInput.value;
        persistState();
        renderVideos();
      });

      const descInput = document.createElement("input");
      descInput.type = "text";
      descInput.value = vid.description || "";
      descInput.placeholder = "Video description";
      descInput.addEventListener("input", () => {
        vid.description = descInput.value;
        persistState();
        renderVideos();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "studio-btn studio-btn--danger";
      delBtn.textContent = "Remove Video";
      delBtn.addEventListener("click", () => deleteVideo(vid.id));

      item.appendChild(capInput);
      item.appendChild(descInput);
      item.appendChild(delBtn);
      studioVideoList.appendChild(item);
    });
  }

  function renderStudioPage5PhotoList() {
    if (!studioPage5PhotoList) return;
    studioPage5PhotoList.innerHTML = "";

    (state.page5Photos || []).forEach((slot, idx) => {
      const hasPhoto = Boolean(slot.src) || Boolean(slot.id && objectUrls.has(slot.id));
      const item = document.createElement("div");
      item.className = "studio-media-item";

      const top = document.createElement("div");
      top.className = "studio-media-top";

      if (hasPhoto) {
        const thumb = document.createElement("img");
        thumb.className = "studio-thumb";
        thumb.src = getPhotoUrl(slot);
        thumb.alt = "";
        top.appendChild(thumb);
      }

      const labelInput = document.createElement("input");
      labelInput.type = "text";
      labelInput.value = slot.date || "";
      labelInput.placeholder = `Photo #${idx + 1} date/label`;
      labelInput.addEventListener("input", () => {
        slot.date = labelInput.value;
        persistState();
        renderPage5Photos();
      });
      top.appendChild(labelInput);

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = hasPhoto ? "studio-btn studio-btn--danger" : "studio-btn studio-btn--secondary";
      actionBtn.textContent = hasPhoto ? "Remove" : `Pick #${idx + 1}`;
      actionBtn.addEventListener("click", () => {
        if (hasPhoto) clearPage5Slot(idx);
        else pickSingleFile("image/*", (file) => assignPage5SlotFile(idx, file));
      });
      top.appendChild(actionBtn);

      item.appendChild(top);

      if (hasPhoto) {
        const capInput = document.createElement("input");
        capInput.type = "text";
        capInput.value = slot.caption || "";
        capInput.placeholder = "Photo caption";
        capInput.addEventListener("input", () => {
          slot.caption = capInput.value;
          persistState();
          renderPage5Photos();
        });
        item.appendChild(capInput);
      }

      studioPage5PhotoList.appendChild(item);
    });
  }

  function renderStudioPage6VideoList() {
    if (!studioPage6VideoList) return;
    studioPage6VideoList.innerHTML = "";

    (state.page6Videos || []).forEach((slot, idx) => {
      const hasVideo = Boolean(slot.id && objectUrls.has(slot.id));
      const item = document.createElement("div");
      item.className = "studio-media-item";

      const top = document.createElement("div");
      top.className = "studio-media-top";

      const capInput = document.createElement("input");
      capInput.type = "text";
      capInput.value = slot.caption || "";
      capInput.placeholder = `Reel #${idx + 1} title`;
      capInput.addEventListener("input", () => {
        slot.caption = capInput.value;
        persistState();
        renderPage6Videos();
      });
      top.appendChild(capInput);

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = hasVideo ? "studio-btn studio-btn--danger" : "studio-btn studio-btn--secondary";
      actionBtn.textContent = hasVideo ? "Remove" : `Pick #${idx + 1}`;
      actionBtn.addEventListener("click", () => {
        if (hasVideo) clearPage6Slot(idx);
        else pickSingleFile("video/*", (file) => assignPage6SlotFile(idx, file));
      });
      top.appendChild(actionBtn);

      item.appendChild(top);

      if (hasVideo) {
        const descInput = document.createElement("input");
        descInput.type = "text";
        descInput.value = slot.description || "";
        descInput.placeholder = "Video description";
        descInput.addEventListener("input", () => {
          slot.description = descInput.value;
          persistState();
          renderPage6Videos();
        });
        item.appendChild(descInput);
      }

      studioPage6VideoList.appendChild(item);
    });
  }

  /* ========================================================================
     Event Listeners
     ======================================================================== */
  function attachEventListeners() {
    openDiaryBtn.addEventListener("click", openDiary);
    closeBookBtn.addEventListener("click", closeDiaryToCover);

    prevPageBtn.addEventListener("click", () => goToPage(currentPage - 1));
    nextPageBtn.addEventListener("click", () => goToPage(currentPage + 1));

    ribbonTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        goToPage(Number(tab.getAttribute("data-goto-page")));
      });
    });

    musicToggleBtn.addEventListener("click", () => {
      const playing = audio.toggle();
      updateMusicUI(playing);
    });

    editModeBtn.addEventListener("click", toggleEditMode);
    personalizeBtn.addEventListener("click", openPersonalizeDrawer);
    closeDrawerBtn.addEventListener("click", closePersonalizeDrawer);
    drawerBackdrop.addEventListener("click", closePersonalizeDrawer);

    // Vintage envelope interaction on Page 3
    const toggleEnvelope = () => {
      if (isEditMode) return;
      const open = vintageEnvelope.classList.toggle("is-open");
      vintageEnvelope.setAttribute("aria-expanded", String(open));
    };
    vintageEnvelope.addEventListener("click", toggleEnvelope);
    vintageEnvelope.addEventListener("keydown", (e) => {
      if (!isEditMode && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        toggleEnvelope();
      }
    });

    // Inline editing sync for main bound text fields
    document.querySelectorAll("[data-editable][data-bind]").forEach((el) => {
      el.addEventListener("input", () => {
        const key = el.getAttribute("data-bind");
        if (key === "page3Note1") {
          if (state.page3Notes[0]) {
            state.page3Notes[0].text = el.textContent;
          }
        } else {
          state[key] = el.textContent;
        }
        persistState();
        // Sync duplicate bindings (e.g., recipientName / senderName across pages)
        document.querySelectorAll(`[data-bind="${key}"]`).forEach((peer) => {
          if (peer !== el) peer.textContent = el.textContent;
        });
        populateStudioInputs();
      });
    });

    // Studio input listeners
    Object.entries(TEXT_FIELD_MAP).forEach(([key, inputId]) => {
      const input = document.getElementById(inputId);
      if (!input) return;
      input.addEventListener("input", () => {
        state[key] = input.value;
        persistState();
        bindAllText();
      });
    });

    // File uploads
    photoUploadInput.addEventListener("change", (e) => {
      handlePhotoUpload(e.target.files);
      e.target.value = "";
    });
    studioPhotoInput.addEventListener("change", (e) => {
      handlePhotoUpload(e.target.files);
      e.target.value = "";
    });

    videoUploadInput.addEventListener("change", (e) => {
      handleVideoUpload(e.target.files);
      e.target.value = "";
    });
    studioVideoInput.addEventListener("change", (e) => {
      handleVideoUpload(e.target.files);
      e.target.value = "";
    });

    page5BatchUploadInput.addEventListener("change", (e) => {
      handlePage5BatchUpload(e.target.files);
      e.target.value = "";
    });
    studioPage5PhotoInput.addEventListener("change", (e) => {
      handlePage5BatchUpload(e.target.files);
      e.target.value = "";
    });

    page6BatchUploadInput.addEventListener("change", (e) => {
      handlePage6BatchUpload(e.target.files);
      e.target.value = "";
    });
    studioPage6VideoInput.addEventListener("change", (e) => {
      handlePage6BatchUpload(e.target.files);
      e.target.value = "";
    });

    addSweetNoteBtn.addEventListener("click", () => {
      state.page3Notes.push({
        id: `note-${Date.now()}`,
        tag: "One more thing",
        text: "You make the world softer just by being in it."
      });
      persistState();
      renderSweetNotes();
      showToast("Added a new keepsake note");
    });

    async function handleOfflineAudioFile(file) {
      if (!file) return;
      const id = "custom-audio-track";
      await storage.saveBlob(id, file);
      if (objectUrls.has(id)) URL.revokeObjectURL(objectUrls.get(id));
      const url = URL.createObjectURL(file);
      objectUrls.set(id, url);

      const cleanTitle = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      state.customAudioMeta = { id, name: file.name };
      state.musicTitle = cleanTitle || file.name;
      persistState();

      audio.setCustomAudio(url);
      if (!audio.isPlaying) {
        audio.start();
      }
      updateMusicUI(audio.isPlaying);
      populateStudioInputs();
      showToast(`Playing offline song: ${state.musicTitle}`);
    }

    if (quickAudioInput) {
      quickAudioInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        handleOfflineAudioFile(file);
        e.target.value = "";
      });
    }

    studioAudioInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      handleOfflineAudioFile(file);
      e.target.value = "";
    });

    if (studioMusicPlayBtn) {
      studioMusicPlayBtn.addEventListener("click", () => {
        const playing = audio.toggle();
        updateMusicUI(playing);
      });
    }

    if (inputMusicTitle) {
      inputMusicTitle.addEventListener("input", () => {
        state.musicTitle = inputMusicTitle.value || "Music";
        persistState();
        updateMusicUI(audio.isPlaying);
      });
    }

    if (inputOfflineMusicPath) {
      inputOfflineMusicPath.addEventListener("input", () => {
        state.offlineMusicPath = inputOfflineMusicPath.value.trim();
        if (state.offlineMusicPath && !state.customAudioMeta) {
          state.musicTitle = state.offlineMusicPath.split("/").pop().replace(/\.[^.]+$/, "") || "Offline Song";
          if (inputMusicTitle) inputMusicTitle.value = state.musicTitle;
        }
        persistState();
        audio.setOfflineTrackPath(state.offlineMusicPath);
        updateMusicUI(audio.isPlaying);
      });
    }

    if (inputMusicVolume) {
      inputMusicVolume.addEventListener("input", () => {
        const pct = Number(inputMusicVolume.value);
        state.musicVolume = pct / 100;
        if (musicVolumeValue) musicVolumeValue.textContent = `${pct}%`;
        audio.setVolume(state.musicVolume);
        persistState();
      });
    }

    if (inputMusicLoop) {
      inputMusicLoop.addEventListener("change", () => {
        state.musicLoop = inputMusicLoop.checked;
        audio.setLoop(state.musicLoop);
        persistState();
      });
    }

    async function blobToDataUrl(id, fallbackSrc) {
      if (fallbackSrc) return fallbackSrc;
      const blob = await storage.getBlob(id);
      if (!blob) return "";
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => resolve("");
        reader.readAsDataURL(blob);
      });
    }

    async function buildPermanentPayload(includePhotoData) {
      const exportedPhotos = [];
      for (const p of state.photos) {
        const src = includePhotoData ? await blobToDataUrl(p.id, p.src) : (p.isSample ? p.src : "");
        exportedPhotos.push({
          id: p.id,
          isSample: Boolean(p.isSample),
          src,
          date: p.date,
          caption: p.caption,
          note: p.note,
          angle: p.angle
        });
      }

      const exportedPage5Photos = [];
      for (const s of state.page5Photos || []) {
        const src = includePhotoData && (s.id || s.src) ? await blobToDataUrl(s.id, s.src) : "";
        exportedPage5Photos.push({
          slot: s.slot,
          id: s.id || null,
          src,
          date: s.date,
          caption: s.caption,
          note: s.note,
          angle: s.angle
        });
      }

      return {
        recipientName: state.recipientName,
        senderName: state.senderName,
        specialDate: state.specialDate,
        coverTitle: state.coverTitle,
        coverSubtitle: state.coverSubtitle,
        page1Heading: state.page1Heading,
        page1Body: state.page1Body,
        page1SideNote: state.page1SideNote,
        page2Heading: state.page2Heading,
        page2Intro: state.page2Intro,
        page3Heading: state.page3Heading,
        page3Notes: state.page3Notes,
        page4Heading: state.page4Heading,
        page4Letter: state.page4Letter,
        page4Closing: state.page4Closing,
        page5Heading: state.page5Heading,
        page5Intro: state.page5Intro,
        page6Heading: state.page6Heading,
        page6Intro: state.page6Intro,
        musicTitle: state.musicTitle,
        offlineMusicPath: state.offlineMusicPath,
        musicVolume: state.musicVolume,
        musicLoop: state.musicLoop,
        photos: exportedPhotos,
        page5Photos: exportedPage5Photos
      };
    }

    if (exportSavedEditsBtn) {
      exportSavedEditsBtn.addEventListener("click", async () => {
        const payload = await buildPermanentPayload(true);
        const fileBody =
          "/**\n * Permanent diary edits — place inside js/saved-edits.js\n */\n" +
          `window.DIARY_SAVED_EDITS = ${JSON.stringify(payload, null, 2)};\n`;
        const blob = new Blob([fileBody], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "saved-edits.js";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("Downloaded saved-edits.js — replace js/saved-edits.js");
      });
    }

    if (copyEditsBtn) {
      copyEditsBtn.addEventListener("click", async () => {
        const payload = await buildPermanentPayload(false);
        const text = JSON.stringify(payload, null, 2);
        try {
          await navigator.clipboard.writeText(text);
          showToast("Copied text edits to clipboard!");
        } catch {
          window.prompt("Copy your edits below:", text);
        }
      });
    }

    clearCustomAudioBtn.addEventListener("click", async () => {
      await storage.deleteBlob("custom-audio-track");
      state.customAudioMeta = null;
      state.offlineMusicPath = "";
      state.musicTitle = "Built-in Music Box Waltz";
      persistState();
      audio.setOfflineTrackPath("");
      audio.setCustomAudio(null);
      updateMusicUI(audio.isPlaying);
      populateStudioInputs();
      showToast("Switched back to built-in melody");
    });

    resetDiaryBtn.addEventListener("click", async () => {
      await storage.clearAllBlobs();
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
      objectUrls.clear();
      state = storage.getDefaultState();
      persistState();
      audio.setOfflineTrackPath("");
      audio.setCustomAudio(null);
      audio.setVolume(state.musicVolume);
      audio.setLoop(state.musicLoop);
      updateMusicUI(audio.isPlaying);
      bindAllText();
      renderPhotos();
      renderSweetNotes();
      renderVideos();
      renderPage5Photos();
      renderPage6Videos();
      populateStudioInputs();
      showToast("Diary restored to original keepsake");
    });

    // Lightbox controls
    lightboxCloseBtn.addEventListener("click", closeLightbox);
    lightboxBackdrop.addEventListener("click", closeLightbox);
    lightboxPrevBtn.addEventListener("click", () => openLightbox(lightboxIndex - 1));
    lightboxNextBtn.addEventListener("click", () => openLightbox(lightboxIndex + 1));

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : "";
      const isTyping =
        activeTag === "INPUT" ||
        activeTag === "TEXTAREA" ||
        (document.activeElement && document.activeElement.isContentEditable);

      if (e.key === "Escape") {
        if (!photoLightbox.hidden) closeLightbox();
        else if (!personalizeDrawer.hidden) closePersonalizeDrawer();
        return;
      }

      if (isTyping) return;

      if (!photoLightbox.hidden) {
        if (e.key === "ArrowLeft") openLightbox(lightboxIndex - 1);
        if (e.key === "ArrowRight") openLightbox(lightboxIndex + 1);
        return;
      }

      if (!openDiaryScene.classList.contains("is-hidden")) {
        if (e.key === "ArrowLeft") goToPage(currentPage - 1);
        if (e.key === "ArrowRight") goToPage(currentPage + 1);
      }
    });

    // Subtle touch swipe navigation on diary pages
    let touchStartX = 0;
    let touchStartY = 0;
    openDiaryScene.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );
    openDiaryScene.addEventListener(
      "touchend",
      (e) => {
        if (isEditMode || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) goToPage(currentPage + 1);
          else goToPage(currentPage - 1);
        }
      },
      { passive: true }
    );
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  init();
})();
