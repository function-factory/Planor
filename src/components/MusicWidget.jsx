import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Gauge,
  X,
  Volume2,
  VolumeX,
  Link2,
  Music2,
  Radio,
  ListMusic,
  Check,
  Disc3,
  Moon,
  Clock,
  RotateCcw,
  Search,
  Loader2,
  Shuffle,
  Repeat,
  Headphones,
} from "lucide-react";
import {
  getSpotifyClientId,
  setSpotifyClientId,
  getSpotifyToken,
  logoutSpotify,
  startSpotifyLogin,
  handleSpotifyCallback,
  fetchSpotifyCurrentlyPlaying,
} from "../utils/spotifyAuth";

// Platform meta definitions
const PLATFORMS = {
  youtube: {
    name: "YouTube",
    badgeBg: "rgba(239, 68, 68, 0.2)",
    badgeColor: "#ef4444",
    blobs: ["#ef4444", "#dc2626", "#b91c1c", "#991b1b"],
  },
  spotify: {
    name: "Spotify",
    badgeBg: "rgba(29, 185, 84, 0.2)",
    badgeColor: "#1db954",
    blobs: ["#1db954", "#10b981", "#059669", "#047857"],
  },
  soundcloud: {
    name: "SoundCloud",
    badgeBg: "rgba(255, 85, 0, 0.2)",
    badgeColor: "#ff5500",
    blobs: ["#ff5500", "#f97316", "#ea580c", "#c2410c"],
  },
  default: {
    name: "Music",
    badgeBg: "rgba(255, 255, 255, 0.15)",
    badgeColor: "#ffffff",
    blobs: ["#e11d48", "#7c3aed", "#2563eb", "#06b6d4"],
  },
};

// Daily Mood & Genre Recommendations
const GENRE_RECOMMENDATIONS = [
  {
    id: "ballad",
    genre: "감성 발라드",
    question: "차분하고 깊은 감성의 발라드 음악은 어떨까요?",
    desc: "마음이 차분해지는 서정적인 선율과 애절한 가사",
    songs: [
      {
        title: "너를 만나",
        artist: "폴킴",
        platform: "youtube",
        videoId: "YBzJ0jmHv-4",
        duration: 254,
        lyrics: [
          "너를 만난 그 이후로",
          "사소한 변화들에 행복해져",
          "눈이 부시게 빛나는 아침",
          "너를 떠올리며 눈을 뜨고",
          "빛나는 하루의 시작 속에",
          "네가 있어 참 다행이야",
          "어두웠던 지난 시간들",
          "이제는 모두 잊혀져 가",
          "우리 함께 걷는 이 길 끝까지",
          "언제나 곁에 있어줄게",
        ],
      },
      {
        title: "모든 날, 모든 순간",
        artist: "폴킴",
        platform: "youtube",
        videoId: "64uidOIH2vY",
        duration: 211,
        lyrics: [
          "네가 없이 웃을 수 있을까",
          "생각만 해도 눈물이나",
          "힘겨운 날에도 너만 있으면",
          "모든 순간이 찬란해져",
          "바람이 불어오는 곳으로",
          "너의 손을 잡고 걸어가",
          "불안했던 내 하루의 끝에",
          "가장 따뜻한 위로가 되어줘",
        ],
      },
      {
        title: "오래된 노래",
        artist: "스탠딩 에그",
        platform: "youtube",
        videoId: "LLnPH_mnwks",
        duration: 236,
        lyrics: [
          "오래전에 함께 듣던 노래가",
          "발걸음을 멈춰 서게 해",
          "지나간 시간들이 그리워질 때",
          "조용히 귓가에 맴도는 멜로디",
          "넌 지금 어디서 무엇을 할까",
          "아직도 이 노랠 기억할까",
        ],
      },
    ],
  },
  {
    id: "lofi",
    genre: "로파이 & 칠합",
    question: "집중력을 극대화해주는 편안한 로파이 음악은 어떨까요?",
    desc: "방해 없는 잔잔한 비트와 따뜻한 아날로그 질감",
    songs: [
      {
        title: "Lofi Hip Hop Radio",
        artist: "Lofi Girl",
        platform: "youtube",
        videoId: "jfKfPfyJRdk",
        duration: 3600,
        lyrics: [
          "♪ 잔잔한 피아노와 로파이 비트가 흐릅니다",
          "집중에 최적화된 편안한 인스트루멘털 음악",
          "학습과 깊은 사고를 위한 앰비언트 사운드스케이프",
          "잡념을 비우고 오롯이 지금 이 순간에 몰입해보세요",
          "♪ 부드러운 드럼 앤 베이스 선율...",
        ],
      },
      {
        title: "Coffee Shop Cozy Beats",
        artist: "Warm Cafe Lounge",
        platform: "youtube",
        videoId: "WPni755-Krg",
        duration: 1800,
        lyrics: [
          "따스한 햇살이 드는 카페의 은은한 소음",
          "잔잔한 어쿠스틱 기타와 부드러운 일렉트릭 피아노",
          "한 잔의 커피와 함께하는 깊은 몰입의 시간",
          "천천히 흐르는 시간 속에 생각의 정리를 시작해보세요",
        ],
      },
    ],
  },
  {
    id: "acoustic",
    genre: "어쿠스틱 & 인디",
    question: "따스한 햇살 같은 통기타 어쿠스틱 선율은 어떨까요?",
    desc: "포근한 기타 스트로크와 편안하고 정겨운 보컬",
    songs: [
      {
        title: "스물다섯, 스물하나",
        artist: "자우림",
        platform: "youtube",
        videoId: "LrB-fJn-3w4",
        duration: 282,
        lyrics: [
          "바람에 날려 꽃이 지는 계절엔",
          "아직도 너의 손을 잡은 듯 그렇게 아련한데",
          "그날의 붉은 노을처럼 뜨거웠던",
          "영원할 줄 알았던 지난날의 너와 나",
          "너의 목소리도 너의 눈동자도",
          "애틋하던 너의 체온마저도",
          "기억하려 애를 써봐도 흩어져가네",
        ],
      },
      {
        title: "주저하는 연인들을 위해",
        artist: "잔나비",
        platform: "youtube",
        videoId: "o9g5qhyqfa8",
        duration: 265,
        lyrics: [
          "나는 읽기 쉬운 마음이야",
          "당신도 스윽 훑고 가셔요",
          "달랠 길 없는 외로운 마음 있지",
          "머물다 가셔요 음",
          "내게 긴 밤을 건네주었던",
          "그대와 나눈 숱한 밤들을",
          "이젠 모두 사랑이라 부를래요",
        ],
      },
    ],
  },
  {
    id: "jazz",
    genre: "클래식 재즈 & 피아노",
    question: "고급스러운 카페 분위기의 클래식 재즈는 어떨까요?",
    desc: "콘트라베이스와 맑은 건반 소리가 만드는 우아한 무드",
    songs: [
      {
        title: "Autumn Leaves",
        artist: "Bill Evans",
        platform: "youtube",
        videoId: "r-Z8KuwI7Gc",
        duration: 320,
        lyrics: [
          "낙엽이 흩날리는 늦가을의 정취",
          "빌 에반스의 서정적이고 절제된 피아노 터치",
          "베이시스트와의 완벽한 화음 인터플레이",
          "공간을 가득 채우는 부드럽고 품격 있는 스윙",
          "깊은 사색과 여유를 즐겨보세요",
        ],
      },
      {
        title: "Take Five",
        artist: "Dave Brubeck",
        platform: "youtube",
        videoId: "vmDDOFXSgAs",
        duration: 324,
        lyrics: [
          "경쾌한 5/4 박자의 독창적인 리듬감",
          "폴 데스몬드의 매력적인 알토 색소폰 멜로디",
          "도시적인 세련미와 자유로운 즉흥 연주",
          "지루할 틈 없이 귀를 사로잡는 재즈 명작",
        ],
      },
    ],
  },
  {
    id: "pop",
    genre: "트렌디 팝 & R&B",
    question: "기분 전환을 돕는 세련되고 감각적인 팝 음악은 어떨까요?",
    desc: "세련된 그루브와 맑고 청량한 팝 멜로디",
    songs: [
      {
        title: "Golden Hour",
        artist: "JVKE",
        platform: "youtube",
        videoId: "PEM0Vs8jf1w",
        duration: 209,
        lyrics: [
          "It was just two lovers",
          "Sittin' in the car, listening to Blonde",
          "Fallin' for each other",
          "Pink and orange skies, feelin' super childish",
          "No Donald Glover",
          "Missed call from my mother",
          "Like, 'Where you at tonight?'",
          "Got no alibi",
          "I was all alone with the love of my life",
          "She's got glitter for skin, my radiant beam in the night",
        ],
      },
      {
        title: "Ditto",
        artist: "NewJeans",
        platform: "youtube",
        videoId: "pSUydWEqKwE",
        duration: 186,
        lyrics: [
          "Stay in the middle",
          "Like you a little",
          "Don't want no riddle",
          "말해줘 say it back, oh, say it ditto",
          "아침은 너무 멀어 so say it ditto",
          "훌쩍 커버렸어 함께한 기억처럼",
          "널 보는 내 마음은 어느새 여름 지나 가을",
          "기다렸지 all this time",
        ],
      },
      {
        title: "Hype Boy",
        artist: "NewJeans",
        platform: "youtube",
        videoId: "9wUKhEgnllc",
        duration: 179,
        lyrics: [
          "(Baby, got me looking so crazy)",
          "빠져버리는 daydream",
          "마음은 넘쳐흘러",
          "눈 깜짝할 새",
          "Cause I know what you like boy",
          "You're my chemical hype boy",
          "내 지난날들은 눈 뜨면 잊는 꿈",
          "Hype boy 너만 원해",
        ],
      },
    ],
  },
  {
    id: "karaoke",
    genre: "노래방 애창곡 TOP",
    question: "노래방 인기 애창곡 & 명곡 컬렉션",
    desc: "노래방 차트 최상위권의 불멸의 명곡 모음",
    songs: [
      {
        title: "응급실",
        artist: "izi",
        platform: "youtube",
        videoId: "k-Zq8tq8tq8",
        duration: 285,
        lyrics: [
          "후회하고 있어요",
          "우리 어떻게 여기까지 온 걸까",
          "이 바보야 진짜 아니야",
          "아직도 나를 그렇게 몰라",
          "너를 가진 사람 나 하나뿐이야",
          "어딜 가도 내가 있어",
          "널 사랑해",
          "이렇게 눈물 흘리며 애원하잖아",
          "다시 내게로 돌아와 줘",
        ],
      },
      {
        title: "가시",
        artist: "버즈",
        platform: "youtube",
        videoId: "rfUEh2WMEDw",
        duration: 241,
        lyrics: [
          "가시처럼 깊게 박힌 기억이",
          "아물지 않고 자꾸 날 괴롭혀",
          "제발 가라고 아주 가라고",
          "애써도 나를 짓누르는 슬픔",
          "널 사랑했잖아 정말 사랑했잖아",
          "잊으려 애를 써도 잊혀지지 않아",
          "내 맘에 깊은 상처로 남아도",
          "너를 지울 순 없어",
        ],
      },
      {
        title: "소주 한 잔",
        artist: "임창정",
        platform: "youtube",
        videoId: "57RdgpX8LD8",
        duration: 295,
        lyrics: [
          "술이 한잔 생각나는 밤",
          "같이 있는 것 같아요",
          "그 시절의 우리 둘 모습이",
          "여전히 눈앞에 선해",
          "여보세요 나야 거기 잘 지내니",
          "여보세요 왜 말 안 하니",
          "울고 있니 혹시 나처럼",
          "미안해 내가 너무 부족해서",
        ],
      },
      {
        title: "보고 싶다",
        artist: "김범수",
        platform: "youtube",
        videoId: "PUCQ70YpoXA",
        duration: 245,
        lyrics: [
          "아무리 기다려도 난 못 가",
          "바보처럼 울고 있는 너의 곁에",
          "상처만 주는 나를 왜 못 잊니",
          "떠나가란 말야",
          "보고 싶다 보고 싶다",
          "이런 내가 미워질 만큼",
          "울고 싶다 네게 무릎 꿇고",
          "모두 없던 일이 될 수 있다면",
        ],
      },
      {
        title: "Marry Me",
        artist: "마크툽, 구윤회",
        platform: "youtube",
        videoId: "o2WyRzmZoA4",
        duration: 236,
        lyrics: [
          "비 내리는 날 우산이 돼주고",
          "어둠이 오면 등불이 돼줄게",
          "추운 겨울엔 따스한 온기가 돼",
          "너의 곁을 항상 지킬게",
          "Marry me 내 손을 잡아줄래",
          "Marry me 나와 평생을 함께해 줘",
          "남은 생을 다 바쳐서",
          "오직 너만을 사랑할게",
        ],
      },
      {
        title: "좋니",
        artist: "윤종신",
        platform: "youtube",
        videoId: "b1kQvZhQ6_M",
        duration: 330,
        lyrics: [
          "이제 괜찮니 너무 힘들었다며",
          "너의 그 마무리가 고작 이거였니",
          "좋으니 그 사람 솔직히 견디기 버거워",
          "네가 조금 더 힘들었으면 좋겠어",
          "진짜 조금만 더 아파하다가",
          "나를 아주 잊어버리면 안 될까",
          "행복해 보여서 참 다행인데",
          "내 맘은 왜 이렇게 무너질까",
        ],
      },
      {
        title: "너의 모든 순간",
        artist: "성시경",
        platform: "youtube",
        videoId: "IQEDU7SZI2Y",
        duration: 242,
        lyrics: [
          "이윽고 내가 한눈에 너를 알아봤을 때",
          "모든 건 분명해지고 있었어",
          "내 손에 닿은 너의 따스한 온기",
          "그것만으로 난 온 세상을 다 가졌어",
          "너의 모든 순간 그게 나였으면 좋겠다",
          "생각만 해도 가슴이 벅차올라",
          "이 사랑이 영원하길",
        ],
      },
      {
        title: "I AM",
        artist: "IVE",
        platform: "youtube",
        videoId: "6ZUIwj3FgUY",
        duration: 184,
        lyrics: [
          "다른 문을 열어 따라갈 필요는 없어",
          "넌 너의 길로 난 나의 길로 음",
          "하루하루마다 색이 달라진 느낌",
          "밝게 빛이 나는 길을 찾아",
          "That's my life is a beautiful galaxy",
          "Be a writer, the genre is all about you",
          "내일 내게 열리는 건 big, big stage",
          "So that is who I am",
        ],
      },
    ],
  },
  {
    id: "hiphop",
    genre: "힙합 / R&B",
    question: "리듬감 넘치는 힙합과 트렌디한 R&B는 어떨까요?",
    desc: "그루브한 비트와 감각적인 플로우",
    songs: [
      {
        title: "SPOT! (feat. JENNIE)",
        artist: "ZICO",
        platform: "youtube",
        videoId: "xfqBQ2XhBCg",
        duration: 167,
        lyrics: [
          "Up and down, round and round",
          "We are ready to hit the spot",
          "오늘 밤은 우리 둘만의 파티",
          "리듬에 몸을 맡겨봐 지금 이 순간",
        ],
      },
      {
        title: "양화대교",
        artist: "Zion.T",
        platform: "youtube",
        videoId: "uLUvHUzd4MA",
        duration: 224,
        lyrics: [
          "우리 집에는 매일 나 홀로 있었지",
          "아버지는 택시드라이버",
          "어디냐고 여쭤보면 항상 양화대교",
          "행복하자 우리 행복하자 아프지 말고",
        ],
      },
      {
        title: "비도 오고 그래서",
        artist: "헤이즈 (Heize)",
        platform: "youtube",
        videoId: "afxLaQiLu-o",
        duration: 207,
        lyrics: [
          "비도 오고 그래서 네 생각이 났어",
          "생각이 나서 그래서 그랬던거지",
          "별 의미 없었지",
        ],
      },
    ],
  },
  {
    id: "ost",
    genre: "드라마 OST",
    question: "명장면의 여운이 남는 감동적인 드라마 OST는 어떨까요?",
    desc: "가슴을 울리는 서정적인 OST 명곡",
    songs: [
      {
        title: "소나기",
        artist: "이클립스 (ECLIPSE)",
        platform: "youtube",
        videoId: "fBB4MaBybyg",
        duration: 233,
        lyrics: [
          "그치지 않기를 바랐죠",
          "처음 그대 내게로 오던 그날에",
          "잠시 동안 적시는 그런 비가 아니길",
          "간절히 난 바래왔었죠",
        ],
      },
      {
        title: "첫눈처럼 너에게 가겠다",
        artist: "에일리",
        platform: "youtube",
        videoId: "6rS7OUGXUik",
        duration: 230,
        lyrics: [
          "널 품기 전 알지 못했다",
          "내 머문 세상 이토록 찬란한 것을",
          "작은 숨결로 닿은 사람",
          "겁 없이 나를 불러준 사랑",
        ],
      },
      {
        title: "모든 날, 모든 순간",
        artist: "폴킴",
        platform: "youtube",
        videoId: "64uidOIH2vY",
        duration: 211,
        lyrics: [
          "네가 없이 웃을 수 있을까",
          "생각만 해도 눈물이나",
          "힘겨운 날에도 너만 있으면",
          "모든 순간이 찬란해져",
        ],
      },
    ],
  },
];

const SLEEP_TIMER_OPTIONS = [
  { label: "15분", minutes: 15 },
  { label: "30분", minutes: 30 },
  { label: "45분", minutes: 45 },
  { label: "1시간", minutes: 60 },
  { label: "곡 끝난 후", minutes: "end" },
];

function padZ(n) {
  return String(n).padStart(2, "0");
}

function fmtDuration(seconds) {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${padZ(s)}`;
}

// Helper: Parse LRC synced format lines: "[mm:ss.xx] lyric text"
function parseLrcLyrics(lrcString) {
  if (!lrcString) return null;
  const lines = lrcString.split("\n");
  const parsed = [];
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/\[(\d+):(\d+\.?\d*)\]\s*(.*)/);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseFloat(match[2]);
      const timeInSec = minutes * 60 + seconds;
      const text = match[3]?.trim();
      if (text) {
        parsed.push({ time: timeInSec, text });
      }
    }
  }
  return parsed.length > 0 ? parsed : null;
}

// Online Lyrics Search Engine (LRCLIB Open API - Keyless, CORS-enabled)
async function fetchOnlineLyrics(query, artistName = "") {
  if (!query) return null;
  const cleanQuery = query
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/official|music video|m\/v|mv|audio|live|lyrics|가사|영상/gi, "")
    .trim();

  try {
    let url = "";
    if (artistName) {
      url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(
        cleanQuery
      )}&artist_name=${encodeURIComponent(artistName)}`;
    } else {
      url = `https://lrclib.net/api/search?q=${encodeURIComponent(cleanQuery)}`;
    }

    const res = await fetch(url);
    if (!res.ok) return null;
    const list = await res.json();
    if (!Array.isArray(list) || list.length === 0) {
      // Fallback: try q search if track+artist returned empty
      if (artistName) {
        const fallbackRes = await fetch(
          `https://lrclib.net/api/search?q=${encodeURIComponent(cleanQuery)}`
        );
        if (fallbackRes.ok) {
          const fallbackList = await fallbackRes.json();
          if (Array.isArray(fallbackList) && fallbackList.length > 0) {
            return fallbackList.find((x) => x.syncedLyrics || x.plainLyrics) || fallbackList[0];
          }
        }
      }
      return null;
    }

    const bestMatch = list.find((x) => x.syncedLyrics || x.plainLyrics) || list[0];
    return bestMatch;
  } catch (err) {
    console.warn("LRCLIB 가사 검색 오류:", err);
  }

  // Fallback: Lyrics.ovh (Keyless, CORS-enabled)
  if (artistName) {
    try {
      const ovhRes = await fetch(
        `https://api.lyrics.ovh/v1/${encodeURIComponent(artistName)}/${encodeURIComponent(cleanQuery)}`
      );
      if (ovhRes.ok) {
        const ovhData = await ovhRes.json();
        if (ovhData.lyrics) {
          return { plainLyrics: ovhData.lyrics, syncedLyrics: null };
        }
      }
    } catch (err) {
      console.warn("Lyrics.ovh 가사 검색 오류:", err);
    }
  }
  return null;
}

// Fetch YouTube oEmbed metadata for accurate title and author
async function fetchYouTubeVideoInfo(videoId) {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const title =
      data.title ||
      (data.html && (data.html.match(/title="([^"]+)"/) || [])[1]) ||
      "";
    const author = data.author_name || "";
    return { title, author };
  } catch {
    return null;
  }
}

function parseMediaUrl(inputUrl) {
  if (!inputUrl) return null;
  const url = inputUrl.trim();

  // YouTube
  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|watch\?v=)([^#&?]*)/);
    const videoId = m ? m[1] : null;
    return {
      title: "YouTube 오디오 스트림",
      artist: "YouTube Stream",
      platform: "youtube",
      url,
      videoId,
      duration: 240,
      embedUrl: videoId
        ? `https://www.youtube.com/embed/${videoId}?autoplay=1&enablejsapi=1&origin=${encodeURIComponent(
            window.location.origin
          )}`
        : null,
      lyrics: [],
    };
  }

  // Spotify
  if (url.includes("spotify.com")) {
    let embedUrl = url;
    if (url.includes("/track/")) {
      embedUrl = url.replace("open.spotify.com/track/", "open.spotify.com/embed/track/");
    } else if (url.includes("/playlist/")) {
      embedUrl = url.replace("open.spotify.com/playlist/", "open.spotify.com/embed/playlist/");
    } else if (url.includes("/album/")) {
      embedUrl = url.replace("open.spotify.com/album/", "open.spotify.com/embed/album/");
    }
    return {
      title: "Spotify 뮤직 스트림",
      artist: "Spotify Player",
      platform: "spotify",
      url,
      duration: 210,
      embedUrl,
      lyrics: [
        "Spotify 스트리밍 연결됨",
        "곡 재생 및 플레이리스트 조작은 스포티파이 위젯과 연동됩니다",
      ],
    };
  }

  // SoundCloud
  if (url.includes("soundcloud.com")) {
    return {
      title: "SoundCloud 오디오",
      artist: "SoundCloud",
      platform: "soundcloud",
      url,
      duration: 200,
      embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=true`,
      lyrics: ["SoundCloud 스트림 재생 중입니다."],
    };
  }

  return {
    title: "외부 오디오 스트림",
    artist: "Web Audio",
    platform: "default",
    url,
    duration: 180,
    embedUrl: url,
    lyrics: ["외부 오디오 소스를 재생 중입니다."],
  };
}

export default function MusicWidget({
  open = false,
  onClose,
  musicActive,
  setMusicActive,
  musicPlaying,
  setMusicPlaying,
}) {
  const [now, setNow] = useState(new Date());
  // External Link Modal & Extension Sync Notice
  const [showInputModal, setShowInputModal] = useState(false);
  const [showExtAlert, setShowExtAlert] = useState(false);
  const [isExtSynced, setIsExtSynced] = useState(false);
  const [spotifyConnected, setSpotifyConnected] = useState(() => Boolean(getSpotifyToken()));
  const [spotifyClientIdInput, setSpotifyClientIdInput] = useState(() => getSpotifyClientId());
  const [inputUrl, setInputUrl] = useState("");
  // User genre preference stats (Algorithmic recommendation ordering)
  const [genreStats, setGenreStats] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("planor-music-genre-stats") || "{}");
    } catch {
      return {};
    }
  });

  const sortedGenres = [...GENRE_RECOMMENDATIONS].sort(
    (a, b) => (genreStats[b.id] || 0) - (genreStats[a.id] || 0)
  );

  const [activeGenreId, setActiveGenreId] = useState(() => {
    try {
      const stats = JSON.parse(localStorage.getItem("planor-music-genre-stats") || "{}");
      const top = Object.entries(stats).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (top && GENRE_RECOMMENDATIONS.some((g) => g.id === top)) return top;
    } catch {
      // ignore
    }
    return "ballad";
  });

  // Track playback position & seeking
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(musicActive?.duration || 240);

  useEffect(() => {
    setTotalDuration(musicActive?.duration || 240);
    setCurrentTime(0);
  }, [musicActive?.videoId, musicActive?.title, musicActive?.duration]);

  // Spotify OAuth callback & real-time polling (PC/Mobile app sync)
  useEffect(() => {
    handleSpotifyCallback().then((ok) => {
      if (ok) setSpotifyConnected(true);
    });
  }, []);

  useEffect(() => {
    if (!spotifyConnected) return;
    let active = true;
    const syncNow = async () => {
      const track = await fetchSpotifyCurrentlyPlaying();
      if (!active || !track) return;
      if (track.unauthorized) {
        setSpotifyConnected(false);
        return;
      }
      setIsExtSynced(true);
      setMusicActive((prev) => {
        if (prev?.title === track.title && prev?.artist === track.artist && prev?.platform === "spotify") {
          return prev;
        }
        return {
          title: track.title,
          artist: track.artist,
          platform: "spotify",
          duration: track.duration,
          url: track.url,
          videoId: null,
          embedUrl: null,
          lyrics: [],
        };
      });
      setTotalDuration(track.duration);
      setCurrentTime(track.progressSec);
      setMusicPlaying(track.isPlaying);
    };
    syncNow();
    const timer = setInterval(syncNow, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [spotifyConnected, setMusicActive, setMusicPlaying]);

  // Listen to YouTube IFrame API infoDelivery & external extension sync bridge
  useEffect(() => {
    const handleMessage = (event) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.type === "PLANOR_SYNC_TRACK" && data?.track?.title) {
          setIsExtSynced(true);
          setMusicActive({
            title: data.track.title,
            artist: data.track.artist || "Unknown Artist",
            platform: data.track.platform || "spotify",
            duration: data.track.duration || 240,
            url: data.track.url || "",
            videoId: data.track.videoId || null,
            embedUrl: data.track.embedUrl || null,
            lyrics: data.track.lyrics || [],
          });
          setMusicPlaying(Boolean(data.track.isPlaying ?? true));
          return;
        }
        if (!event.origin || !event.origin.includes("youtube.com")) return;
        if (data?.event === "infoDelivery" && data?.info) {
          if (typeof data.info.duration === "number" && data.info.duration > 0) {
            setTotalDuration(Math.round(data.info.duration));
          }
          if (typeof data.info.currentTime === "number" && data.info.currentTime >= 0) {
            setCurrentTime((prev) =>
              Math.abs(prev - data.info.currentTime) > 1.5 ? data.info.currentTime : prev
            );
          }
        }
      } catch {
        // Ignore non-JSON postMessage
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [setMusicActive, setMusicPlaying]);

  // Synced vs Plain lyrics state
  const [syncedLyrics, setSyncedLyrics] = useState(null); // Array of { time, text }
  const [plainLyrics, setPlainLyrics] = useState([]); // Array of strings
  const [currentLyricIndex, setCurrentLyricIndex] = useState(0);
  const [lyricsLoading, setLyricsLoading] = useState(false);

  // Manual Lyric Search Input
  const [searchLyricQuery, setSearchLyricQuery] = useState("");
  const [isSearchingLyrics, setIsSearchingLyrics] = useState(false);

  // Volume & Mute
  const [volume, setVolume] = useState(() => {
    try {
      return Number(localStorage.getItem("planor-music-vol") || 80);
    } catch {
      return 80;
    }
  });
  const [isMuted, setIsMuted] = useState(false);
  const [volHover, setVolHover] = useState(false);

  // Sleep Timer state
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState(null);
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const timerMenuRef = useRef(null);

  // Playback Rate (0.75x, 1x, 1.25x, 1.5x, 2x)
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const speedMenuRef = useRef(null);

  // Spotify-style Shuffle & Repeat modes
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);

  // Persistent iframe ref
  const iframeRef = useRef(null);
  const lyricsBodyRef = useRef(null);

  // Big clock ticker
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // PostMessage helper to send commands to YouTube Iframe API
  const sendYouTubeCmd = (func, args = []) => {
    try {
      if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: "command", func, args }),
          "*"
        );
      }
    } catch (err) {
      console.warn("YouTube command send error:", err);
    }
  };

  // Skip songs handler (Next / Prev) with Shuffle & Repeat support
  const handleNextSong = () => {
    if (!currentGenre?.songs || currentGenre.songs.length === 0) return;
    if (isRepeat) {
      setCurrentTime(0);
      if (musicActive?.platform === "youtube") {
        sendYouTubeCmd("seekTo", [0, true]);
        sendYouTubeCmd("playVideo");
      }
      return;
    }
    const songs = currentGenre.songs;
    if (isShuffle && songs.length > 1) {
      let randIdx = Math.floor(Math.random() * songs.length);
      const currentIndex = songs.findIndex(
        (s) => s.title === musicActive?.title || s.videoId === musicActive?.videoId
      );
      if (randIdx === currentIndex) {
        randIdx = (randIdx + 1) % songs.length;
      }
      handleSelectSong(songs[randIdx]);
      return;
    }
    const currentIndex = songs.findIndex(
      (s) => s.title === musicActive?.title || s.videoId === musicActive?.videoId
    );
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % songs.length;
    handleSelectSong(songs[nextIndex]);
  };

  const handlePrevSong = () => {
    if (!currentGenre?.songs || currentGenre.songs.length === 0) return;
    if (currentTime > 4) {
      setCurrentTime(0);
      if (musicActive?.platform === "youtube") {
        sendYouTubeCmd("seekTo", [0, true]);
      }
      return;
    }
    const songs = currentGenre.songs;
    const currentIndex = songs.findIndex(
      (s) => s.title === musicActive?.title || s.videoId === musicActive?.videoId
    );
    const prevIndex =
      currentIndex === -1
        ? 0
        : (currentIndex - 1 + songs.length) % songs.length;
    handleSelectSong(songs[prevIndex]);
  };

  // Playback speed rate change handler
  const handleSetPlaybackRate = (rate) => {
    setPlaybackRate(rate);
    setShowSpeedMenu(false);
    if (musicActive?.platform === "youtube") {
      sendYouTubeCmd("setPlaybackRate", [rate]);
    }
  };

  // Sync volume & mute to YouTube IFrame
  useEffect(() => {
    if (musicActive?.platform === "youtube") {
      if (isMuted) {
        sendYouTubeCmd("mute");
      } else {
        sendYouTubeCmd("unMute");
        sendYouTubeCmd("setVolume", [volume]);
      }
    }
  }, [volume, isMuted, musicActive]);

  // Sync Play/Pause to YouTube IFrame
  useEffect(() => {
    if (musicActive?.platform === "youtube") {
      if (musicPlaying) {
        sendYouTubeCmd("playVideo");
      } else {
        sendYouTubeCmd("pauseVideo");
      }
    }
  }, [musicPlaying, musicActive]);

  // Playback timer & progress advance (Absolute timestamp-based to eliminate background tab throttling)
  const playStartEpochRef = useRef(Date.now());
  const playBaseSecRef = useRef(0);

  useEffect(() => {
    if (!musicPlaying) return;
    playStartEpochRef.current = Date.now();
    playBaseSecRef.current = currentTime;

    const tick = () => {
      const elapsed = Math.floor(
        ((Date.now() - playStartEpochRef.current) / 1000) * (playbackRate || 1)
      );
      const newTime = playBaseSecRef.current + elapsed;
      if (newTime >= totalDuration) {
        if (sleepTimerRemaining === "end") {
          setMusicPlaying(false);
          setSleepTimerRemaining(null);
        }
        setCurrentTime(0);
        playStartEpochRef.current = Date.now();
        playBaseSecRef.current = 0;
      } else {
        setCurrentTime(newTime);
      }
    };

    const interval = setInterval(tick, 1000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [musicPlaying, playbackRate, totalDuration, sleepTimerRemaining]);

  // Sleep Timer Countdown
  useEffect(() => {
    if (sleepTimerRemaining === null || sleepTimerRemaining === "end") return;
    if (sleepTimerRemaining <= 0) {
      setMusicPlaying(false);
      setSleepTimerRemaining(null);
      return;
    }
    const interval = setInterval(() => {
      setSleepTimerRemaining((prev) => {
        if (prev <= 1) {
          setMusicPlaying(false);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerRemaining]);

  // Automatically fetch online lyrics when active track changes or is updated
  useEffect(() => {
    if (!musicActive) return;

    // If active track already has pre-filled lyrics, use them directly
    if (Array.isArray(musicActive.lyrics) && musicActive.lyrics.length > 0) {
      setPlainLyrics(musicActive.lyrics);
      setSyncedLyrics(null);
      return;
    }

    // Otherwise, fetch from LRCLIB using title and artist
    let isCancelled = false;
    const fetchLyrics = async () => {
      setLyricsLoading(true);

      let targetTitle = musicActive.title || "";
      let targetArtist = musicActive.artist || "";

      // If YouTube link, fetch accurate oEmbed video title first
      if (musicActive.platform === "youtube" && musicActive.videoId) {
        const info = await fetchYouTubeVideoInfo(musicActive.videoId);
        if (info && info.title && !isCancelled) {
          targetTitle = info.title;
          targetArtist = info.author || targetArtist;
          // Update active media title so UI reflects actual YouTube song title
          setMusicActive((prev) =>
            prev ? { ...prev, title: info.title, artist: info.author || prev.artist } : prev
          );
        }
      }

      const cleanTitle = targetTitle
        .replace(/\[[^\]]*\]/g, "")
        .replace(/\([^)]*\)/g, "")
        .replace(/official|music video|m\/v|mv|audio|live|lyrics|가사/gi, "")
        .trim();

      const result = await fetchOnlineLyrics(cleanTitle, targetArtist);

      if (isCancelled) return;

      if (result) {
        // Parse time-synced lyrics if available
        const parsedSync = parseLrcLyrics(result.syncedLyrics);
        if (parsedSync && parsedSync.length > 0) {
          setSyncedLyrics(parsedSync);
          setPlainLyrics(parsedSync.map((x) => x.text));
        } else if (result.plainLyrics) {
          const lines = result.plainLyrics
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
          setSyncedLyrics(null);
          setPlainLyrics(lines);
        } else {
          setSyncedLyrics(null);
          setPlainLyrics(["가사 정보를 불러올 수 없습니다."]);
        }
      } else {
        setSyncedLyrics(null);
        setPlainLyrics([
          "온라인 데이터베이스에서 가사를 찾지 못했습니다.",
          "상단의 가사 검색창에서 '노래 제목'이나 '가수명'으로 직접 검색해보세요.",
        ]);
      }
      setLyricsLoading(false);
    };

    fetchLyrics();

    return () => {
      isCancelled = true;
    };
  }, [musicActive?.title, musicActive?.artist, musicActive?.videoId]);

  // Synchronize active lyric line (Only when precise timestamp sync exists)
  useEffect(() => {
    if (syncedLyrics && syncedLyrics.length > 0) {
      let idx = 0;
      for (let i = 0; i < syncedLyrics.length; i++) {
        if (currentTime >= syncedLyrics[i].time) {
          idx = i;
        }
      }
      setCurrentLyricIndex(idx);
    } else {
      // Do not artificially guess line sync for plain text to prevent erratic jumping
      setCurrentLyricIndex(-1);
    }
  }, [currentTime, syncedLyrics]);

  // Auto-scroll active lyric line into center view
  useEffect(() => {
    if (!lyricsBodyRef.current) return;
    const activeEl = lyricsBodyRef.current.querySelector(".karaoke-line.active-line");
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [currentLyricIndex]);

  // Volume save
  useEffect(() => {
    try {
      localStorage.setItem("planor-music-vol", volume);
    } catch (err) {
      console.warn("Volume save error:", err);
    }
  }, [volume]);

  // Active media save
  useEffect(() => {
    try {
      if (musicActive) {
        localStorage.setItem("planor-active-media", JSON.stringify(musicActive));
      } else {
        localStorage.removeItem("planor-active-media");
      }
    } catch (err) {
      console.warn("Active media save error:", err);
    }
  }, [musicActive]);

  // Outside click handler for Sleep Timer and Speed popover
  useEffect(() => {
    const handleOutside = (e) => {
      if (timerMenuRef.current && !timerMenuRef.current.contains(e.target)) {
        setShowTimerMenu(false);
      }
      if (speedMenuRef.current && !speedMenuRef.current.contains(e.target)) {
        setShowSpeedMenu(false);
      }
    };
    if (showTimerMenu || showSpeedMenu) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showTimerMenu, showSpeedMenu]);

  // Keep playback rate synced to YouTube iframe
  useEffect(() => {
    if (musicActive?.platform === "youtube" && musicPlaying) {
      sendYouTubeCmd("setPlaybackRate", [playbackRate]);
    }
  }, [playbackRate, musicActive?.videoId, musicPlaying]);

  // Connect custom YouTube or external link
  const handleConnectUrl = (e) => {
    e.preventDefault();
    if (!inputUrl.trim()) return;
    const media = parseMediaUrl(inputUrl);
    if (media) {
      setMusicActive(media);
      setMusicPlaying(true);
      setCurrentLyricIndex(0);
      setCurrentTime(0);
      setInputUrl("");
      setShowInputModal(false);
    }
  };

  // Manual Lyric Search submit
  const handleManualLyricSearch = async (e) => {
    e.preventDefault();
    if (!searchLyricQuery.trim()) return;
    setLyricsLoading(true);
    const result = await fetchOnlineLyrics(searchLyricQuery.trim());
    if (result) {
      const parsedSync = parseLrcLyrics(result.syncedLyrics);
      if (parsedSync && parsedSync.length > 0) {
        setSyncedLyrics(parsedSync);
        setPlainLyrics(parsedSync.map((x) => x.text));
      } else if (result.plainLyrics) {
        const lines = result.plainLyrics
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        setSyncedLyrics(null);
        setPlainLyrics(lines);
      }
      // Update track title/artist if matched
      if (result.trackName && musicActive) {
        setMusicActive((prev) => ({
          ...prev,
          title: result.trackName,
          artist: result.artistName || prev.artist,
        }));
      }
    } else {
      alert(`'${searchLyricQuery}'에 해당하는 가사를 찾지 못했습니다.`);
    }
    setLyricsLoading(false);
    setIsSearchingLyrics(false);
    setSearchLyricQuery("");
  };

  const handleSelectSong = (song) => {
    const media = {
      title: song.title,
      artist: song.artist,
      platform: song.platform || "youtube",
      duration: song.duration || 240,
      url: song.url || `https://www.youtube.com/watch?v=${song.videoId}`,
      videoId: song.videoId,
      embedUrl: song.videoId
        ? `https://www.youtube.com/embed/${song.videoId}?autoplay=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(
            window.location.origin
          )}`
        : null,
      lyrics: song.lyrics || [],
    };
    setMusicActive(media);
    setMusicPlaying(true);
    setCurrentLyricIndex(0);
    setCurrentTime(0);
    setShowInputModal(false);

    // Record genre play count for algorithmic recommendation
    setGenreStats((prev) => {
      const next = { ...prev, [activeGenreId]: (prev[activeGenreId] || 0) + 1 };
      try {
        localStorage.setItem("planor-music-genre-stats", JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const togglePlay = () => {
    if (!musicActive) {
      const currGenre =
        GENRE_RECOMMENDATIONS.find((g) => g.id === activeGenreId) ||
        GENRE_RECOMMENDATIONS[0];
      handleSelectSong(currGenre.songs[0]);
      return;
    }
    setMusicPlaying(!musicPlaying);
  };

  // Handle Seekbar click / scrub (supports click & drag)
  const seekToClientX = (clientX, targetEl) => {
    const rect = targetEl.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const targetSeconds = Math.floor(pos * totalDuration);
    setCurrentTime(targetSeconds);
    if (musicActive?.platform === "youtube") {
      sendYouTubeCmd("seekTo", [targetSeconds, true]);
    }
  };

  const handleSeek = (e) => {
    seekToClientX(e.clientX, e.currentTarget);
  };

  const handleSeekMouseDown = (e) => {
    const trackEl = e.currentTarget;
    seekToClientX(e.clientX, trackEl);
    const onMove = (moveEvt) => seekToClientX(moveEvt.clientX, trackEl);
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Sleep Timer Picker
  const handleSetSleepTimer = (option) => {
    if (option.minutes === "end") {
      setSleepTimerRemaining("end");
    } else {
      setSleepTimerRemaining(option.minutes * 60);
    }
    setShowTimerMenu(false);
  };

  const cancelSleepTimer = () => {
    setSleepTimerRemaining(null);
    setShowTimerMenu(false);
  };

  const platformMeta = PLATFORMS[musicActive?.platform] || PLATFORMS.default;
  const currentGenre =
    GENRE_RECOMMENDATIONS.find((g) => g.id === activeGenreId) ||
    GENRE_RECOMMENDATIONS[0];

  const DAYS_KO = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  const dateStr = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${
    DAYS_KO[now.getDay()]
  }`;

  const h = padZ(now.getHours());
  const m = padZ(now.getMinutes());
  const s = padZ(now.getSeconds());

  // Persistent embed source
  let currentEmbedSrc = null;
  if (musicActive && musicPlaying) {
    if (musicActive.embedUrl) {
      currentEmbedSrc = musicActive.embedUrl;
    } else if (musicActive.videoId) {
      currentEmbedSrc = `https://www.youtube.com/embed/${musicActive.videoId}?autoplay=1&enablejsapi=1&origin=${encodeURIComponent(
        window.location.origin
      )}`;
    } else if (musicActive.url) {
      currentEmbedSrc = musicActive.url;
    }
  }

  const activeLyrics =
    plainLyrics && plainLyrics.length > 0
      ? plainLyrics
      : [
          "선택된 음악의 가사 및 감상 포인트가 이곳에 표시됩니다",
          "상단 장르 추천에서 음악을 선택해보세요",
          "음악과 함께 편안한 작업 및 학습 시간을 보내세요",
        ];

  const progressPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <>
      {/* ── PERSISTENT IFRAME IN DOM (오디오 연속성 유지) ── */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          bottom: 0,
          right: 0,
          width: "200px",
          height: "120px",
          opacity: 0.001,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        {currentEmbedSrc && (
          <iframe
            ref={iframeRef}
            key={currentEmbedSrc}
            src={currentEmbedSrc}
            title="planor-persistent-music-player"
            allow="autoplay; encrypted-media; fullscreen"
            onLoad={() => {
              try {
                iframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: "listening", id: 1 }),
                  "*"
                );
                if (musicPlaying) {
                  sendYouTubeCmd("playVideo");
                }
              } catch (err) {
                console.warn("YouTube listening init error:", err);
              }
            }}
            style={{ width: "200px", height: "120px", border: "none" }}
          />
        )}
      </div>

      {/* ── FULLSCREEN WIDESCREEN MUSIC PLAYER ── */}
      {open && (
        <div className="music-player-overlay">
          {/* Subtle Ambient Background Glows */}
          <div className="music-ambient-glows">
            <div
              className="glow-point glow-1"
              style={{
                background: `radial-gradient(circle, ${platformMeta.blobs[0]} 0%, rgba(0,0,0,0) 70%)`,
              }}
            />
            <div
              className="glow-point glow-2"
              style={{
                background: `radial-gradient(circle, ${platformMeta.blobs[1]} 0%, rgba(0,0,0,0) 70%)`,
              }}
            />
          </div>

          {/* Top Bar: Close Button, Clock, Sleep Timer status */}
          <header className="music-player-topbar">
            <div className="music-top-left">
              <span className="music-view-badge">
                <Disc3 size={15} className={musicPlaying ? "spin-icon" : ""} />
                음악 재생
              </span>
              <span className="music-top-date">{dateStr}</span>
            </div>

            <div className="music-top-clock">
              {h}:{m}
              <span className="music-top-sec">:{s}</span>
            </div>

            <div className="music-top-right">
              {/* 수면 타이머 뱃지/버튼 */}
              <div className="sleep-timer-wrapper" ref={timerMenuRef}>
                <button
                  className={`music-ctrl-icon-btn ${sleepTimerRemaining !== null ? "active-timer" : ""}`}
                  onClick={() => setShowTimerMenu((prev) => !prev)}
                  title="수면 타이머 (종료 예약)"
                >
                  <Moon size={17} />
                  {sleepTimerRemaining !== null && (
                    <span className="timer-badge-text">
                      {sleepTimerRemaining === "end"
                        ? "곡 끝"
                        : `${Math.ceil(sleepTimerRemaining / 60)}분`}
                    </span>
                  )}
                </button>

                {/* 수면 타이머 팝오버 드롭다운 */}
                {showTimerMenu && (
                  <div className="sleep-timer-popover">
                    <div className="sleep-timer-header">
                      <Clock size={14} />
                      <span>수면 타이머 설정</span>
                    </div>
                    <div className="sleep-options-list">
                      {SLEEP_TIMER_OPTIONS.map((opt, i) => (
                        <button
                          key={i}
                          className="sleep-opt-btn"
                          onClick={() => handleSetSleepTimer(opt)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {sleepTimerRemaining !== null && (
                      <button className="sleep-cancel-btn" onClick={cancelSleepTimer}>
                        <RotateCcw size={12} />
                        타이머 끄기
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                className="music-ctrl-icon-btn"
                onClick={() => {
                  setShowExtAlert(true);
                  setShowInputModal(true);
                }}
                title="앱 연동 (크롬 확장 프로그램 / 외부 링크 연결)"
              >
                <Link2 size={18} />
              </button>

              <button
                className="music-ctrl-icon-btn close-btn"
                onClick={onClose}
                title="음악 재생 창 닫기 (백그라운드에서 계속 재생됩니다)"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          {/* Genre Recommendation Banner ("오늘은 발라드 장르의 음악이 어떨까요?") */}
          <div className="genre-recommend-banner">
            <div className="genre-banner-inner">
              <div className="genre-banner-question">
                <Headphones size={15} color="rgba(255,255,255,0.7)" />
                <span>{currentGenre.question}</span>
                <button
                  onClick={() => {
                    setShowExtAlert(true);
                    setShowInputModal(true);
                  }}
                  style={{
                    marginLeft: "auto",
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: isExtSynced ? "rgba(30, 215, 96, 0.25)" : "rgba(30, 215, 96, 0.14)",
                    border: "1px solid rgba(30, 215, 96, 0.45)",
                    color: "#1ed760",
                    cursor: "pointer",
                  }}
                >
                  {isExtSynced ? "확장 프로그램 연동됨 ✓" : "크롬 확장 프로그램으로 연동하세요!"}
                </button>
              </div>
              <div className="genre-selector-pills">
                {sortedGenres.map((g) => (
                  <button
                    key={g.id}
                    className={`genre-pill ${activeGenreId === g.id ? "active" : ""}`}
                    onClick={() => setActiveGenreId(g.id)}
                  >
                    {activeGenreId === g.id && <Check size={13} strokeWidth={3} />}
                    {g.genre}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Widescreen Main Stage (좌측: 트랙 정보 & 플레이리스트 / 우측: 노래방 가사 뷰) */}
          <main className="music-widescreen-stage">
            {/* 좌측 패널: Now Playing Card & 시간 조절 바 & 볼륨 호버 팝업 */}
            <section className="music-left-panel">
              <div className="now-playing-hero-card">
                <div className="album-art-wrap">
                  <div className="album-art-inner">
                    <Disc3 size={72} className={`album-disc ${musicPlaying ? "rotating" : ""}`} />
                  </div>
                  {musicPlaying && <div className="playing-pulse-ring" />}
                </div>

                <div className="track-meta-wrap">
                  <div
                    className="track-platform-tag"
                    style={{ background: platformMeta.badgeBg, color: platformMeta.badgeColor }}
                  >
                    <Radio size={12} />
                    {platformMeta.name}
                  </div>
                  <h1 className="track-title-large">
                    {musicActive ? musicActive.title : "재생할 음악을 선택하세요"}
                  </h1>
                  <h2 className="track-artist-large">
                    {musicActive ? musicActive.artist : currentGenre.genre + " 추천 리스트"}
                  </h2>
                </div>

                {/* ── 음악 시간 조절 바 (Interactive Seekbar) ── */}
                <div className="music-seekbar-container">
                  <div
                    className="music-seekbar-track"
                    onClick={handleSeek}
                    onMouseDown={handleSeekMouseDown}
                  >
                    <div
                      className="music-seekbar-fill"
                      style={{ width: `${progressPercent}%` }}
                    />
                    <div
                      className="music-seekbar-thumb"
                      style={{ left: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="music-time-display">
                    <span>{fmtDuration(currentTime)}</span>
                    <span>{fmtDuration(totalDuration)}</span>
                  </div>
                </div>

                {/* Spotify-style Pro Transport Controls Bar */}
                <div className="player-transport-controls">
                  <div className="transport-buttons-group">
                    {/* 셔플 (랜덤 재생) */}
                    <button
                      className={`transport-sub-btn ${isShuffle ? "active" : ""}`}
                      onClick={() => setIsShuffle(!isShuffle)}
                      title={isShuffle ? "셔플 켜짐 (랜덤 재생)" : "셔플 꺼짐"}
                    >
                      <Shuffle size={16} />
                    </button>

                    {/* 이전 곡 */}
                    <button
                      className="transport-secondary-btn"
                      onClick={handlePrevSong}
                      title="이전 곡 스킵"
                    >
                      <SkipBack size={20} />
                    </button>

                    {/* 재생 / 일시 정지 (Spotify Green Glow Main Play) */}
                    <button
                      className="transport-main-btn"
                      onClick={togglePlay}
                      title={musicPlaying ? "일시 정지" : "재생"}
                    >
                      {musicPlaying ? <Pause size={28} /> : <Play size={28} style={{ marginLeft: 3 }} />}
                    </button>

                    {/* 다음 곡 */}
                    <button
                      className="transport-secondary-btn"
                      onClick={handleNextSong}
                      title="다음 곡 스킵"
                    >
                      <SkipForward size={20} />
                    </button>

                    {/* 한 곡 반복 재생 */}
                    <button
                      className={`transport-sub-btn ${isRepeat ? "active" : ""}`}
                      onClick={() => setIsRepeat(!isRepeat)}
                      title={isRepeat ? "한 곡 반복 켜짐" : "한 곡 반복 꺼짐"}
                    >
                      <Repeat size={16} />
                    </button>
                  </div>

                  {/* 구분 디바이더 */}
                  <div className="transport-divider" />

                  {/* 재생 배속 조절 (0.75x ~ 2.0x) */}
                  <div className="speed-control-wrap" ref={speedMenuRef}>
                    <button
                      className={`speed-toggle-btn ${playbackRate !== 1 ? "active" : ""}`}
                      onClick={() => setShowSpeedMenu((p) => !p)}
                      title="재생 속도 (배속)"
                    >
                      <Gauge size={14} />
                      <span>{playbackRate}x</span>
                    </button>

                    {showSpeedMenu && (
                      <div className="speed-dropdown-menu">
                        <div className="speed-menu-title">재생 배속</div>
                        {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                          <button
                            key={rate}
                            className={`speed-option-btn ${playbackRate === rate ? "active" : ""}`}
                            onClick={() => handleSetPlaybackRate(rate)}
                          >
                            <span>{rate === 1 ? "1.0x (표준)" : `${rate}x`}</span>
                            {playbackRate === rate && <Check size={14} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 마우스 호버(Hover) 시 슬라이더가 부드럽게 확장되는 볼륨 컨트롤 */}
                  <div
                    className={`hover-volume-pill ${volHover ? "expanded" : ""}`}
                    onMouseEnter={() => setVolHover(true)}
                    onMouseLeave={() => setVolHover(false)}
                  >
                    <button
                      className="vol-icon-btn"
                      onClick={() => setIsMuted(!isMuted)}
                      title={isMuted ? "음소거 해제" : "음소거"}
                    >
                      {isMuted || volume === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}
                    </button>

                    <div className="hover-slider-wrap">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={isMuted ? 0 : volume}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setVolume(v);
                          if (isMuted) setIsMuted(false);
                        }}
                        className="vol-slider-apple"
                      />
                      <span className="vol-text">{isMuted ? 0 : volume}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 현재 선택된 장르의 추천 트랙 목록 */}
              <div className="genre-song-list-box">
                <div className="genre-box-header">
                  <ListMusic size={15} opacity={0.7} />
                  <span>
                    {currentGenre.genre} 추천 트랙 ({currentGenre.songs.length})
                  </span>
                </div>
                <div className="genre-songs-scroll">
                  {currentGenre.songs.map((song, i) => {
                    const isCurrent = musicActive?.title === song.title;
                    return (
                      <div
                        key={i}
                        className={`genre-song-row ${isCurrent ? "active-row" : ""}`}
                        onClick={() => handleSelectSong(song)}
                      >
                        <div className="row-song-info">
                          <span className="row-song-title">{song.title}</span>
                          <span className="row-song-artist">{song.artist}</span>
                        </div>
                        <div className="row-play-btn">
                          {isCurrent && musicPlaying ? (
                            <div className="mini-eq-bars">
                              <span />
                              <span />
                              <span />
                            </div>
                          ) : (
                            <Play size={14} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 우측 패널: 노래방 스타일 대형 가사 뷰 (LRCLIB 실시간 싱크 & 검색) */}
            <section className="music-right-panel">
              <div className="karaoke-lyrics-card">
                <div className="karaoke-header">
                  <div className="karaoke-title-row">
                    <Music2 size={16} color="var(--apple-green)" />
                    <span className="karaoke-title">가사</span>
                    {syncedLyrics ? (
                      <span className="sync-badge">실시간 싱크</span>
                    ) : plainLyrics.length > 0 ? (
                      <span className="sync-badge" style={{ background: "rgba(255, 255, 255, 0.08)", color: "rgba(255, 255, 255, 0.6)" }}>
                        가사 전문
                      </span>
                    ) : null}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {/* 가사 검색 버튼 */}
                    <button
                      className="lyrics-search-toggle-btn"
                      onClick={() => setIsSearchingLyrics((prev) => !prev)}
                      title="가사 검색 / 변경"
                    >
                      <Search size={14} />
                      <span>가사 검색</span>
                    </button>

                    <span className="karaoke-status-tag">
                      {lyricsLoading ? (
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <Loader2 size={12} className="spin-icon" /> 검색 중...
                        </span>
                      ) : musicPlaying ? (
                        "재생 중"
                      ) : (
                        "일시 정지됨"
                      )}
                    </span>
                  </div>
                </div>

                {/* 인라인 가사 직접 검색 바 */}
                {isSearchingLyrics && (
                  <form onSubmit={handleManualLyricSearch} className="lyrics-search-form">
                    <input
                      type="text"
                      placeholder="노래 제목 또는 가수명 입력 (예: 아이유 밤편지)..."
                      value={searchLyricQuery}
                      onChange={(e) => setSearchLyricQuery(e.target.value)}
                      className="lyrics-search-input"
                      autoFocus
                    />
                    <button type="submit" className="lyrics-search-submit-btn">
                      검색
                    </button>
                    <button
                      type="button"
                      className="lyrics-search-close-btn"
                      onClick={() => setIsSearchingLyrics(false)}
                    >
                      닫기
                    </button>
                  </form>
                )}

                <div className="karaoke-lyrics-body" ref={lyricsBodyRef}>
                  <div className="lyrics-song-header">
                    <div className="song-header-title">
                      {musicActive
                        ? `${musicActive.title} — ${musicActive.artist}`
                        : "곡을 선택하면 가사가 출력됩니다"}
                    </div>
                  </div>

                  <div className="lyrics-lines-container">
                    {activeLyrics.map((line, idx) => {
                      const isActive = idx === currentLyricIndex && musicPlaying;
                      const isPast = idx < currentLyricIndex && musicPlaying;
                      return (
                        <div
                          key={idx}
                          className={`karaoke-line ${
                            isActive ? "active-line" : isPast ? "past-line" : ""
                          }`}
                          onClick={() => {
                            setCurrentLyricIndex(idx);
                            if (syncedLyrics && syncedLyrics[idx]) {
                              const targetSec = Math.floor(syncedLyrics[idx].time);
                              setCurrentTime(targetSec);
                              if (musicActive?.platform === "youtube") {
                                sendYouTubeCmd("seekTo", [targetSec, true]);
                                if (!musicPlaying) {
                                  sendYouTubeCmd("playVideo");
                                  setMusicPlaying(true);
                                }
                              }
                            } else {
                              const segment = totalDuration / activeLyrics.length;
                              const targetSec = Math.floor(idx * segment);
                              setCurrentTime(targetSec);
                              if (musicActive?.platform === "youtube") {
                                sendYouTubeCmd("seekTo", [targetSec, true]);
                                if (!musicPlaying) {
                                  sendYouTubeCmd("playVideo");
                                  setMusicPlaying(true);
                                }
                              }
                            }
                          }}
                        >
                          {line}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </main>

          {/* ── Link Connect Modal ── */}
          {showInputModal && (
            <div
              className="modal-overlay"
              style={{ zIndex: 1100 }}
              onClick={() => setShowInputModal(false)}
            >
              <div
                className="modal-sheet"
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: "rgba(24, 24, 27, 0.95)",
                  color: "#ffffff",
                  borderColor: "rgba(255, 255, 255, 0.15)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ fontSize: 18, fontWeight: 800 }}>음악 스트림 연결</div>
                  <button
                    onClick={() => setShowInputModal(false)}
                    style={{
                      background: "transparent",
                      color: "rgba(255,255,255,0.6)",
                      padding: 4,
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>

                <div
                  style={{
                    fontSize: 13,
                    color: "rgba(255,255,255,0.68)",
                    lineHeight: 1.5,
                  }}
                >
                  {showExtAlert && (
                    <div
                      style={{
                        marginBottom: 12,
                        padding: "10px 12px",
                        borderRadius: 12,
                        background: "rgba(30, 215, 96, 0.12)",
                        border: "1px solid rgba(30, 215, 96, 0.35)",
                        color: "#d1fae5",
                        fontSize: 12,
                        lineHeight: 1.5,
                      }}
                    >
                      <strong style={{ color: "#1ed760", display: "block", marginBottom: 4 }}>
                        Spotify 앱 자동 동기화 (PC / 모바일)
                      </strong>
                      {spotifyConnected ? (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                          <span>Spotify 계정이 연결되어 있습니다 ✓</span>
                          <button
                            onClick={() => {
                              logoutSpotify();
                              setSpotifyConnected(false);
                            }}
                            style={{
                              padding: "4px 10px",
                              borderRadius: 8,
                              background: "rgba(255,255,255,0.12)",
                              color: "#fff",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            연결 해제
                          </button>
                        </div>
                      ) : (
                        <div style={{ marginBottom: 10 }}>
                          {!import.meta.env.VITE_SPOTIFY_CLIENT_ID && (
                            <input
                              type="text"
                              value={spotifyClientIdInput}
                              onChange={(e) => {
                                setSpotifyClientIdInput(e.target.value);
                                setSpotifyClientId(e.target.value);
                              }}
                              placeholder="Spotify Client ID 입력"
                              style={{
                                width: "100%",
                                marginBottom: 6,
                                padding: "6px 10px",
                                borderRadius: 8,
                                border: "1px solid rgba(255,255,255,0.2)",
                                background: "rgba(0,0,0,0.3)",
                                color: "#fff",
                                fontSize: 12,
                              }}
                            />
                          )}
                          <button
                            onClick={() => {
                              const cid = spotifyClientIdInput || getSpotifyClientId();
                              if (!cid) {
                                alert("Spotify Client ID를 입력해주세요.");
                                return;
                              }
                              startSpotifyLogin(cid);
                            }}
                            style={{
                              padding: "6px 12px",
                              borderRadius: 8,
                              background: "#1db954",
                              color: "#000",
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            Spotify 계정 연결하기
                          </button>
                        </div>
                      )}
                      <strong style={{ color: "#1ed760", display: "block", marginBottom: 4, marginTop: 6 }}>
                        크롬 확장 프로그램 설치 및 연동 방법
                      </strong>
                      1. 아래 버튼으로 확장 프로그램(.zip)을 다운로드하고 압축을 풉니다.<br />
                      2. 크롬 주소창에 <code>chrome://extensions</code> 입력 후 우측 상단 <b>개발자 모드</b>를 켭니다.<br />
                      3. <b>압축해제된 확장 프로그램을 로드합니다</b>를 눌러 압축 푼 폴더를 선택합니다.<br />
                      4. 유튜브나 스포티파이 웹에서 노래를 틀면 Planor에 자동 연동됩니다!
                      <div style={{ marginTop: 8 }}>
                        <a
                          href={`${import.meta.env.BASE_URL}planor-sync-extension.zip`}
                          download="planor-sync-extension.zip"
                          style={{
                            display: "inline-block",
                            padding: "6px 12px",
                            borderRadius: 8,
                            background: "#1ed760",
                            color: "#000",
                            fontWeight: 700,
                            fontSize: 12,
                            textDecoration: "none",
                          }}
                        >
                          확장 프로그램 다운로드 (.zip)
                        </a>
                      </div>
                    </div>
                  )}
                  YouTube, Spotify, SoundCloud 링크를 입력하면 곡 제목을 자동 인식하여
                  온라인 가사 데이터베이스에서 실시간 노래방 가사를 찾아옵니다.
                </div>

                <form
                  onSubmit={handleConnectUrl}
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <div
                    className="input-wrap"
                    style={{
                      background: "rgba(255,255,255,0.08)",
                      borderColor: "rgba(255,255,255,0.15)",
                    }}
                  >
                    <input
                      type="url"
                      placeholder="https://youtu.be/... 또는 Spotify 곡 링크"
                      value={inputUrl}
                      onChange={(e) => setInputUrl(e.target.value)}
                      style={{ color: "#ffffff" }}
                      autoFocus
                    />
                  </div>

                  <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="btn-pill btn-ghost"
                      onClick={() => setShowInputModal(false)}
                      style={{ color: "rgba(255,255,255,0.7)" }}
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="btn-pill btn-primary"
                      style={{ background: "#ffffff", color: "#000000" }}
                    >
                      연결 및 재생
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
