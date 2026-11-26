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
      recipientName: "my best friend MOMO",
      senderName: "With all my love",
      specialDate: "Birthday Edition",
      coverTitle: "A Little Book About You",
      coverSubtitle: "Written with love, just for you.",

      page1Heading: "Dear my best friend....",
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
          text: "Never forget how precious you are. my sweet ❤️"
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
      page5Intro: "yes only you.........",
      page5Photos: [
        {
          slot: 0,
          id: "p5-photo-0-1795702491608",
          src: "photos/p5-01.jpg",
          date: "Photo #01",
          caption: "😍",
          note: "",
          angle: -2.4
        },
        {
          slot: 1,
          id: "p5-photo-1-1795702491631",
          src: "photos/p5-02.jpg",
          date: "Photo #02",
          caption: "towords your 1st dream",
          note: "",
          angle: 2.1
        },
        {
          slot: 2,
          id: "p5-photo-2-1795702491661",
          src: "photos/p5-03.jpg",
          date: "Photo #03",
          caption: "speechless",
          note: "",
          angle: -1.7
        },
        {
          slot: 3,
          id: "p5-photo-3-1795702491679",
          src: "photos/p5-04.jpg",
          date: "Photo #04",
          caption: "love means only you",
          note: "",
          angle: 2.5
        },
        {
          slot: 4,
          id: "p5-photo-4-1795702491689",
          src: "photos/p5-05.jpg",
          date: "Photo #05",
          caption: "caring",
          note: "",
          angle: -2
        },
        {
          slot: 5,
          id: "p5-photo-5-1795702491698",
          src: "photos/p5-06.jpg",
          date: "Photo #06",
          caption: "happy happpyyy",
          note: "",
          angle: 1.9
        },
        {
          slot: 6,
          id: "p5-photo-6-1795702491707",
          src: "photos/p5-07.jpg",
          date: "Photo #07",
          caption: "😘",
          note: "",
          angle: -2.6
        },
        {
          slot: 7,
          id: "p5-photo-7-1795702491717",
          src: "photos/p5-08.jpg",
          date: "Photo #08",
          caption: "feeling close to closer",
          note: "",
          angle: 1.6
        },
        {
          slot: 8,
          id: "p5-photo-8-1795702491735",
          src: "photos/p5-09.jpg",
          date: "Photo #09",
          caption: "cutest one",
          note: "",
          angle: -1.5
        },
        {
          slot: 9,
          id: "p5-photo-9-1795702491756",
          src: "photos/p5-10.jpg",
          date: "Photo #10",
          caption: "falling in love",
          note: "",
          angle: 2.3
        }
      ],

      page6Heading: "Five Moments Worth Replaying",
      page6Intro:
        "Five little cinema reels for the videos that make me smile every time—upload up to 5 clips or tap any reel below.",
      page6Videos: createEmptyVideoSlots(5),

      photos: [
        {
          id: "photo-1795701968479-eshzz",
          isSample: false,
          src: "photos/p2-1.jpg",
          date: "Memory 16th JUNE 2026",
          caption: "1st day we meet.....jokhon amader journey suru hoy.....mone pore sedin er kotha ?? hihihi",
          note: "Click to view full memory",
          angle: -3.6
        },
        {
          id: "photo-1795702079893-z99ln",
          isSample: false,
          src: "photos/p2-2.jpg",
          date: "Memory",
          caption: "evabei theke jeo priyo.....don't overtink okay my girl...😘😘",
          note: "Click to view full memory",
          angle: 2.4
        }
      ],

      videos: [],
      customAudioMeta: null,
      musicTitle: "Chaar Kadam Full Video Song PK Sushant Singh Rajput Anushka Sharma Shaan, Shreya Ghoshal",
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

  function keepStaticSrc(src, isSample) {
    if (!src) return "";
    if (isSample || src.startsWith("data:") || src.startsWith("photos/")) {
      return src;
    }
    return "";
  }

  function normalizeSlots(saved, fallback) {
    if (!Array.isArray(saved) || saved.length !== fallback.length) {
      return fallback;
    }
    return fallback.map((def, idx) => {
      const item = saved[idx] || {};
      const merged = {
        ...def,
        ...item,
        slot: idx
      };
      if (!merged.src && merged.id && merged.id === def.id && def.src) {
        merged.src = def.src;
      }
      return merged;
    });
  }

  function loadState() {
    const defaults = getDefaultState();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const parsedPhotos = Array.isArray(parsed.photos)
        ? parsed.photos.map((p) => {
            if (!p.src && p.id) {
              const match = defaults.photos.find((d) => d.id === p.id);
              if (match && match.src) return { ...p, src: match.src };
            }
            return p;
          })
        : defaults.photos;
      return {
        ...defaults,
        ...parsed,
        page3Notes: Array.isArray(parsed.page3Notes) && parsed.page3Notes.length
          ? parsed.page3Notes
          : defaults.page3Notes,
        photos: parsedPhotos,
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
          src: keepStaticSrc(p.src, p.isSample),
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
          src: keepStaticSrc(p.src, false),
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
