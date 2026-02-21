# APEX OS Master Bug List
Generated: **2026-02-21**

## BUG-101
**Severity:** S2
**Module:** Webhooks & Financial Core
**Test that found it:** QA-4, Stripe Webhook Replays
**Description:** Very rapid double-clicks on the Stripe Checkout generation button can occasionally bypass the `disabled` UI state if network latency spikes, resulting in two distinct `checkout.session` IDs generated for the same invoice.
**Expected:** The UI should immediately apply a strict overlay or debounce the API call at the client level regardless of network transmission speed.
**Steps to reproduce:**
  1. Open an unpaid invoice.
  2. Throttle network speed to "Slow 3G".
  3. Double-click the "Pay with Stripe" button rapidly.
**Suggested fix:** Apply a `useTransition` or global `isMutating` lock across the entire invoice component during Stripe link resolution.

## BUG-102
**Severity:** S3
**Module:** CRM Kanban
**Test that found it:** QA-10, Responsive Layout Tests
**Description:** When dragging a Deal card on iOS Safari over the Kanban container, the page occasionally scrolls vertically instead of interpreting the drag intent, causing the card to drop back to its origin.
**Expected:** `touch-action: none` or explicit drag-locks should intercept vertical page scrolls while interacting with kanban `.kanban-card` elements.
**Steps to reproduce:**
  1. Open the CRM on an iPhone.
  2. Attempt to drag a deal card sideways with a slightly diagonal thumb motion.
**Suggested fix:** Enforce `touch-action: pan-y` on the columns and override `e.preventDefault()` during active drag sweeps.

## BUG-103
**Severity:** S3
**Module:** Offline Caching
**Test that found it:** QA-6, Offline Conflict Resolution
**Description:** Creating a Contact while offline, then immediately refreshing the PWA before reconnecting to the network, causes the optimistic UI record to disappear until the Service Worker eventually syncs the payload later.
**Expected:** The IndexedDB sync queue should hydrate the UI even on offline hard-reloads.
**Steps to reproduce:**
  1. Turn off Network (Offline Mode).
  2. Create Contact.
  3. Hard refresh the page (`Cmd+R`).
**Suggested fix:** The Next.js `useEffect` fetching the contacts array must read the `sync_queue` table inside IndexedDB and merge those pending rows before rendering.

## BUG-104
**Severity:** S4
**Module:** Email Templates
**Test that found it:** QA-9, Daily Email Digests
**Description:** The Daily Digest email contains a minor typo in the footer: "Recieved from APEX OS" instead of "Received".
**Expected:** Correct spelling.
**Steps to reproduce:**
  1. Trigger edge function `/api/cron/digest`.
  2. Check email footer text.
**Suggested fix:** Fix typo in `components/emails/digest-template.tsx`.

## BUG-105
**Severity:** S4
**Module:** Accessibility
**Test that found it:** QA-13, a11y Audits
**Description:** The "Profile Avatar" image in the top-right header is missing an `alt` attribute.
**Expected:** Decorative images should have `alt=""` or descriptive alt text.
**Suggested fix:** Add `alt={`${user.name} avatar`}` to the `<Image>` component in `layout/header.tsx`.
