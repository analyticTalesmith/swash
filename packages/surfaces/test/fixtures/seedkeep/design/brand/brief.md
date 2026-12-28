---
id: brief
name: Seedkeep
registers: [warm, functional, retro]
media: [web, social-image]
audience: First-time growers and families above all, many older or not speaking English at home, on a phone in a Riverton library after scanning the QR code on the seed cabinet, or arriving from the library's events page; experienced seed savers too.
job: Get to the right seeds at your branch and see what to do this season.
locked:
  - The name Seedkeep
  - The footer line "In partnership with Riverton Public Library"
  - WCAG 2.2 AA
stack: React 19, TypeScript, Vite, Tailwind CSS 4, shadcn components on Base UI, lucide icons
---

# Seedkeep

Seedkeep is a free seed library run by volunteers in 14 branches of Riverton's public libraries. People borrow
seeds in spring, grow them, and bring some saved seed back in autumn.

## The challenge

Asked for: a design system and brand kit from scratch, then a home page built on them.
It has to achieve: a first-timer on a phone finds seeds they can grow, at their branch, and knows what to do
now; and the brand holds up on a black-and-white label made by a volunteer.
On the form: a page that only says "reserve seeds" would suit spring and nothing else, so the job covers the
season. Agreed by the developer.

## Who it is for

- First: first-timers and families.
- Also: experienced gardeners, a smaller group who do most of the seed saving.
- Many are older. About a third of the city speaks a language other than English at home.
- Mostly on a phone, from the QR code on a seed cabinet or from the library's events page.

## How it should feel

Homegrown and warm, but practical, not twee.

Likes:

- 1950s seed packets: their illustrations and confident type. Drawn from, not copied.
- Botanical field guides.

Must not look like:

- a garden-centre shop,
- a council form,
- the soft beige "artisan" look of many small brands.

Reading of this (the developer to confirm): strong printed colour and solid type from the packets, the order
and clear labelling of a field guide, and a ground that is not beige or cream.

## What the brand has to cover

- The website. Only the home page is built now; the system should later serve browsing, reserving and
  seed-saving guides.
- Packet labels and shelf signs, printed black and white on library office printers, made by volunteers in Word
  or Canva. So the logo and every label must work in one ink, and colour can never be the only signal.
- A brand kit page that stands on its own, to show the library's comms lead. This comes before any layout work.
- Light theme only for now; dark mode can wait.

## Content

- About 120 varieties, each with sowing months, seed-saving difficulty (easy, medium, hard) and stock per
  branch.
- Few photos, mostly taken on phones.
- Reserving needs a library card number, not a new account.

## Sector

Public services (civic bodies and charities). Protect: plain, high-contrast, large and legible type for forms,
the library card number, dates, stock and anything people must act on. The brand may speak in the header, the
illustration, the season's message and volunteer moments. The library's guidance on this sector is not yet
backed by sources.

## Words

Plain words over clever ones. Short sentences. Say what happens next. "Easy, medium, hard" for seed saving.

## Timing and approval

Live by mid-February 2027 for spring. Signed off by the developer and the library's comms lead.

## Assumptions

Not confirmed. Each is used until someone says otherwise.

| Assumption                                                                                        | Why                                                                       |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| The site launches in English only; layouts leave room for longer translated text.                 | Translation comes later (see Answers).                                    |
| Illustration is a small set of original drawings by crop type, not one for each of 120 varieties. | No illustrator or picture budget was mentioned, and there are few photos. |
| Old packet art is not reused.                                                                     | Its rights are unknown.                                                   |
| The home page uses sample data; stock and reserving are not connected.                            | The app has no data source yet.                                           |
| The library's own logo is not used, only its name in the footer.                                  | Only the name was asked for.                                              |

## Answers

Given by the developer when accepting this brief on 2026-12-14:

- The most spoken languages at home are Spanish, Vietnamese and Somali. The site will be translated later, so
  the type must handle Vietnamese diacritics.
- Volunteers cannot install fonts. Printed material made in Word or Canva uses fonts already there.
- Each cabinet's QR code can carry its branch.
