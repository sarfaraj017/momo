/**
 * DiaryStorage — Persists diary text in localStorage and binary media (photos,
 * videos, custom audio) in IndexedDB so local browser uploads stay intact.
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "little_book_about_you_v1";
  const DB_NAME = "littleBookDiaryMediaDB";
  const DB_VERSION = 1;
  const MEDIA_STORE = "mediaBlobs";

  function makeSampleSvg(bgTop, bgBottom, accent, label) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 380">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bgTop}" />
            <stop offset="100%" stop-color="${bgBottom}" />
          </linearGradient>
        </defs>
        <rect width="400" height="380" fill="url(#g)" />
        <circle cx="310" cy="86" r="38" fill="#fff7e2" opacity="0.55" />
        <path d="M0 290 Q120 240 230 285 T400 265 L400 380 L0 380 Z" fill="${accent}" opacity="0.45" />
        <path d="M200 155 C200 155 152 122 152 92 C152 74 166 62 182 62 C192 62 197 68 200 75 C203 68 208 62 218 62 C234 62 248 74 248 92 C248 122 200 155 200 155 Z" fill="#fff9ef" opacity="0.86" />
        <text x="200" y="232" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="22" fill="#4b332e">${label}</text>
        <text x="200" y="264" text-anchor="middle" font-family="Georgia, serif" font-size="14" fill="#6d5048">Replace with your photo</text>
      </svg>
    `.trim();
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function getBaseDefaultState() {
    return {
      recipientName: "You",
      senderName: "With all my love",
      specialDate: "Birthday Edition",
      coverTitle: "A Little Book About You",
      coverSubtitle: "Written with love, just for you.",

      page1Heading: "Dear You...",
      page1Body:
        "Some people come into our lives unexpectedly, and somehow they make everything a little more beautiful. This little diary is my way of celebrating someone who deserves all the happiness in the world. Today, every page belongs to you.",
      page1SideNote:
        "Every page inside was written slowly, thinking of your smile & all the warmth you bring.",

      page2Heading: "Moments I Wish to Keep Forever",
      page2Intro:
        "Little snapshots tucked between these pages—click any Polaroid to see it up close, or add your own favorite photographs below.",

      page3Heading: "Things I Never Want You to Forget",
      page3Notes: [
        {
          id: "note-1",
          tag: "For quiet mornings",
          text: "Your smile makes ordinary days feel special."
        },
        {
          id: "note-2",
          tag: "A gentle reminder",
          text: "Never forget how precious you are."
        },
        {
          id: "note-3",
          tag: "Always true",
          text: "You deserve every beautiful thing this world has to offer."
        },
        {
          id: "note-4",
          tag: "Keep close",
          text: "Keep smiling, keep dreaming, and never stop being yourself."
        }
      ],

      page4Heading: "Some Moments Are Better Moving",
      page4Letter:
        "Happy Birthday, beautiful soul. May your life always be filled with laughter, endless happiness, and countless reasons to smile. This little diary is just a small reminder of how special you are.",
      page4Closing: "With all the love, always. ♡",

      page5Heading: "Ten Frames of My Favorite Person",
      page5Intro:
        "Ten Polaroid spots made just for your favorite pictures—upload up to 10 at once or tap any empty frame to fill it.",
      page5Photos: createEmptyPhotoSlots(10),

      page6Heading: "Five Moments Worth Replaying",
      page6Intro:
        "Five little cinema reels for the videos that make me smile every time—upload up to 5 clips or tap any reel below.",
      page6Videos: createEmptyVideoSlots(5),

      photos: [
        {
          id: "sample-photo-1",
          isSample: true,
          src: makeSampleSvg("#f3d7b9", "#d2958b", "#a95f5b", "Golden Hour Walks"),
          date: "Favorite Day",
          caption: "The kind of laugh I never want to forget",
          note: "Click 'Add Polaroid Photos' to place your real snapshots here.",
          angle: -3.2
        },
        {
          id: "sample-photo-2",
          isSample: true,
          src: makeSampleSvg("#e8d4c3", "#b87b75", "#7f4c49", "Coffee & Little Talks"),
          date: "Autumn Afternoon",
          caption: "Warm cups & endless stories",
          note: "Every caption & date below a photo is editable.",
          angle: 2.6
        },
        {
          id: "sample-photo-3",
          isSample: true,
          src: makeSampleSvg("#f1dfc4", "#c98f84", "#8e5955", "Just Being Us"),
          date: "Always Remember",
          caption: "Ordinary minutes turned into magic",
          note: "Click any photo to view it large.",
          angle: -1.8
        }
      ],

      videos: [],
      customAudioMeta: null,
      musicTitle: "Built-in Music Box Waltz",
      offlineMusicPath: "",
      musicVolume: 0.55,
      musicLoop: true
    };
  }

  function getDefaultState() {
    const base = getBaseDefaultState();
    const baked = global.DIARY_SAVED_EDITS;
    if (!baked || typeof baked !== "object") {
      return base;
    }
    return {
      ...base,
      ...baked,
      page3Notes: Array.isArray(baked.page3Notes) && baked.page3Notes.length
        ? baked.page3Notes
        : base.page3Notes,
      photos: Array.isArray(baked.photos) ? baked.photos : base.photos,
      page5Photos: normalizeSlots(baked.page5Photos, base.page5Photos),
      page6Videos: normalizeSlots(baked.page6Videos, base.page6Videos)
    };
  }

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE)) {
          db.createObjectStore(MEDIA_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveBlob(id, blob) {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, "readwrite");
        tx.objectStore(MEDIA_STORE).put({ id, blob });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      return false;
    }
  }

  async function getBlob(id) {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, "readonly");
        const req = tx.objectStore(MEDIA_STORE).get(id);
        req.onsuccess = () => resolve(req.result ? req.result.blob : null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  async function deleteBlob(id) {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, "readwrite");
        tx.objectStore(MEDIA_STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      return false;
    }
  }

  async function clearAllBlobs() {
    try {
      const db = await openMediaDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE, "readwrite");
        tx.objectStore(MEDIA_STORE).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      return false;
    }
  }

  function createEmptyPhotoSlots(count) {
    const angles = [-2.4, 2.1, -1.7, 2.5, -2.0, 1.9, -2.6, 1.6, -1.5, 2.3];
    return Array.from({ length: count }, (_, idx) => ({
      slot: idx,
      id: null,
      date: `Photo #${String(idx + 1).padStart(2, "0")}`,
      caption: "A favorite moment",
      note: "",
      angle: angles[idx % angles.length]
    }));
  }

  function createEmptyVideoSlots(count) {
    return Array.from({ length: count }, (_, idx) => ({
      slot: idx,
      id: null,
      caption: `Reel #${String(idx + 1).padStart(2, "0")}`,
      description: "Tap play to relive this moment"
    }));
  }

  function normalizeSlots(saved, fallback) {
    if (!Array.isArray(saved) || saved.length !== fallback.length) {
      return fallback;
    }
    return fallback.map((def, idx) => ({
      ...def,
      ...(saved[idx] || {}),
      slot: idx
    }));
  }

  function loadState() {
    const defaults = getDefaultState();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        page3Notes: Array.isArray(parsed.page3Notes) && parsed.page3Notes.length
          ? parsed.page3Notes
          : defaults.page3Notes,
        photos: Array.isArray(parsed.photos) ? parsed.photos : defaults.photos,
        videos: Array.isArray(parsed.videos) ? parsed.videos : defaults.videos,
        page5Photos: normalizeSlots(parsed.page5Photos, defaults.page5Photos),
        page6Videos: normalizeSlots(parsed.page6Videos, defaults.page6Videos)
      };
    } catch {
      return defaults;
    }
  }

  function saveState(state) {
    try {
      const serializable = {
        ...state,
        photos: state.photos.map((p) => ({
          id: p.id,
          isSample: Boolean(p.isSample),
          src: p.isSample || (p.src && p.src.startsWith("data:")) ? p.src : "",
          date: p.date,
          caption: p.caption,
          note: p.note,
          angle: p.angle
        })),
        videos: state.videos.map((v) => ({
          id: v.id,
          caption: v.caption,
          description: v.description
        })),
        page5Photos: (state.page5Photos || []).map((p) => ({
          slot: p.slot,
          id: p.id || null,
          src: p.src && p.src.startsWith("data:") ? p.src : "",
          date: p.date,
          caption: p.caption,
          note: p.note,
          angle: p.angle
        })),
        page6Videos: (state.page6Videos || []).map((v) => ({
          slot: v.slot,
          id: v.id || null,
          caption: v.caption,
          description: v.description
        }))
      };
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore quota errors gracefully
    }
  }

  global.DiaryStorage = {
    getDefaultState,
    loadState,
    saveState,
    saveBlob,
    getBlob,
    deleteBlob,
    clearAllBlobs
  };
})(window);
