"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { AnimatePresence, motion, PanInfo, useDragControls } from "framer-motion";
import { usePhoneStore } from "../../store/usePhoneStore";
import { cn } from "@/lib/utils";
import StatusBar from "../phone/StatusBar";

// ---- Data model --------------------------------------------------------

type DeliveryStatus = "sent" | "delivered" | "read";

interface WAMember {
  id: string;
  name: string;
  color: string; // color of the sender name shown above incoming group messages
}

interface WAMessage {
  id: string;
  senderId: string; // a WAMember id, or "me" for the phone owner
  text: string;
  time: string; // display clock time, e.g. "9:41 AM"
  day: string; // "Today" / "Yesterday" etc, drives the date chips and list timestamps
  status?: DeliveryStatus; // only meaningful for outgoing messages
}

interface WAReply {
  senderId: string;
  text: string;
}

interface WAThread {
  id: string;
  name: string;
  avatarUrl: string;
  isGroup: boolean;
  subtitle?: string; // overrides the member-names subtitle (used for 1:1 chats)
  members: WAMember[];
  messages: WAMessage[];
  unread: number;
  replies?: WAReply[]; // canned replies, consumed one per message the reader sends
}

interface StatusSlide {
  imageUrl: string; // full-portrait image
  timeAgo: string; // shown in the viewer header, e.g. "45m"
  caption?: string;
}

interface StatusEntry {
  id: string;
  name: string;
  avatarUrl: string;
  updatedAgo: string; // shown in the Status list, e.g. "45 minutes ago"
  slides: StatusSlide[]; // one timeline segment per slide
  viewed?: boolean; // true = starts in the "Viewed updates" section
}

const ME = "me";

const WA_GREEN = "#1fa855";
const WA_DARK_GREEN = "#0f8a4a";
const WA_TEAL = "#00a884";
const WA_BLUE = "#007aff";
const READ_BLUE = "#53bdeb";
const SENT_GRAY = "#8696a0";

// ---- Mock data: swap these arrays for your narrative content ----------------

const avatar = (id: string) =>
  `https://images.unsplash.com/${id}?w=160&h=160&fit=crop&crop=faces&auto=format&q=80`;
const statusPhoto = (id: string) =>
  `https://images.unsplash.com/${id}?w=900&h=1600&fit=crop&auto=format&q=80`;

const MY_AVATAR_URL = avatar("photo-1472099645785-5658abf4ff4e");

const CHAT_DATA: WAThread[] = [
  {
    id: "group-dageng",
    name: "Bagi Bagi Dageng 😹✌🏻",
    avatarUrl:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=160&h=160&fit=crop&auto=format&q=80",
    isGroup: true,
    unread: 3,
    members: [
      { id: "agetta", name: "Agetta", color: "#a55ccf" },
      { id: "utami", name: "Utami", color: "#1f7aec" },
      { id: "nora", name: "Nora", color: "#e542a3" },
      { id: "mika", name: "Mika", color: "#d98a00" },
    ],
    messages: [
      { id: "d1", senderId: "utami", text: "ok so who's bringing the speaker tomorrow", time: "9:14 PM", day: "Yesterday" },
      { id: "d2", senderId: "agetta", text: "not me, mine's dead", time: "9:15 PM", day: "Yesterday" },
      { id: "d3", senderId: "nora", text: "i have the small one but it's so quiet 😭", time: "9:15 PM", day: "Yesterday" },
      { id: "d4", senderId: ME, text: "i'll bring mine", time: "9:17 PM", day: "Yesterday", status: "read" },
      { id: "d5", senderId: "utami", text: "ur a lifesaver", time: "9:17 PM", day: "Yesterday" },
      { id: "d6", senderId: "mika", text: "wait are we still meeting at 9??", time: "9:40 PM", day: "Yesterday" },
      { id: "d7", senderId: "agetta", text: "yes. 9. sharp. Mika don't be late again", time: "9:41 PM", day: "Yesterday" },
      { id: "d8", senderId: "mika", text: "ONE time", time: "9:41 PM", day: "Yesterday" },
      { id: "d9", senderId: "utami", text: "did anyone see Agetta's post last night", time: "8:52 AM", day: "Today" },
      { id: "d10", senderId: "nora", text: "the \"unsent\" one? yeah...", time: "8:53 AM", day: "Today" },
      { id: "d11", senderId: "mika", text: "he never posts stuff like that", time: "8:53 AM", day: "Today" },
      { id: "d12", senderId: ME, text: "i'll ask him when he gets here, don't make it weird", time: "8:55 AM", day: "Today", status: "read" },
      { id: "d13", senderId: "utami", text: "us? weird? never 😇", time: "8:56 AM", day: "Today" },
      { id: "d14", senderId: "agetta", text: "i can see this chat, btw", time: "8:58 AM", day: "Today" },
    ],
    replies: [
      { senderId: "utami", text: "LMAOOO he's right here" },
      { senderId: "nora", text: "ok everyone act normal" },
      { senderId: "agetta", text: "9. sharp. don't forget the speaker" },
    ],
  },
  {
    id: "dm-agetta",
    name: "Mas Agettaaaaaa",
    avatarUrl: avatar("photo-1500648767791-00dcc994a43e"),
    isGroup: false,
    subtitle: "online",
    unread: 1,
    members: [{ id: "agetta", name: "Agetta", color: "#a55ccf" }],
    messages: [
      { id: "a1", senderId: "agetta", text: "did you get home okay?", time: "9:38 AM", day: "Today" },
      { id: "a2", senderId: ME, text: "yap yap, just got hereee", time: "9:40 AM", day: "Today", status: "read" },
      { id: "a3", senderId: "agetta", text: "good. text me tomorrow", time: "9:41 AM", day: "Today" },
    ],
    replies: [{ senderId: "agetta", text: "haha stop texting me so late" }],
  },
  {
    id: "dm-mama",
    name: "Mama",
    avatarUrl: avatar("photo-1544005313-94ddf0286df2"),
    isGroup: false,
    subtitle: "last seen today at 7:20 AM",
    unread: 0,
    members: [{ id: "mama", name: "Mama", color: "#1c9d7a" }],
    messages: [
      { id: "m1", senderId: "mama", text: "Sudah makan belum?", time: "6:30 PM", day: "Yesterday" },
      { id: "m2", senderId: ME, text: "udah ma 🍚", time: "6:41 PM", day: "Yesterday", status: "read" },
      { id: "m3", senderId: "mama", text: "Hati-hati ya besok", time: "6:42 PM", day: "Yesterday" },
    ],
    replies: [{ senderId: "mama", text: "Jangan lupa istirahat ya 🤍" }],
  },
  {
    id: "group-study",
    name: "Study Group XII",
    avatarUrl:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=160&h=160&fit=crop&auto=format&q=80",
    isGroup: true,
    unread: 3,
    members: [
      { id: "raka", name: "Raka", color: "#1f7aec" },
      { id: "dewi", name: "Dewi", color: "#e542a3" },
      { id: "bima", name: "Bima", color: "#d98a00" },
    ],
    messages: [
      { id: "s1", senderId: "raka", text: "pr matematika udah ada yang kerjain?", time: "7:02 AM", day: "Today" },
      { id: "s2", senderId: "dewi", text: "belum 😭 nomor 5 susah banget", time: "7:04 AM", day: "Today" },
      { id: "s3", senderId: "bima", text: "nanti kerjain bareng di kelas aja", time: "7:05 AM", day: "Today" },
    ],
    replies: [{ senderId: "raka", text: "oke, jam istirahat ya" }],
  },
];

// Each entry is one character's status. Add, remove or reorder slides freely:
// the ring around the avatar and the viewer's timeline both adapt to the count.
const STATUS_DATA: StatusEntry[] = [
  {
    id: "utami",
    name: "Utami",
    avatarUrl: avatar("photo-1438761681033-6461ffad8d80"),
    updatedAgo: "45 minutes ago",
    slides: [
      { imageUrl: statusPhoto("photo-1518837695005-2083093ee35b"), timeAgo: "45m", caption: "met up early, it's freezing" },
      { imageUrl: statusPhoto("photo-1470071459604-3b5ec3a7fe05"), timeAgo: "40m" },
    ],
  },
  {
    id: "agetta",
    name: "Agetta",
    avatarUrl: avatar("photo-1500648767791-00dcc994a43e"),
    updatedAgo: "1 hour ago",
    slides: [
      { imageUrl: statusPhoto("photo-1469474968028-56623f02e42e"), timeAgo: "1h", caption: "some things are better left unsent" },
      { imageUrl: statusPhoto("photo-1472214103451-9374bd1c798e"), timeAgo: "1h" },
      { imageUrl: statusPhoto("photo-1506744038136-46273834b3fb"), timeAgo: "58m" },
    ],
  },
  {
    id: "nora",
    name: "Nora",
    avatarUrl: avatar("photo-1494790108377-be9c29b29330"),
    updatedAgo: "2 hours ago",
    slides: [
      { imageUrl: statusPhoto("photo-1476514525535-07fb3b4ae5f1"), timeAgo: "2h", caption: "285 days left 🩷" },
      { imageUrl: statusPhoto("photo-1475924156734-496f6cac6ec1"), timeAgo: "2h" },
    ],
  },
  {
    id: "mika",
    name: "Mika",
    avatarUrl: avatar("photo-1517841905240-472988babdf9"),
    updatedAgo: "Today, 7:12 AM",
    slides: [
      { imageUrl: statusPhoto("photo-1501785888041-af3ef285b470"), timeAgo: "3h" },
      { imageUrl: statusPhoto("photo-1500530855697-b586d89ba3ee"), timeAgo: "3h", caption: "not late this time" },
    ],
  },
  {
    id: "mama",
    name: "Mama",
    avatarUrl: avatar("photo-1544005313-94ddf0286df2"),
    updatedAgo: "Yesterday, 9:30 PM",
    viewed: true,
    slides: [
      { imageUrl: statusPhoto("photo-1490750967868-88aa4486c946"), timeAgo: "14h", caption: "Selamat malam semua 🌸" },
    ],
  },
];

// ---- Shared constants and helpers ------------------------------------------

const NO_SCROLLBAR_CLASS = "[&::-webkit-scrollbar]:hidden";
const NO_SCROLLBAR_STYLE: CSSProperties = {
  scrollbarWidth: "none",
  msOverflowStyle: "none",
};

// Subtle doodle pattern for the chat wallpaper, built as an inline SVG tile
const WALLPAPER_TILE = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><g fill='none' stroke='#6b5d4a' stroke-opacity='0.1' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'><circle cx='24' cy='24' r='8'/><path d='M92 18v14M85 25h14'/><path d='M130 52l-9-9a5.5 5.5 0 018-8l1 1 1-1a5.5 5.5 0 018 8z'/><rect x='20' y='84' width='34' height='22' rx='9'/><path d='M30 106l-4 8 12-8'/><path d='M96 96l3.5 7.5 8 1-6 5.5 1.7 8-7.2-4.2-7.2 4.2 1.7-8-6-5.5 8-1z'/><path d='M132 100a12 12 0 1010 18 10 10 0 01-10-18z'/><path d='M60 144q6-8 12 0t12 0'/></g></svg>`;

const WALLPAPER_STYLE: CSSProperties = {
  backgroundColor: "#efeae2",
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(WALLPAPER_TILE)}")`,
  backgroundSize: "160px 160px",
};

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const firstName = (name: string) => name.split(" ")[0];

function getPreview(thread: WAThread) {
  const last = thread.messages[thread.messages.length - 1];
  if (!last) {
    return { text: "", time: "", outgoing: false, status: undefined as DeliveryStatus | undefined };
  }
  const outgoing = last.senderId === ME;
  const sender = thread.members.find((m) => m.id === last.senderId);
  const prefix = !outgoing && thread.isGroup && sender ? `${firstName(sender.name)}: ` : "";
  return {
    text: `${prefix}${last.text}`,
    time: last.day === "Today" ? last.time : last.day,
    outgoing,
    status: last.status,
  };
}

// ---- Icons (inline SVG) ------------------------------------------------------

function ChevronLeftIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 4.5 7.5 12 15 19.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronUpIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 15.5 12 8.5l7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CameraIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2.2l1.2-1.8A1.5 1.5 0 0 1 10.15 3.5h3.7a1.5 1.5 0 0 1 1.25.7L16.3 6h2.2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-9z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3.6" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function NewChatIcon({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" aria-hidden="true">
      <circle cx="15" cy="15" r="15" fill={WA_GREEN} />
      <path d="M15 8.5v13M8.5 15h13" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function PencilIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17l-1 3zM14.5 7.5l3 3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MenuDotsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5.5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="18.5" cy="12" r="1.8" />
    </svg>
  );
}

function SearchIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7.5" stroke="currentColor" strokeWidth="2.2" />
      <path d="m20.5 20.5-4.2-4.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 5l14 14M19 5 5 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function VideoIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.5" y="6" width="13" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="m15.5 10.5 5.2-3v9l-5.2-3" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function PhoneIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlusIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 4.5v15M4.5 12h15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function MicIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SendIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="white" aria-hidden="true">
      <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  );
}

function CheckIcon({ double, color }: { double: boolean; color: string }) {
  return (
    <svg
      width={double ? 17 : 12}
      height="11"
      viewBox={double ? "0 0 17 11" : "0 0 12 11"}
      fill="none"
      aria-hidden="true"
    >
      <path d="m1 5.8 3.3 3.3L10.5 1.8" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      {double && (
        <path d="m6.6 8.3.8.8L15.5 1.8" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function LockIcon({ size = 11 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" fill="currentColor" />
      <path d="M8 10.5v-3a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function UpdatesTabIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3.6 2.4" />
      <circle cx="12" cy="12" r="4.2" fill="currentColor" />
    </svg>
  );
}

function CommunitiesTabIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.2 20v-1.2a5.8 5.8 0 0 1 11.6 0V20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="4.8" cy="9.5" r="2.1" stroke="currentColor" strokeWidth="1.8" />
      <path d="M1.6 17.2A3.8 3.8 0 0 1 5 13.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="19.2" cy="9.5" r="2.1" stroke="currentColor" strokeWidth="1.8" />
      <path d="M22.4 17.2A3.8 3.8 0 0 0 19 13.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ChatsTabIcon({ size = 26, active = false }: { size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 11.5a8.5 8.5 0 0 1-12.4 7.55L3 21l1.95-5.6A8.5 8.5 0 1 1 21 11.5z"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SettingsTabIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ---- iOS keyboard ----------------------------------------------------------

const ROW_1 = ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"];
const ROW_2 = ["a", "s", "d", "f", "g", "h", "j", "k", "l"];
const ROW_3 = ["z", "x", "c", "v", "b", "n", "m"];
const NUM_ROW_1 = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
const NUM_ROW_2 = ["-", "/", ":", ";", "(", ")", "$", "&", "@", '"'];
const NUM_ROW_3 = [".", ",", "?", "!", "'"];

function KeyButton({
  label,
  onClick,
  wide = false,
  active = false,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly wide?: boolean;
  readonly active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "h-[42px] rounded-[6px] shadow text-[18px] font-normal select-none active:bg-neutral-300 transition-colors duration-100 flex items-center justify-center cursor-pointer",
        active ? "bg-white/70 text-[#007aff]" : "bg-white text-black",
        wide ? "w-[42px] text-[14px]" : "flex-1"
      )}
    >
      {label}
    </button>
  );
}

function Keyboard({
  onKey,
  onBackspace,
  onSend,
}: {
  readonly onKey: (char: string) => void;
  readonly onBackspace: () => void;
  readonly onSend: () => void;
}) {
  const [layer, setLayer] = useState<"letters" | "numbers">("letters");
  const [shiftOn, setShiftOn] = useState(false);

  const typeLetter = (letter: string) => {
    onKey(shiftOn ? letter.toUpperCase() : letter);
    if (shiftOn) setShiftOn(false);
  };

  const bottomRow = (layerLabel: string, onLayerToggle: () => void) => (
    <div className="flex gap-[6px] px-1">
      <KeyButton label={layerLabel} wide onClick={onLayerToggle} />
      <button
        onClick={() => onKey(" ")}
        aria-label="Space"
        className="flex-1 h-[42px] rounded-[6px] bg-white shadow select-none active:bg-neutral-300 transition-colors duration-100 cursor-pointer"
      />
      <button
        onClick={onSend}
        className="w-[76px] h-[42px] rounded-[6px] bg-white shadow text-[15px] font-medium select-none active:bg-neutral-300 transition-colors duration-100 cursor-pointer"
      >
        return
      </button>
    </div>
  );

  return (
    <motion.div
      key="keyboard"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 252, opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 38 }}
      className="overflow-hidden bg-[#d1d4da] border-t border-black/10"
    >
      <div className="h-[252px] px-1.5 pt-2 pb-6 flex flex-col gap-[6px]">
        {layer === "letters" ? (
          <>
            <div className="flex justify-center gap-[6px]">
              {ROW_1.map((k) => (
                <KeyButton key={k} label={shiftOn ? k.toUpperCase() : k} onClick={() => typeLetter(k)} />
              ))}
            </div>
            <div className="flex justify-center gap-[6px] px-4">
              {ROW_2.map((k) => (
                <KeyButton key={k} label={shiftOn ? k.toUpperCase() : k} onClick={() => typeLetter(k)} />
              ))}
            </div>
            <div className="flex justify-center gap-[6px]">
              <KeyButton label="⇧" wide active={shiftOn} onClick={() => setShiftOn((v) => !v)} />
              {ROW_3.map((k) => (
                <KeyButton key={k} label={shiftOn ? k.toUpperCase() : k} onClick={() => typeLetter(k)} />
              ))}
              <KeyButton label="⌫" wide onClick={onBackspace} />
            </div>
            {bottomRow("123", () => setLayer("numbers"))}
          </>
        ) : (
          <>
            <div className="flex justify-center gap-[6px]">
              {NUM_ROW_1.map((k) => (
                <KeyButton key={k} label={k} onClick={() => onKey(k)} />
              ))}
            </div>
            <div className="flex justify-center gap-[6px]">
              {NUM_ROW_2.map((k) => (
                <KeyButton key={k} label={k} onClick={() => onKey(k)} />
              ))}
            </div>
            <div className="flex justify-center gap-[6px] px-6">
              {NUM_ROW_3.map((k) => (
                <KeyButton key={k} label={k} onClick={() => onKey(k)} />
              ))}
              <KeyButton label="⌫" wide onClick={onBackspace} />
            </div>
            {bottomRow("ABC", () => setLayer("letters"))}
          </>
        )}
      </div>
    </motion.div>
  );
}

// ---- Bottom tab bar --------------------------------------------------------

type TabId = "updates" | "calls" | "communities" | "chats" | "settings";

function TabBar({
  activeTab,
  onSelect,
  totalUnread,
  hasUnviewedStatus,
}: {
  readonly activeTab: TabId;
  readonly onSelect: (tab: TabId) => void;
  readonly totalUnread: number;
  readonly hasUnviewedStatus: boolean;
}) {
  const tabClass =
    "relative flex-1 flex flex-col items-center gap-0.5 pt-2 active:scale-95 transition-all duration-100 cursor-pointer";
  const colorFor = (id: TabId) => (activeTab === id ? WA_DARK_GREEN : "#737373");
  const labelClass = (id: TabId) =>
    cn("text-[10px]", activeTab === id ? "font-semibold" : "font-medium");

  return (
    <nav className="flex items-start px-1 pb-6 border-t border-black/10 bg-white/95 backdrop-blur-xl">
      <button
        onClick={() => onSelect("updates")}
        className={tabClass}
        style={{ color: colorFor("updates") }}
        aria-label="Updates"
        aria-current={activeTab === "updates" ? "page" : undefined}
      >
        <span className="relative">
          <UpdatesTabIcon />
          {hasUnviewedStatus && (
            <span
              className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white"
              style={{ backgroundColor: WA_TEAL }}
            />
          )}
        </span>
        <span className={labelClass("updates")}>Updates</span>
      </button>

      <button
        onClick={() => onSelect("calls")}
        className={tabClass}
        style={{ color: colorFor("calls") }}
        aria-label="Calls"
        aria-current={activeTab === "calls" ? "page" : undefined}
      >
        <PhoneIcon size={26} />
        <span className={labelClass("calls")}>Calls</span>
      </button>

      <button
        onClick={() => onSelect("communities")}
        className={tabClass}
        style={{ color: colorFor("communities") }}
        aria-label="Communities"
        aria-current={activeTab === "communities" ? "page" : undefined}
      >
        <CommunitiesTabIcon />
        <span className={labelClass("communities")}>Communities</span>
      </button>

      <button
        onClick={() => onSelect("chats")}
        className={tabClass}
        style={{ color: colorFor("chats") }}
        aria-label="Chats"
        aria-current={activeTab === "chats" ? "page" : undefined}
      >
        <span className="relative">
          <ChatsTabIcon active={activeTab === "chats"} />
          {totalUnread > 0 && (
            <span className="absolute -top-1 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#ff3b30] text-white text-[10.5px] font-semibold flex items-center justify-center">
              {totalUnread}
            </span>
          )}
        </span>
        <span className={labelClass("chats")}>Chats</span>
      </button>

      <button
        onClick={() => onSelect("settings")}
        className={tabClass}
        style={{ color: colorFor("settings") }}
        aria-label="Settings"
        aria-current={activeTab === "settings" ? "page" : undefined}
      >
        <SettingsTabIcon />
        <span className={labelClass("settings")}>Settings</span>
      </button>
    </nav>
  );
}

// ---- Chats tab -------------------------------------------------------------

type ListFilter = "all" | "unread" | "groups";

const FILTERS: { id: ListFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "groups", label: "Groups" },
];

function ChatListScreen({
  threads,
  typing,
  onOpen,
  onHeaderPointerDown,
}: {
  readonly threads: WAThread[];
  readonly typing: { threadId: string; name: string } | null;
  readonly onOpen: (id: string) => void;
  readonly onHeaderPointerDown: (e: React.PointerEvent) => void;
}) {
  const [filter, setFilter] = useState<ListFilter>("all");

  const visible = threads.filter((t) => {
    if (filter === "unread") return t.unread > 0;
    if (filter === "groups") return t.isGroup;
    return true;
  });

  const headerButton = "active:scale-95 transition-all duration-100 cursor-pointer";

  return (
    <motion.div
      key="chats-tab"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className="absolute inset-0 bg-white flex flex-col"
    >
      <div
        onPointerDown={onHeaderPointerDown}
        style={{ touchAction: "none" }}
        className="pt-12 px-4 pb-1 bg-white"
      >
        <div className="flex items-center justify-between h-10">
          <button className={cn(headerButton, "text-[17px]")} style={{ color: WA_BLUE }}>
            Edit
          </button>
          <div className="flex items-center gap-4">
            <button aria-label="Camera" className={cn(headerButton, "text-[#262626]")}>
              <CameraIcon />
            </button>
            <button aria-label="New chat" className={headerButton}>
              <NewChatIcon />
            </button>
          </div>
        </div>
        <h1 className="text-[32px] font-bold tracking-tight text-black leading-tight mt-1">Chats</h1>
      </div>

      <div className={cn("flex-1 overflow-y-auto", NO_SCROLLBAR_CLASS)} style={NO_SCROLLBAR_STYLE}>
        <div className="px-4 pt-1 pb-2">
          <div className="flex items-center gap-1.5 bg-[#efeff0] rounded-[10px] px-3 h-9 text-neutral-500">
            <SearchIcon />
            <span className="text-[16px]">Search</span>
          </div>
        </div>

        <div className="flex gap-2 px-4 pb-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "px-3.5 h-8 rounded-full text-[14px] font-medium active:scale-95 transition-all duration-100 cursor-pointer",
                filter === f.id ? "bg-[#d9fdd3]" : "bg-[#efeff0] text-neutral-600"
              )}
              style={filter === f.id ? { color: WA_DARK_GREEN } : undefined}
            >
              {f.label}
            </button>
          ))}
        </div>

        {visible.length === 0 && (
          <div className="px-8 py-16 text-center text-[15px] text-neutral-500">
            No chats match this filter.
          </div>
        )}

        {visible.map((t) => {
          const preview = getPreview(t);
          const isTyping = typing?.threadId === t.id;
          const hasUnread = t.unread > 0;

          return (
            <button
              key={t.id}
              onClick={() => onOpen(t.id)}
              className="w-full flex items-center gap-3 pl-4 active:bg-neutral-100 transition-colors duration-100 text-left cursor-pointer"
            >
              <img
                src={t.avatarUrl}
                alt={t.name}
                className="w-[52px] h-[52px] rounded-full object-cover bg-neutral-200 shrink-0"
              />
              <div className="flex-1 min-w-0 py-3 pr-4 border-b border-black/5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[16.5px] font-semibold text-black truncate">{t.name}</span>
                  <span
                    className={cn("text-[13px] shrink-0", hasUnread ? "font-medium" : "text-neutral-500")}
                    style={hasUnread ? { color: WA_DARK_GREEN } : undefined}
                  >
                    {preview.time}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <div className="flex items-center gap-1 min-w-0">
                    {!isTyping && preview.outgoing && (
                      <span className="shrink-0">
                        <CheckIcon
                          double={preview.status !== "sent"}
                          color={preview.status === "read" ? READ_BLUE : SENT_GRAY}
                        />
                      </span>
                    )}
                    {isTyping ? (
                      <span className="text-[14.5px] truncate" style={{ color: WA_DARK_GREEN }}>
                        {t.isGroup ? `${typing?.name} is typing…` : "typing…"}
                      </span>
                    ) : (
                      <span className="text-[14.5px] text-neutral-500 truncate">{preview.text}</span>
                    )}
                  </div>
                  {hasUnread && (
                    <span
                      className="shrink-0 min-w-[21px] h-[21px] px-1.5 rounded-full text-white text-[12.5px] font-semibold flex items-center justify-center"
                      style={{ backgroundColor: WA_DARK_GREEN }}
                    >
                      {t.unread}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}

// ---- Updates (Status) tab ------------------------------------------------------

// Avatar wrapped in a ring that is split into one segment per status slide,
// teal while unseen and grey once viewed.
function StatusRing({
  avatarUrl,
  alt,
  segments,
  viewed,
  size = 58,
}: {
  readonly avatarUrl: string;
  readonly alt: string;
  readonly segments: number;
  readonly viewed: boolean;
  readonly size?: number;
}) {
  const stroke = 2.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const gap = segments > 1 ? 4 : 0;
  const dash = circumference / segments - gap;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={viewed ? "#c4c8cc" : WA_TEAL}
          strokeWidth={stroke}
          strokeDasharray={segments > 1 ? `${dash} ${gap}` : undefined}
        />
      </svg>
      <img
        src={avatarUrl}
        alt={alt}
        className="absolute rounded-full object-cover bg-neutral-200"
        style={{ inset: stroke + 3 }}
      />
    </div>
  );
}

function StatusRow({
  entry,
  viewed,
  onOpen,
}: {
  readonly entry: StatusEntry;
  readonly viewed: boolean;
  readonly onOpen: () => void;
}) {
  return (
    <button
      onClick={onOpen}
      className="w-full flex items-center gap-3 pl-4 active:bg-neutral-100 transition-colors duration-100 text-left cursor-pointer"
    >
      <StatusRing
        avatarUrl={entry.avatarUrl}
        alt={entry.name}
        segments={entry.slides.length}
        viewed={viewed}
      />
      <div className="flex-1 min-w-0 py-3 pr-4 border-b border-black/5">
        <div className="text-[16.5px] font-semibold text-black truncate">{entry.name}</div>
        <div className="text-[14px] text-neutral-500 truncate">{entry.updatedAgo}</div>
      </div>
    </button>
  );
}

function SectionLabel({ children }: { readonly children: string }) {
  return (
    <div className="px-4 pt-4 pb-1 text-[13px] font-semibold text-neutral-500">{children}</div>
  );
}

function StatusScreen({
  entries,
  viewedMap,
  onOpenStatus,
  onHeaderPointerDown,
}: {
  readonly entries: StatusEntry[];
  readonly viewedMap: Record<string, boolean>;
  readonly onOpenStatus: (entry: StatusEntry) => void;
  readonly onHeaderPointerDown: (e: React.PointerEvent) => void;
}) {
  const isViewed = (e: StatusEntry) => !!e.viewed || !!viewedMap[e.id];
  const recent = entries.filter((e) => !isViewed(e));
  const seen = entries.filter((e) => isViewed(e));

  const headerButton = "active:scale-95 transition-all duration-100 cursor-pointer";

  return (
    <motion.div
      key="updates-tab"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      className="absolute inset-0 bg-white flex flex-col"
    >
      <div
        onPointerDown={onHeaderPointerDown}
        style={{ touchAction: "none" }}
        className="pt-12 px-4 pb-1 bg-white"
      >
        <div className="flex items-center justify-between h-10">
          <button
            aria-label="Menu"
            className={cn(
              headerButton,
              "w-8 h-8 rounded-full bg-[#efeff0] flex items-center justify-center text-[#262626]"
            )}
          >
            <MenuDotsIcon />
          </button>
          <div className="flex items-center gap-4">
            <button aria-label="Camera" className={cn(headerButton, "text-[#262626]")}>
              <CameraIcon />
            </button>
            <button aria-label="New status" className={headerButton}>
              <NewChatIcon />
            </button>
          </div>
        </div>
        <h1 className="text-[32px] font-bold tracking-tight text-black leading-tight mt-1">Updates</h1>
      </div>

      <div className={cn("flex-1 overflow-y-auto", NO_SCROLLBAR_CLASS)} style={NO_SCROLLBAR_STYLE}>
        <div className="px-4 pt-1 pb-2">
          <div className="flex items-center gap-1.5 bg-[#efeff0] rounded-[10px] px-3 h-9 text-neutral-500">
            <SearchIcon />
            <span className="text-[16px]">Search</span>
          </div>
        </div>

        <h2 className="px-4 pt-2 pb-1 text-[22px] font-bold tracking-tight text-black">Status</h2>

        {/* My status */}
        <div className="flex items-center gap-3 pl-4 pr-4 py-2">
          <button
            aria-label="Add status update"
            className="relative shrink-0 active:scale-95 transition-all duration-100 cursor-pointer"
          >
            <img
              src={MY_AVATAR_URL}
              alt="My status"
              className="w-[58px] h-[58px] rounded-full object-cover bg-neutral-200"
            />
            <span
              className="absolute -bottom-0.5 -right-0.5 w-[22px] h-[22px] rounded-full border-2 border-white flex items-center justify-center text-white"
              style={{ backgroundColor: WA_TEAL }}
            >
              <PlusIcon size={14} />
            </span>
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-[16.5px] font-semibold text-black">My status</div>
            <div className="text-[14px] text-neutral-500">Tap to add status update</div>
          </div>
          <button
            aria-label="Take a photo"
            className="w-9 h-9 rounded-full bg-[#efeff0] flex items-center justify-center text-[#262626] active:scale-95 transition-all duration-100 cursor-pointer"
          >
            <CameraIcon size={20} />
          </button>
          <button
            aria-label="Write a text status"
            className="w-9 h-9 rounded-full bg-[#efeff0] flex items-center justify-center text-[#262626] active:scale-95 transition-all duration-100 cursor-pointer"
          >
            <PencilIcon />
          </button>
        </div>

        {recent.length > 0 && <SectionLabel>Recent updates</SectionLabel>}
        {recent.map((e) => (
          <StatusRow key={e.id} entry={e} viewed={false} onOpen={() => onOpenStatus(e)} />
        ))}

        {seen.length > 0 && <SectionLabel>Viewed updates</SectionLabel>}
        {seen.map((e) => (
          <StatusRow key={e.id} entry={e} viewed onOpen={() => onOpenStatus(e)} />
        ))}

        <div className="h-4" />
      </div>
    </motion.div>
  );
}

// ---- Full-screen status viewer ----------------------------------------------------
// Full-bleed portrait image, segmented timeline, header with close button and
// tap zones (left = back, right = forward). Slides advance on their own after
// STATUS_DURATION_SECONDS, and the last slide closes the viewer.

const STATUS_DURATION_SECONDS = 5;
const PROGRESS_TICK_MS = 50;

function StatusViewer({
  entry,
  slideIndex,
  onSlideChange,
  onClose,
}: {
  readonly entry: StatusEntry;
  readonly slideIndex: number;
  readonly onSlideChange: (index: number) => void;
  readonly onClose: () => void;
}) {
  const slide = entry.slides[slideIndex];
  const [progress, setProgress] = useState(0); // 0..1 for the current slide
  const isLastSlide = slideIndex >= entry.slides.length - 1;

  const goNext = () => {
    if (isLastSlide) onClose();
    else onSlideChange(slideIndex + 1);
  };

  const goPrev = () => {
    if (slideIndex > 0) onSlideChange(slideIndex - 1);
    else setProgress(0); // already on the first slide: restart it
  };

  // The progress effect below must always call the latest goNext
  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;

  useEffect(() => {
    setProgress(0);
  }, [entry.id, slideIndex]);

  useEffect(() => {
    const id = setInterval(() => {
      setProgress((p) => Math.min(1, p + PROGRESS_TICK_MS / (STATUS_DURATION_SECONDS * 1000)));
    }, PROGRESS_TICK_MS);
    return () => clearInterval(id);
  }, [entry.id, slideIndex]);

  useEffect(() => {
    if (progress >= 1) goNextRef.current();
  }, [progress]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 100 || info.velocity.y > 600) onClose();
  };

  if (!slide) return null;

  return (
    <motion.div
      key={`status-${entry.id}`}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.2 }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0.15}
      onDragEnd={handleDragEnd}
      className="absolute inset-0 z-40 bg-black overflow-hidden"
    >
      <img
        key={slide.imageUrl}
        src={slide.imageUrl}
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover select-none"
      />

      {/* Legibility gradients behind the top bar and the caption */}
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/65 to-transparent pointer-events-none" />

      <StatusBar />

      {/* Tap zones sit between the top bar and the bottom area so they never
          cover the close button */}
      <div className="absolute inset-x-0 top-[120px] bottom-[96px] z-10 flex">
        <button
          onClick={goPrev}
          aria-label="Previous status"
          className="w-1/3 h-full cursor-pointer"
        />
        <button
          onClick={goNext}
          aria-label={isLastSlide ? "Close status" : "Next status"}
          className="flex-1 h-full cursor-pointer"
        />
      </div>

      {/* Top: segmented timeline + header */}
      <div className="absolute inset-x-0 top-0 z-20 pt-12">
        <div className="px-2 flex gap-1">
          {entry.slides.map((s, i) => {
            let fill = 0;
            if (i < slideIndex) fill = 1;
            else if (i === slideIndex) fill = progress;
            return (
              <div
                key={s.imageUrl}
                className="flex-1 h-[2.5px] rounded-full bg-white/35 overflow-hidden"
              >
                <div className="h-full bg-white" style={{ width: `${fill * 100}%` }} />
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 px-3 pt-3">
          <img
            src={entry.avatarUrl}
            alt={entry.name}
            className="w-9 h-9 rounded-full object-cover bg-neutral-800"
          />
          <div className="flex flex-col leading-tight">
            <span className="text-white text-[15px] font-semibold">{entry.name}</span>
            <span className="text-white/75 text-[12.5px]">{slide.timeAgo}</span>
          </div>
          <div className="flex-1" />
          <button
            onClick={onClose}
            aria-label="Close status"
            className="text-white p-1.5 active:scale-95 transition-all duration-100 cursor-pointer"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      {/* Bottom: caption and reply hint */}
      <div className="absolute inset-x-0 bottom-0 z-20 pb-7 px-6 flex flex-col items-center gap-3">
        {slide.caption && (
          <p className="text-white text-[16px] text-center leading-snug drop-shadow">
            {slide.caption}
          </p>
        )}
        <button className="flex flex-col items-center text-white/90 active:scale-95 transition-all duration-100 cursor-pointer">
          <ChevronUpIcon />
          <span className="text-[13px] font-medium">Reply</span>
        </button>
      </div>
    </motion.div>
  );
}

// ---- Chat room -------------------------------------------------------------

function DayChip({ label }: { readonly label: string }) {
  return (
    <div className="flex justify-center my-2.5">
      <span className="px-3 py-1 rounded-lg bg-white/90 shadow-sm text-[11.5px] font-medium text-neutral-500 tracking-wide uppercase">
        {label}
      </span>
    </div>
  );
}

function MessageBubble({
  message,
  isOutgoing,
  isFirstInRun,
  senderName,
  senderColor,
}: {
  readonly message: WAMessage;
  readonly isOutgoing: boolean;
  readonly isFirstInRun: boolean;
  readonly senderName?: string;
  readonly senderColor?: string;
}) {
  const status = message.status ?? "sent";

  return (
    <div className={cn("flex", isOutgoing ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "relative max-w-[80%] px-2.5 pt-1.5 pb-1.5 rounded-[10px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]",
          isOutgoing ? "bg-[#d9fdd3]" : "bg-white",
          isFirstInRun && (isOutgoing ? "rounded-tr-[3px]" : "rounded-tl-[3px]")
        )}
      >
        {senderName && (
          <div className="text-[13px] font-bold leading-tight mb-0.5" style={{ color: senderColor }}>
            {senderName}
          </div>
        )}
        <span className="text-[15.5px] leading-[20px] text-black whitespace-pre-wrap break-words">
          {message.text}
        </span>
        {/* Invisible spacer reserves room so the absolute time never overlaps the text */}
        <span
          className={cn("inline-block h-px", isOutgoing ? "w-[80px]" : "w-[58px]")}
          aria-hidden="true"
        />
        <span className="absolute bottom-1 right-2 flex items-center gap-1 text-[11px] leading-none text-neutral-500">
          {message.time}
          {isOutgoing && (
            <CheckIcon
              double={status !== "sent"}
              color={status === "read" ? READ_BLUE : SENT_GRAY}
            />
          )}
        </span>
      </div>
    </div>
  );
}

function ChatRoomScreen({
  thread,
  typingName,
  draft,
  setDraft,
  onSend,
  onBack,
  keyboardOpen,
  setKeyboardOpen,
}: {
  readonly thread: WAThread;
  readonly typingName: string | null;
  readonly draft: string;
  readonly setDraft: (value: string) => void;
  readonly onSend: () => void;
  readonly onBack: () => void;
  readonly keyboardOpen: boolean;
  readonly setKeyboardOpen: (open: boolean) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view when messages arrive, the keyboard
  // resizes the timeline, or the typing state changes.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread.messages.length, keyboardOpen, typingName]);

  const memberNames = thread.members.map((m) => firstName(m.name)).join(", ");
  const defaultSubtitle = thread.isGroup ? `${memberNames}, You` : "online";
  let subtitle = thread.subtitle ?? defaultSubtitle;
  if (typingName) subtitle = thread.isGroup ? `${typingName} is typing…` : "typing…";

  const headerButton =
    "text-[#262626] active:scale-95 transition-all duration-100 cursor-pointer";

  return (
    <motion.div
      key="wa-chat"
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.08}
      onDragEnd={(_, info) => {
        if (info.offset.x > 100 || info.velocity.x > 600) onBack();
      }}
      initial={{ x: "100%" }}
      animate={{ x: 0, transition: { type: "spring", stiffness: 380, damping: 38 } }}
      exit={{ x: "100%", transition: { duration: 0.26 } }}
      className="absolute inset-0 z-20 bg-white flex flex-col"
    >
      <StatusBar dark />

      {/* Header */}
      <div className="flex items-center gap-1 pt-12 pb-2 pl-1 pr-3 bg-white border-b border-black/10">
        <button
          onClick={onBack}
          aria-label="Back to chats"
          className="p-1 active:scale-95 transition-all duration-100 cursor-pointer"
          style={{ color: WA_BLUE }}
        >
          <ChevronLeftIcon />
        </button>

        <button className="flex items-center gap-2.5 flex-1 min-w-0 text-left active:opacity-70 transition-opacity duration-100 cursor-pointer">
          <img
            src={thread.avatarUrl}
            alt={thread.name}
            className="w-9 h-9 rounded-full object-cover bg-neutral-200 shrink-0"
          />
          <div className="flex flex-col min-w-0 leading-tight">
            <span className="text-[16.5px] font-semibold text-black truncate">{thread.name}</span>
            <span
              className={cn("text-[12px] truncate", !typingName && "text-neutral-500")}
              style={typingName ? { color: WA_DARK_GREEN } : undefined}
            >
              {subtitle}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-4 pl-2">
          <button aria-label="Video call" className={headerButton}>
            <VideoIcon />
          </button>
          <button aria-label="Voice call" className={headerButton}>
            <PhoneIcon size={23} />
          </button>
        </div>
      </div>

      {/* Timeline */}
      <div
        ref={scrollRef}
        onClick={() => keyboardOpen && setKeyboardOpen(false)}
        className={cn("flex-1 min-h-0 overflow-y-auto px-3 py-2 bg-[#efeae2]", NO_SCROLLBAR_CLASS)}
        style={{ ...WALLPAPER_STYLE, ...NO_SCROLLBAR_STYLE }}
      >
        <div className="flex justify-center mb-2">
          <span className="flex items-center gap-1.5 max-w-[88%] px-3 py-1.5 rounded-lg bg-[#fff5c4] text-[11.5px] leading-snug text-[#54656f] text-center shadow-sm">
            <LockIcon />
            Messages and calls are end-to-end encrypted. Only people in this chat can read them.
          </span>
        </div>

        {thread.messages.map((m, i) => {
          const prev = thread.messages[i - 1];
          const showDivider = !prev || prev.day !== m.day;
          const isOutgoing = m.senderId === ME;
          const isFirstInRun = showDivider || !prev || prev.senderId !== m.senderId;
          const member = thread.members.find((x) => x.id === m.senderId);
          const showSender = thread.isGroup && !isOutgoing && isFirstInRun;

          return (
            <div key={m.id}>
              {showDivider && <DayChip label={m.day} />}
              <div className={isFirstInRun && !showDivider ? "mt-2" : "mt-[3px]"}>
                <MessageBubble
                  message={m}
                  isOutgoing={isOutgoing}
                  isFirstInRun={isFirstInRun}
                  senderName={showSender ? member?.name : undefined}
                  senderColor={member?.color}
                />
              </div>
            </div>
          );
        })}
        <div className="h-1" />
      </div>

      {/* Input strip */}
      <div
        className={cn(
          "flex items-end gap-1.5 px-2 pt-2 bg-white border-t border-black/10",
          keyboardOpen ? "pb-2" : "pb-6"
        )}
      >
        <button
          aria-label="Attach"
          className="p-1.5 active:scale-95 transition-all duration-100 cursor-pointer"
          style={{ color: WA_BLUE }}
        >
          <PlusIcon />
        </button>

        <button
          onClick={() => setKeyboardOpen(true)}
          aria-label="Message"
          className="flex-1 min-h-[36px] max-h-24 overflow-hidden flex items-center rounded-[18px] border border-black/15 bg-white px-3.5 py-1.5 text-left cursor-text"
        >
          {!draft && keyboardOpen && (
            <motion.span
              className="inline-block w-[2px] h-[18px] bg-[#007aff] mr-0.5"
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
          )}
          {draft ? (
            <span className="text-[16px] leading-[20px] text-black break-words">
              {draft}
              {keyboardOpen && (
                <motion.span
                  className="inline-block w-[2px] h-[18px] bg-[#007aff] align-middle ml-px"
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                />
              )}
            </span>
          ) : (
            <span className="text-[16px] text-neutral-400">Message</span>
          )}
        </button>

        {draft.trim().length > 0 ? (
          <button
            onClick={onSend}
            aria-label="Send"
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-95 transition-all duration-100 cursor-pointer"
            style={{ backgroundColor: WA_GREEN }}
          >
            <SendIcon />
          </button>
        ) : (
          <div className="flex items-center gap-0.5 text-[#262626]">
            <button
              aria-label="Camera"
              className="p-1.5 active:scale-95 transition-all duration-100 cursor-pointer"
            >
              <CameraIcon />
            </button>
            <button
              aria-label="Voice message"
              className="p-1.5 active:scale-95 transition-all duration-100 cursor-pointer"
            >
              <MicIcon />
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {keyboardOpen && (
          <Keyboard
            onKey={(char) => setDraft(draft + char)}
            onBackspace={() => setDraft(draft.slice(0, -1))}
            onSend={onSend}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ---- Root component --------------------------------------------------------

export default function WhatsAppApp() {
  const closeApp = usePhoneStore((s) => s.closeApp);

  const [tab, setTab] = useState<TabId>("chats");
  const [threads, setThreads] = useState<WAThread[]>(CHAT_DATA);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [typing, setTyping] = useState<{ threadId: string; name: string } | null>(null);

  // Status viewer state: which character's status is open (null = closed)
  // and which of their slides is showing
  const [viewedStatuses, setViewedStatuses] = useState<Record<string, boolean>>({});
  const [activeStatus, setActiveStatus] = useState<StatusEntry | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const activeChatRef = useRef<string | null>(null);
  const replyCursor = useRef<Record<string, number>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dragControls = useDragControls();

  useEffect(() => {
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const activeThread = threads.find((t) => t.id === activeId) ?? null;
  const totalUnread = threads.reduce((sum, t) => sum + t.unread, 0);
  const hasUnviewedStatus = STATUS_DATA.some((s) => !s.viewed && !viewedStatuses[s.id]);

  const openThread = (id: string) => {
    activeChatRef.current = id;
    setActiveId(id);
    setKeyboardOpen(false);
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)));
  };

  const backToList = () => {
    activeChatRef.current = null;
    setActiveId(null);
    setKeyboardOpen(false);
  };

  const openStatus = (entry: StatusEntry) => {
    setActiveSlideIndex(0);
    setActiveStatus(entry);
    setViewedStatuses((prev) => ({ ...prev, [entry.id]: true }));
  };

  const closeStatus = () => setActiveStatus(null);

  // Adds a message to a thread and moves that thread to the top of the list,
  // like the real app does when a conversation gets new activity.
  const appendMessage = (threadId: string, message: WAMessage, countAsUnread: boolean) => {
    setThreads((prev) => {
      const target = prev.find((t) => t.id === threadId);
      if (!target) return prev;
      const updated: WAThread = {
        ...target,
        messages: [...target.messages, message],
        unread: countAsUnread ? target.unread + 1 : target.unread,
      };
      return [updated, ...prev.filter((t) => t.id !== threadId)];
    });
  };

  const setMessageStatus = (threadId: string, messageId: string, status: DeliveryStatus) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, messages: t.messages.map((m) => (m.id === messageId ? { ...m, status } : m)) }
          : t
      )
    );
  };

  const sendMessage = () => {
    const text = draft.trim();
    if (!text || !activeId) return;

    const threadId = activeId;
    const thread = threads.find((t) => t.id === threadId);
    const messageId = `${threadId}-${Date.now()}`;

    appendMessage(
      threadId,
      { id: messageId, senderId: ME, text, time: nowTime(), day: "Today", status: "sent" },
      false
    );
    setDraft("");

    // The single check becomes a double check, then turns blue
    schedule(() => setMessageStatus(threadId, messageId, "delivered"), 500);
    schedule(() => setMessageStatus(threadId, messageId, "read"), 1400);

    // Canned reply from the thread's `replies` list: typing indicator first,
    // then the message itself. If the reader has left the chat by then, the
    // reply counts as unread.
    const cursor = replyCursor.current[threadId] ?? 0;
    const reply = thread?.replies?.[cursor];
    if (thread && reply) {
      replyCursor.current[threadId] = cursor + 1;
      const replier = thread.members.find((m) => m.id === reply.senderId);
      const replierName = replier ? firstName(replier.name) : thread.name;

      schedule(() => setTyping({ threadId, name: replierName }), 1700);
      schedule(() => {
        setTyping(null);
        appendMessage(
          threadId,
          {
            id: `${threadId}-reply-${Date.now()}`,
            senderId: reply.senderId,
            text: reply.text,
            time: nowTime(),
            day: "Today",
          },
          activeChatRef.current !== threadId
        );
      }, 3400);
    }
  };

  // Swipe-down-to-close is bound to each tab's header only, so it never
  // fights the lists' own vertical scrolling.
  const handleShellDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 110 || info.velocity.y > 600) closeApp();
  };

  const startHeaderDrag = (e: React.PointerEvent) => dragControls.start(e);

  return (
    <div className="absolute inset-0 bg-white overflow-hidden">
      {/* Main shell: status bar, the active tab, and the shared tab bar */}
      <motion.div
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.12}
        onDragEnd={handleShellDragEnd}
        className="absolute inset-0 z-10 bg-white flex flex-col"
      >
        <StatusBar dark />

        <div className="relative flex-1 min-h-0">
          <AnimatePresence mode="wait" initial={false}>
            {tab === "updates" ? (
              <StatusScreen
                key="updates"
                entries={STATUS_DATA}
                viewedMap={viewedStatuses}
                onOpenStatus={openStatus}
                onHeaderPointerDown={startHeaderDrag}
              />
            ) : (
              <ChatListScreen
                key="chats"
                threads={threads}
                typing={typing}
                onOpen={openThread}
                onHeaderPointerDown={startHeaderDrag}
              />
            )}
          </AnimatePresence>
        </div>

        <TabBar
          activeTab={tab === "updates" ? "updates" : "chats"}
          onSelect={(next) => {
            if (next === "updates" || next === "chats") setTab(next);
          }}
          totalUnread={totalUnread}
          hasUnviewedStatus={hasUnviewedStatus}
        />
      </motion.div>

      <AnimatePresence>
        {activeThread && (
          <ChatRoomScreen
            key={activeThread.id}
            thread={activeThread}
            typingName={typing?.threadId === activeThread.id ? typing.name : null}
            draft={draft}
            setDraft={setDraft}
            onSend={sendMessage}
            onBack={backToList}
            keyboardOpen={keyboardOpen}
            setKeyboardOpen={setKeyboardOpen}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeStatus && (
          <StatusViewer
            key={activeStatus.id}
            entry={activeStatus}
            slideIndex={activeSlideIndex}
            onSlideChange={setActiveSlideIndex}
            onClose={closeStatus}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
