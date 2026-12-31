// components/apps/Notes.tsx
'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

type FolderId = 'all' | 'notes' | 'deleted';
type ViewTier = 'folders' | 'list' | 'detail';

interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

interface NoteAttachment {
  src: string;
  alt: string;
  caption?: string;
}

interface NoteEntry {
  id: string;
  title: string;
  preview: string;
  updatedAt: string;
  fullDateLabel: string;
  section: 'pinned' | 'today' | 'previous';
  folder: 'notes' | 'deleted';
  authorAvatar?: string;
  attachment?: NoteAttachment;
  isLocked?: boolean;
  passcode?: string;
  lockHint?: string;
  bodyParagraphs: string[];
  checklist?: ChecklistItem[];
}

const NOTES_DATA: NoteEntry[] = [
  {
    id: 'note-secret-1231',
    title: 'do not open',
    preview: 'Locked Note',
    updatedAt: '11:19 PM',
    fullDateLabel: 'December 31, 2026 at 11:19 PM',
    section: 'pinned',
    folder: 'notes',
    authorAvatar: '/avatars/ruhesa.jpeg',
    isLocked: true,
    passcode: '1231',
    lockHint: 'Hint: the countdown date we swore we would not reopen (MMDD)',
    attachment: {
      src: '/images/countdown.png',
      alt: 'Countdown reference image',
      caption: 'Saved before the group call dropped',
    },
    bodyParagraphs: [
      'If you somehow got past this, close the app. Seriously.',
      'I never told Agetta I kept the raw camera roll from the studio night. When Utami asked who moved the October folder, Andika took the heat for the sync error and Zavanya stayed quiet.',
      'If midnight hits before I explain what happened, I am archiving the thread and leaving the drive on Agetta’s desk.',
    ],
  },
  {
    id: 'note-unsent-apology',
    title: 'unsent — to Agetta',
    preview: 'Hey, I know you said you did not want a long paragraph...',
    updatedAt: '10:42 PM',
    fullDateLabel: 'December 31, 2026 at 10:42 PM',
    section: 'pinned',
    folder: 'notes',
    authorAvatar: '/avatars/agetta.jpeg',
    bodyParagraphs: [
      'Hey, I know you said you did not want a long paragraph after last night, so I am typing this here instead of sending it.',
      'I was not trying to dodge your call. I saw Utami’s message first and froze. Every time I try to explain why I went quiet, it sounds like an excuse even to me.',
      'You and Andika did not deserve to be left guessing. Maybe I will actually hit send after midnight.',
    ],
  },
  {
    id: 'note-before-midnight',
    title: 'Before Midnight (Dec 31)',
    preview: 'Charge power bank to 100%, return Utami’s hoodie...',
    updatedAt: '9:15 PM',
    fullDateLabel: 'December 31, 2026 at 9:15 PM',
    section: 'today',
    folder: 'notes',
    authorAvatar: '/avatars/utami.jpeg',
    attachment: {
      src: '/images/page2-friends.jpeg',
      alt: 'Friends photo',
      caption: 'Rooftop crew checklist',
    },
    bodyParagraphs: [
      'Quick checks before the group meets up:',
    ],
    checklist: [
      { id: 'c1', text: 'Charge power bank to 100%', checked: true },
      { id: 'c2', text: 'Return Utami’s gray hoodie', checked: false },
      { id: 'c3', text: 'Confirm Andika’s ride ETA', checked: true },
      { id: 'c4', text: 'Check Zavanya’s voice note draft', checked: false },
    ],
  },
  {
    id: 'note-late-rant',
    title: '3am thoughts (ignore)',
    preview: 'Why does everyone in the group chat act like nothing changed...',
    updatedAt: 'Yesterday',
    fullDateLabel: 'December 30, 2026 at 3:08 AM',
    section: 'previous',
    folder: 'notes',
    authorAvatar: '/avatars/zavanya.jpeg',
    bodyParagraphs: [
      'Why does everyone in the group chat act like nothing changed? Five minutes ago we were arguing over a timestamp, and now we are trading photos like it is fine.',
      'I just want one normal night where nobody has to decode a caption.',
    ],
  },
  {
    id: 'note-deleted-draft',
    title: 'old caption draft',
    preview: 'some people only remember you when the signal drops.',
    updatedAt: 'Dec 18',
    fullDateLabel: 'December 18, 2026 at 9:15 PM',
    section: 'previous',
    folder: 'deleted',
    authorAvatar: '/avatars/andika.jpeg',
    bodyParagraphs: [
      'some people only remember you when the signal drops.',
      '(Moved to Recently Deleted so Utami would not ask who it was about.)',
    ],
  },
];

const ChevronLeftIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const ChevronRightIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M9 18l6-6-6-6" />
  </svg>
);

const FolderIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
  </svg>
);

const TrashIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3 6h18" />
    <path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);

const LockIcon = ({ className = 'w-3.5 h-3.5', filled = false }: { className?: string; filled?: boolean }) => (
  <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" fill="none" />
  </svg>
);

const ShareIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3v12" />
    <path d="M8 7l4-4 4 4" />
    <path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" />
  </svg>
);

const ComposeIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M11 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-5" />
    <path d="M18.5 2.5a2.121 2.121 0 113 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const SearchIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

const ChecklistCircleIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.3 2.3 4.7-5.3" />
  </svg>
);

const CheckmarkIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

const BackspaceIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 6H9l-6 6 6 6h12a2 2 0 002-2V8a2 2 0 00-2-2z" />
    <path d="M12 9l6 6M18 9l-6 6" />
  </svg>
);

const slideTransition = {
  type: 'spring',
  stiffness: 360,
  damping: 36,
  mass: 0.9,
} as const;

const scrollbarHideClass =
  'overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

interface NotesProps {
  onClose?: () => void;
}

export default function Notes({ onClose }: NotesProps) {
  const [view, setView] = useState<ViewTier>('list');
  const [activeFolder, setActiveFolder] = useState<FolderId>('notes');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [checklistState, setChecklistState] = useState<Record<string, Record<string, boolean>>>(() => {
    const initial: Record<string, Record<string, boolean>> = {};
    NOTES_DATA.forEach((note) => {
      if (note.checklist) {
        initial[note.id] = {};
        note.checklist.forEach((item) => {
          initial[note.id][item.id] = item.checked;
        });
      }
    });
    return initial;
  });

  const [unlockedIds, setUnlockedIds] = useState<Record<string, boolean>>({});
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [enteredCode, setEnteredCode] = useState('');
  const [passcodeError, setPasscodeError] = useState(false);
  const [shareToast, setShareToast] = useState(false);

  const counts = useMemo(() => {
    const notesCount = NOTES_DATA.filter((n) => n.folder === 'notes').length;
    const deletedCount = NOTES_DATA.filter((n) => n.folder === 'deleted').length;
    return {
      all: notesCount + deletedCount,
      notes: notesCount,
      deleted: deletedCount,
    };
  }, []);

  const folderTitle = useMemo(() => {
    if (activeFolder === 'all') return 'All iCloud';
    if (activeFolder === 'deleted') return 'Recently Deleted';
    return 'Notes';
  }, [activeFolder]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return NOTES_DATA.filter((note) => {
      const inFolder = activeFolder === 'all' ? true : note.folder === activeFolder;
      if (!inFolder) return false;
      if (!q) return true;
      const bodyText =
        note.isLocked && !unlockedIds[note.id]
          ? note.title
          : `${note.title} ${note.preview} ${note.bodyParagraphs.join(' ')}`;
      return bodyText.toLowerCase().includes(q);
    });
  }, [activeFolder, searchQuery, unlockedIds]);

  const pinnedNotes = useMemo(
    () => filteredNotes.filter((n) => n.section === 'pinned'),
    [filteredNotes]
  );
  const todayNotes = useMemo(
    () => filteredNotes.filter((n) => n.section === 'today'),
    [filteredNotes]
  );
  const previousNotes = useMemo(
    () => filteredNotes.filter((n) => n.section === 'previous'),
    [filteredNotes]
  );

  const selectedNote = useMemo(
    () => NOTES_DATA.find((n) => n.id === selectedNoteId) ?? null,
    [selectedNoteId]
  );

  const isSelectedLocked =
    Boolean(selectedNote?.isLocked) && selectedNote !== null && !unlockedIds[selectedNote.id];

  const handleOpenNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    setShowPasscodeModal(false);
    setEnteredCode('');
    setPasscodeError(false);
    setView('detail');
  };

  const handleToggleChecklist = (noteId: string, itemId: string) => {
    setChecklistState((prev) => ({
      ...prev,
      [noteId]: {
        ...(prev[noteId] || {}),
        [itemId]: !prev[noteId]?.[itemId],
      },
    }));
  };

  const handleDigitPress = (digit: string) => {
    if (!selectedNote || enteredCode.length >= 4) return;
    const nextCode = enteredCode + digit;
    setEnteredCode(nextCode);
    setPasscodeError(false);

    if (nextCode.length === 4) {
      if (nextCode === selectedNote.passcode) {
        setTimeout(() => {
          setUnlockedIds((prev) => ({ ...prev, [selectedNote.id]: true }));
          setShowPasscodeModal(false);
          setEnteredCode('');
        }, 120);
      } else {
        setPasscodeError(true);
        setTimeout(() => {
          setEnteredCode('');
        }, 380);
      }
    }
  };

  const handleBackspace = () => {
    setEnteredCode((prev) => prev.slice(0, -1));
    setPasscodeError(false);
  };

  const handleShareClick = () => {
    setShareToast(true);
    setTimeout(() => setShareToast(false), 1600);
  };

  const renderNoteRow = (note: NoteEntry, index: number, total: number) => {
    const isLocked = Boolean(note.isLocked) && !unlockedIds[note.id];
    const showDivider = index < total - 1;
    return (
      <button
        key={note.id}
        type="button"
        onClick={() => handleOpenNote(note.id)}
        className="w-full text-left px-4 py-3 bg-white active:bg-[#e5e5ea] active:scale-[0.99] transition-all duration-150"
      >
        <div className={showDivider ? 'pb-3 -mb-3 border-b border-[#e5e5ea]' : ''}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {note.authorAvatar && (
                <img
                  src={note.authorAvatar}
                  alt=""
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                />
              )}
              <span className="text-[15px] font-semibold text-[#1c1c1e] truncate">
                {note.title}
              </span>
            </div>
            {note.isLocked && (
              <LockIcon
                className={`w-3.5 h-3.5 shrink-0 ${isLocked ? 'text-[#8e8e93]' : 'text-[#d99b00]'
                  }`}
              />
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[13px] text-[#8e8e93]">
            <span className="shrink-0 tabular-nums">{note.updatedAt}</span>
            <span className="truncate">
              {isLocked ? 'Locked Note' : note.preview}
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="relative w-full h-full bg-[#f2f2f7] text-[#1c1c1e] overflow-hidden select-none flex flex-col font-sans">
      <AnimatePresence mode="popLayout" initial={false}>
        {view === 'folders' && (
          <motion.div
            key="folders-view"
            initial={{ x: '-30%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-30%', opacity: 0.8 }}
            transition={slideTransition}
            className="absolute inset-0 flex flex-col bg-[#f2f2f7]"
          >
            <div className="flex items-center justify-between px-4 pt-3 pb-1">
              <div className="w-10">
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-[15px] font-medium text-[#d99b00] active:opacity-60"
                  >
                    Home
                  </button>
                )}
              </div>
              <span className="text-[15px] font-medium text-[#d99b00] opacity-90">Edit</span>
            </div>

            <div className={`flex-1 px-4 pb-20 ${scrollbarHideClass}`}>
              <h1 className="text-[32px] font-bold tracking-tight text-[#1c1c1e] mt-1 mb-4">
                Folders
              </h1>

              <div className="mb-2 px-1 text-[15px] font-semibold text-[#1c1c1e]">
                iCloud
              </div>

              <div className="bg-white rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                {[
                  { id: 'all' as FolderId, label: 'All iCloud', count: counts.all, icon: 'folder' },
                  { id: 'notes' as FolderId, label: 'Notes', count: counts.notes, icon: 'folder' },
                  { id: 'deleted' as FolderId, label: 'Recently Deleted', count: counts.deleted, icon: 'trash' },
                ].map((row, idx, arr) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => {
                      setActiveFolder(row.id);
                      setSearchQuery('');
                      setView('list');
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 active:bg-[#e5e5ea] active:scale-[0.99] transition-all"
                  >
                    <div className="flex items-center gap-3">
                      {row.icon === 'trash' ? (
                        <TrashIcon className="w-5 h-5 text-[#d99b00]" />
                      ) : (
                        <FolderIcon className="w-5 h-5 text-[#d99b00]" />
                      )}
                      <span className="text-[16px] text-[#1c1c1e]">{row.label}</span>
                    </div>
                    <div className={`flex items-center gap-2 ${idx < arr.length - 1 ? '' : ''}`}>
                      <span className="text-[15px] text-[#8e8e93] tabular-nums">{row.count}</span>
                      <ChevronRightIcon className="w-4 h-4 text-[#c7c7cc]" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="shrink-0 h-12 px-5 bg-[#f2f2f7]/90 backdrop-blur-md border-t border-[#d1d1d6]/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setActiveFolder('notes');
                  setView('list');
                }}
                className="text-[#d99b00] active:scale-95 transition-transform"
                aria-label="Open Notes"
              >
                <FolderIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleOpenNote('note-unsent-apology')}
                className="text-[#d99b00] active:scale-95 transition-transform"
                aria-label="Compose Note"
              >
                <ComposeIcon className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}

        {view === 'list' && (
          <motion.div
            key="list-view"
            initial={{ x: '25%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-25%', opacity: 0.85 }}
            transition={slideTransition}
            className="absolute inset-0 flex flex-col bg-[#f2f2f7]"
          >
            <div className="flex items-center justify-between px-3 pt-3 pb-1">
              <button
                type="button"
                onClick={() => setView('folders')}
                className="flex items-center gap-0.5 text-[#d99b00] font-medium text-[16px] active:opacity-60 active:scale-95 transition-all"
              >
                <ChevronLeftIcon className="w-5 h-5 -ml-1" />
                <span>Folders</span>
              </button>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[15px] font-medium text-[#d99b00] pr-1 active:opacity-60"
                >
                  Done
                </button>
              )}
            </div>

            <div className={`flex-1 px-4 pb-6 ${scrollbarHideClass}`}>
              <h1 className="text-[32px] font-bold tracking-tight text-[#1c1c1e] mt-1 mb-3">
                {folderTitle}
              </h1>

              <div className="relative mb-5">
                <SearchIcon className="w-4 h-4 text-[#8e8e93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-[#e3e3e8] text-[15px] text-[#1c1c1e] placeholder-[#8e8e93] focus:outline-none focus:ring-2 focus:ring-[#d99b00]/30"
                />
              </div>

              {filteredNotes.length === 0 ? (
                <div className="py-12 text-center text-[14px] text-[#8e8e93]">
                  No notes found
                </div>
              ) : (
                <div className="space-y-5">
                  {pinnedNotes.length > 0 && (
                    <section>
                      <h2 className="px-1 mb-1.5 text-[18px] font-bold text-[#1c1c1e]">
                        Pinned
                      </h2>
                      <div className="bg-white rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        {pinnedNotes.map((note, idx) =>
                          renderNoteRow(note, idx, pinnedNotes.length)
                        )}
                      </div>
                    </section>
                  )}

                  {todayNotes.length > 0 && (
                    <section>
                      <h2 className="px-1 mb-1.5 text-[18px] font-bold text-[#1c1c1e]">
                        Today
                      </h2>
                      <div className="bg-white rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        {todayNotes.map((note, idx) =>
                          renderNoteRow(note, idx, todayNotes.length)
                        )}
                      </div>
                    </section>
                  )}

                  {previousNotes.length > 0 && (
                    <section>
                      <h2 className="px-1 mb-1.5 text-[18px] font-bold text-[#1c1c1e]">
                        Previous 30 Days
                      </h2>
                      <div className="bg-white rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        {previousNotes.map((note, idx) =>
                          renderNoteRow(note, idx, previousNotes.length)
                        )}
                      </div>
                    </section>
                  )}
                </div>
              )}
            </div>

            <div className="shrink-0 h-12 px-5 bg-[#f2f2f7]/95 backdrop-blur-md border-t border-[#d1d1d6]/60 flex items-center justify-between">
              <div className="w-5" />
              <span className="text-[12px] text-[#3c3c43] font-medium tabular-nums">
                {filteredNotes.length} {filteredNotes.length === 1 ? 'Note' : 'Notes'}
              </span>
              <button
                type="button"
                onClick={() => handleOpenNote('note-before-midnight')}
                className="text-[#d99b00] active:scale-95 transition-transform"
                aria-label="New Note"
              >
                <ComposeIcon className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}

        {view === 'detail' && selectedNote && (
          <motion.div
            key={`detail-${selectedNote.id}`}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={slideTransition}
            className="absolute inset-0 flex flex-col bg-white"
          >
            <div className="shrink-0 flex items-center justify-between px-3 pt-3 pb-2 border-b border-[#f2f2f7]">
              <button
                type="button"
                onClick={() => setView('list')}
                className="flex items-center gap-0.5 text-[#d99b00] font-medium text-[16px] active:opacity-60 active:scale-95 transition-all"
              >
                <ChevronLeftIcon className="w-5 h-5 -ml-1" />
                <span>{folderTitle}</span>
              </button>

              <div className="flex items-center gap-4 pr-1">
                <button
                  type="button"
                  onClick={handleShareClick}
                  className="text-[#d99b00] active:scale-95 transition-transform"
                  aria-label="Share Note"
                >
                  <ShareIcon className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="text-[16px] font-semibold text-[#d99b00] active:opacity-60"
                >
                  Done
                </button>
              </div>
            </div>

            {isSelectedLocked ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 text-center bg-[#f2f2f7]/40">
                <div className="w-16 h-16 rounded-2xl bg-[#f2f2f7] flex items-center justify-center mb-4 shadow-sm">
                  <LockIcon className="w-8 h-8 text-[#d99b00]" filled />
                </div>
                <h2 className="text-[20px] font-bold text-[#1c1c1e] mb-1">
                  This note is locked
                </h2>
                <p className="text-[13px] text-[#8e8e93] max-w-[240px] mb-6 leading-snug">
                  Enter the 4-digit passcode to view &ldquo;{selectedNote.title}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPasscodeModal(true)}
                  className="px-6 py-2.5 rounded-xl bg-[#d99b00] text-white text-[15px] font-semibold shadow-sm active:scale-95 transition-transform"
                >
                  View Note
                </button>
                {selectedNote.lockHint && (
                  <p className="mt-5 text-[12px] text-[#8e8e93] italic max-w-[240px]">
                    {selectedNote.lockHint}
                  </p>
                )}
              </div>
            ) : (
              <div className={`flex-1 px-5 pt-4 pb-10 bg-white ${scrollbarHideClass}`}>
                <p className="text-center text-[12px] text-[#8e8e93] mb-4 tabular-nums">
                  {selectedNote.fullDateLabel}
                </p>

                <div className="flex items-center gap-2.5 mb-3">
                  {selectedNote.authorAvatar && (
                    <img
                      src={selectedNote.authorAvatar}
                      alt=""
                      className="w-7 h-7 rounded-full object-cover shrink-0"
                    />
                  )}
                  <h1 className="text-[24px] font-bold tracking-tight text-[#1c1c1e] leading-tight">
                    {selectedNote.title}
                  </h1>
                </div>

                {selectedNote.attachment && (
                  <figure className="mb-4 rounded-xl overflow-hidden border border-[#e5e5ea] bg-[#f2f2f7]">
                    <img
                      src={selectedNote.attachment.src}
                      alt={selectedNote.attachment.alt}
                      className="w-full h-40 object-cover"
                    />
                    {selectedNote.attachment.caption && (
                      <figcaption className="px-3 py-1.5 text-[11px] text-[#8e8e93]">
                        {selectedNote.attachment.caption}
                      </figcaption>
                    )}
                  </figure>
                )}

                <div className="space-y-3 text-[15px] leading-relaxed text-[#2c2c2e]">
                  {selectedNote.bodyParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                {selectedNote.checklist && selectedNote.checklist.length > 0 && (
                  <div className="mt-4 space-y-2.5">
                    {selectedNote.checklist.map((item) => {
                      const isChecked = Boolean(checklistState[selectedNote.id]?.[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleToggleChecklist(selectedNote.id, item.id)}
                          className="w-full flex items-start gap-3 text-left active:scale-[0.99] transition-transform"
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${isChecked
                              ? 'bg-[#d99b00] border-[#d99b00] text-white'
                              : 'border-[#c7c7cc] bg-white'
                              }`}
                          >
                            {isChecked && <CheckmarkIcon className="w-3 h-3" />}
                          </span>
                          <span
                            className={`text-[15px] leading-snug transition-colors ${isChecked ? 'line-through text-[#8e8e93]' : 'text-[#1c1c1e]'
                              }`}
                          >
                            {item.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="shrink-0 h-12 px-6 bg-[#f2f2f7]/90 backdrop-blur-md border-t border-[#d1d1d6]/60 flex items-center justify-between text-[#d99b00]">
              <button
                type="button"
                onClick={() => handleOpenNote('note-before-midnight')}
                className="active:scale-95 transition-transform"
                aria-label="Checklist"
              >
                <ChecklistCircleIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className="active:scale-95 transition-transform"
                aria-label="Notes List"
              >
                <FolderIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleShareClick}
                className="active:scale-95 transition-transform"
                aria-label="Export"
              >
                <ShareIcon className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className="active:scale-95 transition-transform"
                aria-label="Compose"
              >
                <ComposeIcon className="w-5 h-5" />
              </button>
            </div>

            <AnimatePresence>
              {shareToast && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-16 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#1c1c1e]/90 text-white text-[12px] font-medium shadow-md"
                >
                  Link copied to clipboard
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showPasscodeModal && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 bg-[#f2f2f7]/95 backdrop-blur-md flex flex-col justify-between px-6 py-8"
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasscodeModal(false);
                        setEnteredCode('');
                        setPasscodeError(false);
                      }}
                      className="text-[15px] font-medium text-[#d99b00] active:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="flex flex-col items-center">
                    <LockIcon className="w-6 h-6 text-[#d99b00] mb-3" filled />
                    <h3 className="text-[18px] font-semibold text-[#1c1c1e] mb-1">
                      Enter Passcode
                    </h3>
                    <p className="text-[12px] text-[#8e8e93] mb-5 text-center">
                      {passcodeError ? 'Incorrect passcode. Try again.' : 'Enter 4 digits to unlock'}
                    </p>

                    <motion.div
                      animate={passcodeError ? { x: [-8, 8, -6, 6, 0] } : { x: 0 }}
                      transition={{ duration: 0.3 }}
                      className="flex items-center gap-4 mb-2"
                    >
                      {[0, 1, 2, 3].map((dot) => {
                        const filled = enteredCode.length > dot;
                        return (
                          <span
                            key={dot}
                            className={`w-3.5 h-3.5 rounded-full border transition-colors ${passcodeError
                              ? 'border-red-500 bg-red-500'
                              : filled
                                ? 'border-[#d99b00] bg-[#d99b00]'
                                : 'border-[#8e8e93] bg-transparent'
                              }`}
                          />
                        );
                      })}
                    </motion.div>
                  </div>

                  <div className="grid grid-cols-3 gap-x-5 gap-y-3.5 max-w-[240px] mx-auto w-full pb-2">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handleDigitPress(digit)}
                        className="h-14 rounded-full bg-white text-[22px] font-medium text-[#1c1c1e] shadow-sm active:bg-[#e5e5ea] active:scale-95 transition-all"
                      >
                        {digit}
                      </button>
                    ))}
                    <div />
                    <button
                      type="button"
                      onClick={() => handleDigitPress('0')}
                      className="h-14 rounded-full bg-white text-[22px] font-medium text-[#1c1c1e] shadow-sm active:bg-[#e5e5ea] active:scale-95 transition-all"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleBackspace}
                      className="h-14 rounded-full flex items-center justify-center text-[#1c1c1e] active:scale-90 transition-transform"
                      aria-label="Backspace"
                    >
                      <BackspaceIcon className="w-6 h-6" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
