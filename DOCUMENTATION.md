# StudyHub / HAS.EXE Academic Dashboard — Full Product & UI Documentation

## 1. App Overview

*   **What this app is:** A comprehensive academic tracking and student management dashboard designed to organize educational life in a single workspace.
*   **Main purpose:** To help students effortlessly manage their subjects, track assignments and quizzes, curate study notes, maintain a daily task list, and stay on top of upcoming events via a unified calendar.
*   **Target user:** High school, college, and university students seeking a structured and visually appealing way to manage their coursework. 
*   **Core use case:** Logging into the dashboard daily to check the study streak, view today's pending tasks, mark completed assignments, add quick notes during lectures, and check notifications for overdue items.
*   **Overall product direction:** A professional, sleek, and highly structured layout emphasizing clean typography, spacious data presentation, and clear visual hierarchy. It avoids clutter in favor of a modern, "bento-box" inspired academic workflow.

---

## 2. Visual Design System

The application utilizes a strict, highly professional color system based on intentional pairing of soft backgrounds with high-contrast, energetic accents.

*   **Primary Orange Gradient:** `linear-gradient(180deg, #ff7820 0%, #ff5100 100%)`
    *   *Usage:* Primary call-to-action buttons (e.g., "Add Task", "Save Note"), Floating Action Buttons (FAB), active state highlights, and prominent UI emphasis (like the study streak).
*   **Background:** `#F8FAFC`
    *   *Usage:* The main application shell, page backgrounds, and deep structural canvas spaces.
*   **Card Background:** `#FFFFFF`
    *   *Usage:* Primary surface for content blocks, interactive cards, dropdown menus, and modal dialogs.
*   **Main Text:** `#0F172A`
    *   *Usage:* All primary typography, including page titles, section headings, card titles, and active input text.
*   **Secondary Text:** `#64748B`
    *   *Usage:* Descriptions, metadata text, breadcrumbs, placeholder text, and secondary UI element labels.
*   **Border:** `#E2E8F0`
    *   *Usage:* Structural dividers, card outlines, table borders, and subtle structural separations.
*   **Success:** `#10B981`
    *   *Usage:* "Completed" status badges, checkmarks, success toast notifications, and positive progress indicators.
*   **Warning:** `#F59E0B`
    *   *Usage:* "Pending" or "In Progress" statuses, medium-priority tasks, and alert indicators.
*   **Danger:** `#EF4444`
    *   *Usage:* "Overdue" task badges, destructive modal actions (Delete), errors, and high-priority flags.
*   **Info:** `#3B82F6`
    *   *Usage:* Informational badges, default tag colors, and neutral system alerts.

**UI Elevations & Structural Tokens**
*   **Shadow System:** Soft, diffused shadows (`shadow-sm`) for resting cards; elevated shadows (`shadow-md`, `shadow-xl`) for hover states; deep shadows (`shadow-2xl`) for modals and floating dropdowns.
*   **Border Radius System:** Generous, modern curving. Typically `rounded-2xl` or `rounded-[24px]` for standard cards, `rounded-3xl` for modals and major containers, and fully rounded `rounded-full` for chips, pills, and buttons.
*   **Spacing System:** Base-4 grid system (Tailwind standards). High use of `p-5`, `p-6`, `gap-4`, and `gap-6` to ensure components have ample "breathing room."
*   **Icon Style:** Material Symbols Outlined, providing a clean, recognizable, and uniform glyph language.
*   **Hover States:** Slight upward vertical translation (`-translate-y-0.5`), subtle scale increases on buttons (`hover:scale-105`), and slight background/border darkening.
*   **Focus States:** Clear keyboard accessibility focus rings, emphasizing interactive inputs via `focus:ring-2 focus:ring-[#FF6B00]/10` or similar accent rings.

---

## 3. Typography System

*   **Font Family:** `Inter` (sans-serif) for core UI and body copy; `Space Grotesk` or designated `font-title` for stylized page titles and numeric displays.
*   **Desktop Font Sizes:**
    *   *Page Titles:* `text-2xl` to `text-3xl`
    *   *Section Titles:* `text-xl`
    *   *Card Titles:* `text-base` to `text-lg`
    *   *Body Text:* `text-sm`
*   **Mobile Font Sizes:**
    *   *Page Titles:* Scaled down to `text-[20px]` or `text-[22px]`
    *   *Card Titles:* `text-[14px]` to `text-[15px]`
    *   *Body Text:* `text-[12px]` to `text-[13px]`
*   **Metadata Text:** `text-[10px]` to `text-xs` (Desktop and Mobile)
*   **Button Text:** `text-[10px]` to `text-[11px]` (uppercase and heavily tracked).
*   **Line Heights:** `leading-tight` for main headings (max impact); `leading-relaxed` for readable body text and notes.
*   **Font Weights:** `font-black` and `font-extrabold` for prominent structural titles and active states; `font-bold` for buttons and interactive chips; `font-medium` for default reading text.

---

## 4. Shared UI Components

*   **Button:** 
    *   *Purpose:* Standard action triggers.
    *   *Variants:* Primary (Orange gradient text/bg), Secondary (Gray outlines), Ghost (Icon-only or text-only for sub-actions).
    *   *Usage Guidelines:* Keep text heavily weighted and tracked (`font-black uppercase tracking-wider`).
*   **FloatingActionButton (FAB):** 
    *   *Purpose:* Quick creation of context-specific items (Notes, Tasks) specifically on mobile interfaces or bottom-right corners.
*   **Card:**
    *   *Purpose:* Standard content container.
    *   *Styling Rules:* White background, `#E2E8F0` border, `rounded-[24px]`. Elevates on hover.
*   **Badge / StatusBadge:** 
    *   *Purpose:* Indicating priority, status, or counts.
    *   *Variants:* Success (Green), Warning (Amber), Danger (Red), Neutral (Gray). 
*   **FilterChip / Tabs:** 
    *   *Purpose:* Content segregation. 
    *   *Usage:* Horizontal, scrollable list of pills (`rounded-full`). Active states use bold text and slight accent background.
*   **SearchBar:** 
    *   *Purpose:* Filtering main list views.
    *   *Styling rules:* `rounded-xl` or `rounded-full` input with left-padded search icon, gray placeholder text.
*   **SortDropdown:** 
    *   *Purpose:* Organizing lists (A-Z, Newest, Due Date). Uses elevated z-index floating menus.
*   **EmptyState:** 
    *   *Purpose:* Professional fallback when query yields no results. Features a large, faded icon, a bold title, and a helpful description text.
*   **Modal/Dialog:** 
    *   *Purpose:* High-focus user input (Add/Edit items). Features blurred backdrops (`backdrop-blur-sm`) and `rounded-3xl` central white cards.
*   **PageHeader:** 
    *   *Purpose:* Consistent structural start to every page, conveying breadcrumbs, Title, and main Action Button.
*   **NotificationBadge:** 
    *   *Purpose:* Red dot indicator on bells or sidebars to denote unread activity.

---

## 5. Global Layout / App Shell

*   **Main Configuration:** The dashboard is wrapped in a full-height shell with `#F8FAFC` background.
*   **Sidebar Behavior (Desktop):** Permanently fixed to the left, occupying a set width (e.g., `w-64`). Features active-state highlights for current route.
*   **Sidebar Drawer Behavior (Mobile):** Hidden by default. Activated by a hamburger menu, sliding in from the left over a dark backdrop overlay.
*   **Top Navbar Behavior:** Varies. On mobile, provides the hamburger menu and user context. On desktop, integrates seamlessly into the page content wrapper.
*   **Main Content Area:** Typically centralized with a max-width (e.g., `max-w-7xl` or dynamic fluid grids) and consistent `p-4 sm:p-6 lg:p-8` padding.
*   **Component Positioning:** The Search bar and Notification icons sit logically near the top right of the application structure, adapting smoothly to mobile safe areas.

---

## 6. Page-by-Page Documentation

### Dashboard
*   **Word of the Day & Urdu Quote:** Daily dynamic educational and motivational cards emphasizing the specific requested persona.
*   **Welcome Section:** Large, personalized greeting header.
*   **Study Streak:** A prominent visual counter indicating consecutive days active, styled with the primary orange gradient.
*   **Curriculum / Summary Preview:** Quick access tiles for upcoming subjects, due assignments, or fast tasks.

### Subjects
*   **Subject List:** Grid-based presentation of enrolled academic subjects.
*   **View Details:** Navigating to a specific subject reveals its associated Syllabus, Tasks, Notes, and Assignments.
*   **Add Subject Flow:** Triggers a modal to input Subject Name, Teacher, and Color label.
*   **Logic:** Acts as the primary relational root. Other entity types (Notes, Tasks) often relate back to a specific Subject.

### Notes
*   **Subject Filter Chips:** A horizontally scrollable row to isolate notes by academic class.
*   **Note Cards:** Masonry or grid-based cards displaying preview content, creation date, and pin statuses.
*   **Core Logic:** Full CRUD available via modal or dedicated route. Includes Pin/Unpin, Duplicate, Delete (with warning modal), and tagging capabilities.
*   **Search & Sorting:** Text-based filtering and chronological sorting mechanisms.

### Assignments
*   **Layout:** Organized into group tabs or unified lists.
*   **Assignment Cards:** Detailed cards showing Title, Subject relating, Due Date, and Status (Pending, Completed, Overdue).
*   **Core Flow:** "Submit" or "Mark Done" interactions. Overdue logic automatically flags dynamically based on the current date.
*   **Note:** Removed legacy score/points grading UI parameters to streamline workflow exactly to task tracking.

### Quizzes
*   **Filters:** Top-level segmentation by upcoming vs. completed, and Subject.
*   **Quiz Cards:** Displays quiz date, corresponding syllabus chapters, and status limits.
*   **Logic:** Includes "Start Quiz" or "Review Quiz" buttons that trigger subsequent view flows or modal overlays.

### Tasks
*   **Task List:** A vertical, dense list view optimized for check-off satisfaction.
*   **Filters:** Pending vs. Completed toggle mechanisms.
*   **Logic:** Immediate checkbox completion logic updates status in real-time. Priority badges (High, Medium, Low) and dynamic due date warnings are structurally integrated.

### Calendar
*   **Month View:** Standard 7-column grid layout displaying the current month.
*   **Event Color Coding:** Visual dots or chips that match entity types—Assignments (Blue), Quizzes (Purple), Tasks (Orange/Green).
*   **Navigation:** Top controls for Previous/Next Month, plus a "Today" quick-return button.
*   **Interactions:** Selecting a date cell prompts an event detail overlay or side panel revealing items due on that specific day.

### Notifications
*   **Tabs:** Segregated by "All" and "Unread".
*   **Card Structure:** Clear icon denoting notification type (System, Assignment Due, Quiz Alert), accompanied by title, timestamp, and message.
*   **Interactions:** "Mark as Read", "Mark All as Read", "Delete". Logic automatically updates top-level unread counter badges.

### Settings
*   **Profile Section:** User information display, avatar updates, and display name adjustments.
*   **Notification Settings:** Toggles for email, push, or in-app preferences.
*   **Data & Privacy:** Sections for data export, local storage clearing, and account deletion functions.
*   **IMPORTANT CONFIGURATION:** Confirm that the legacy "Application Preferences" tab is removed and effectively hidden from the interface.

---

## 7. Data Models / State Logic

*Expected TypeScript interfaces utilized by the application state (e.g., Context, LocalStorage, or Database schema).*

| Model | Core Fields | Description |
| :--- | :--- | :--- |
| **User** | `id`, `name`, `avatarUrl`, `streakCount`, `settingsMetadata` | Global user profile and preferences. |
| **Subject** | `id`, `name`, `instructor`, `colorCode`, `credits` | The central associative entity. |
| **Note** | `id`, `title`, `content`, `subjectId`, `isPinned`, `tags`, `updatedAt` | Markdown or rich-text educational notes. |
| **Assignment** | `id`, `title`, `description`, `subjectId`, `dueDate`, `status` | Deliverables. Status: pending, submitted, overdue. |
| **Quiz** | `id`, `title`, `syllabusLinks`, `subjectId`, `quizDate`, `status` | Scheduled tests/exams. |
| **Task** | `id`, `title`, `priority`, `dueDate`, `isCompleted`, `subjectId` | Quick actionable to-do items. |
| **Notification** | `id`, `title`, `message`, `type`, `isRead`, `createdAt` | System and user-driven alerts. |

---

## 8. Functional Logic

*   **Filtering:** Leverages derived state in React. When a Subject Chip is active, the `.filter()` method processes the raw array to display only matching `subjectId` items.
*   **Sorting Arrays:** Dropdown triggers standard `Array.sort()`. Dates are parsed and compared numerically; strings are compared alphabetically.
*   **Status Calculations:** "Overdue" status is dynamically computed on render by comparing the item's `dueDate` against `new Date()`. If `dueDate < today` and `status !== 'completed'`, render Danger styles.
*   **Relational Logic:** While traversing deeply (e.g., viewing an Assignment), a lookup matches `assignment.subjectId` to `subjects.find(s => s.id === subjectId)` to extract the parent Subject's name and color safely.
*   **Mobile Drawer:** Maintained via a boolean `isSidebarOpen` state, toggling Tailwind classes (`translate-x-0` vs `-translate-x-full`) along with a fixed z-index overlay.

---

## 9. Responsive Design Rules

*   **Desktop App Shell (>1024px):** 
    *   Sidebar is permanently affixed (`w-64`). 
    *   Grids expand up to 4 columns. 
    *   Padding is generous (`p-8`).
*   **Tablet (640px – 1024px):** 
    *   Sidebar may collapse to icon-only view or remain as a drawer. 
    *   Grids scale down to 2 columns.
*   **Mobile (<640px):** 
    *   Strict single-column layout for main data. 
    *   Sidebar is hidden by default behind the hamburger menu. 
    *   Horizontal filter chips become touch-scrollable without scrollbars (`no-scrollbar`). 
    *   Card paddings reduce to `p-4` or `p-5`. 
    *   Typography shrinks slightly to prevent text clipping.
    *   Touch targets are aggressively expanded to minimum `44px` physical touch constraints.

---

## 10. Accessibility Rules

*   **Contrast:** The design enforces strict contrast rules. Secondary text (`#64748B`) against White/Slate backgrounds passes WCAG AA requirements. 
*   **Icon-Only Buttons:** Any buttons or Floating Action elements relying purely on symbols contain hidden screen-reader spans or explicit `aria-label` attributes.
*   **Gradient Texts & Icons:** When rendering white icons or text on top of the Primary Orange Gradient, contrast is inherently high and legible.
*   **Keyboard Navigation:** Standard HTML semantic tags `<button>`, `<a>`, and `<input>` are used reliably to trap focus and allow tab-based navigation.
*   **Status Indicators:** Color alone is never the sole indicator; icons (Warning Triangle, Check Circle) explicitly pair with status colors (Red, Green) to assist color-blind users.

---

## 11. Maintainability Rules

1.  **Do Not Hardcode Brand Colors Continuously:** Utilizing central Tailwind presets or CSS variables is essential. Changes to the "Primary Orange" should only happen in one configuration file, instantly propagating to buttons, text, and active states.
2.  **Shared Components Only:** Ensure chips, status badges, and basic cards map back to generic UI elements. Avoid repeating massive inline classes for commonly used buttons.
3.  **Responsive Abstraction:** Desktop styling defaults apply cleanly, with explicit mobile overrides (`sm:`, `md:`) preventing overlapping collision classes.
4.  **Separation of Concerns:** Keep raw page layout separate from deep state manipulation where possible. Custom hooks should manage complex assignment grouping or calendar date calculations, keeping the `.tsx` render cycle clean.

---

## 12. Known Issues / Things to Verify

Before production launch or major refactors, review:
*   **Mobile Density:** Ensure `min-h` properties do not cause overlapping content on small viewports (e.g., iPhone SE).
*   **Button Contrast:** Double-check text visibility inside active state tabs against lighter backgrounds.
*   **Chip Wrapping:** Verify horizontal scrolling behavior works intuitively on desktop touchpads versus mobile swipe interactions.
*   **Calendar Mobile Readability:** Ensure the 7-day grid doesn't squash text or overflow layout bounds when event counts are high.
*   **Empty States:** Verify every single filter permutation gracefully returns the `EmptyState` component rather than a blank white screen.
*   **Sidebar Spacing:** Check bottom padding of the sidebar to ensure links are not obscured by mobile browser navigation bars.

---

## 13. Future Improvement Roadmap

The application architecture supports the long-term inclusion of:

*   *Analytics & Performance:* Adding a dedicated performance tab to show visual charts of Assignment completion rates or Quiz scoring metrics.
*   *Study Timer / Pomodoro:* A globally persistent floating timer to track active "deep work" sessions.
*   *Advanced Reminders:* Push-notification integration or SMS logic for impending deadlines.
*   *Dark Mode:* Reversing the Core Color tokens to map the `#F8FAFC` to Deep Charcoal, while preserving the vibrant Primary Orange.
*   *Export Utilities:* Allowing users to export raw markdown Notes to PDF.
*   *Cloud Sync & Storage:* Upgrading the persistent local state to Firebase/Supabase for cross-device operability.
*   *Advanced Calendar Agenda:* Adding "Week" and "Day" granular scheduling views alongside the structural "Month" view.

---
*End of Documentation*
