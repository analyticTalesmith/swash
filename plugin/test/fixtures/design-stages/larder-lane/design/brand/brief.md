---
id: brief
name: Larder & Lane
registers: [warm, functional]
media: [web-app]
audience: The host and the floor manager of a 40-cover neighbourhood restaurant, on the host-stand tablet during service and on the manager's laptop before it; sometimes a phone when the tablet is busy.
job: See tonight's bookings by time, know how full each half hour is, seat or add a booking or walk-in in seconds, and never miss an allergy.
locked:
  - The brand colour, the awning's bottle green (#24483a), and the wordmark "Larder & Lane" set in type.
stack: React with Vite, Tailwind v4 and shadcn (Base UI), in this repo.
---

# Brief: Larder & Lane front of house

## The request

"Design the front-of-house web app for our restaurant, Larder & Lane: a 40-cover neighbourhood place. The host
needs tonight's bookings by time, how full each half hour is, to add a booking or a walk-in, and allergy notes
nobody can miss. It runs on the host-stand tablet and on the manager's laptop. Our stack is the React app in this
repo. Our awning is bottle green. Run through the stages and pick at each one for me; I'll look at everything at
the end." (The person, 2026-12-12.)

## Challenge

Asked for: a front-of-house app. It must achieve: a host who, mid-service and interrupted, can answer "can I seat
four at 8?" and "who at table 6 is allergic to what?" at a glance. The requested form, a web app, fits: it is
used for hours on one device. A full reservations product (online booking, deposits, SMS) is not what was asked
and is out of scope.

## Questions, answers and assumptions

No one was there to answer the questions (the person asked to be shown everything at the end), so each gap is an
assumption, with its reason. Check these first: **2**, **4** and **6**.

1. **Purpose:** the host knows who is coming and when, and seats people without double-booking or missing an
   allergy. From the request.
2. **Audience and device:** the host on the host-stand tablet (about 1024 wide, held or on a stand, touch), the
   manager on a laptop (1280, mouse and keyboard), a phone (375) as a fallback. Assumed from "host-stand tablet"
   and "manager's laptop": the phone is my addition, because a tablet at a host stand is often borrowed.
3. **Sector:** hospitality. Its entry protects dates, times, party size, the booking summary and allergens and
   dietary marks, set plain, high-contrast and in a practical face whatever the aesthetic; it lets an aesthetic
   speak in the welcome and the venue's character. Here that means: every booking row and the allergy notes stay
   plain; the frame, the wordmark and the "tonight" overview can carry the restaurant's feel.
4. **Brand:** the awning's bottle green (#24483a) and the name set in type; no logo file was given. Assumed: the
   wordmark is type only until a logo exists.
5. **Examples liked or disliked:** none given. No taste notes.
6. **Calm or bold, functional or expressive:** assumed between warm and functional: the restaurant is a
   neighbourhood place (warm), and the tool is used through a whole service (functional). Registers `warm` and
   `functional`.
7. **Stack:** React with Vite, Tailwind v4 and shadcn, read from the repo (`package.json`, `components.json`).
8. **Who approves:** the person, at the end of the run.
9. **Medium-specific:** a web app (`web-app`): the states that matter most are a full service (34 bookings), a
   quiet night (none yet), loading and a failed load; the tablet and the laptop matter most.
10. **Light or dark:** not stated. Left to the brand kit, once an aesthetic is chosen; a dim dining room at night
    is a reason to consider a dark option.

## Content

Tonight's date and service (dinner, 17:00 to 22:30); the bookings, each with a time, a name, a party size, a table
(or unseated), a status (booked, arrived, seated, left, no-show), an allergy or dietary note when there is one, and
a phone number; how many covers each half hour holds against 40 seats; a way to add a booking or a walk-in.
