---
id: web-app
name: Web app
summary: A signed-in tool in the browser (dashboards, editors, admin), designed for phones, tablets and desktops alike, small first and scaled up to the widest screen it supports.
reading: used
keywords: [dashboard, admin, internal tool, editor, saas, console, crm]
canvases:
  - { name: phone, width: 390, height: 844 }
  - { name: tablet, width: 834, height: 1194 }
  - { name: laptop, width: 1280, height: 800 }
  - { name: desktop, width: 1440, height: 900 }
---

## How it is seen

People sign in to get work done, on whatever device is at hand: a phone or tablet by touch, or a laptop or desktop with a mouse and keyboard, sometimes the same person on several in a day. They switch between views many times, and come to know where everything is. Much of what they see is their own data, and there is often more of it than fits.

## Unit and success

**Unit:** the view, or one state of it, at the width it is used, and its job is one moment: what this task needs now, in reach, with detail and rare actions one step away. This is the design-thinking core (the plugin's `design-start/thinking.md`) for a signed-in tool used on a phone, a tablet or a desktop, so each width gets the moment's needs, not the widest layout squeezed.

**Success:** at every width the person does the main task of the view without hunting, every state (empty, loading, failed, full) tells them what to do next, and the frame stays where they expect it. Example: a support inbox on a phone shows the open conversations as tappable rows with the reply box one tap in, and on a desktop shows list, conversation and customer details side by side.

**Fails when:** every option is offered at once, the main action sits out of reach, or a view works only with the sample data's few tidy rows. Example: a desktop table shrunk onto a phone so its columns need sideways scrolling, and an empty state that shows a blank grid.

**Pictures:** a picture here earns its place only if a stranger can name it at a glance at the size it is shown; read the `pictures` entry before drawing or choosing one.

## What it needs

A layout designed at the smallest width first and scaled up to the widest the product supports, each width using its room rather than stretching the one before. A frame that stays put at every width: on a phone a bottom bar or a menu for the main areas, growing into a sidebar or top bar when there is room; a clear title for the current view; the view's actions in one predictable place. Density that suits the task and the width: lists and summaries on a phone, tables and panels that show a lot on a wide screen. Every view in all its states: empty, loading, partial, full, failed, no permission. Both inputs work at every width, since a tablet may have a keyboard and a laptop a touch screen: targets a finger can hit, nothing that only works on hover, and keyboard routes and multi-select for frequent work. Undo for anything destructive.

## What fails

A marketing page's layout inside the tool, a desktop layout squeezed into a narrow one (a sidebar that eats the view, controls too small for a finger), a narrow layout stretched across a wide one, card grids where a table belongs, oversized padding that halves what fits, actions that move between views, and a design that only works with the sample data's few tidy rows.

## How to make it

1. Start at the smallest width: the frame (navigation, view title, actions), then the main task inside it.
2. Scale up width by width to the widest supported, adding what the room allows: the navigation becomes a sidebar, details open in a side panel, list and item sit side by side, filters move beside the data.
3. Give each data set a form for each width, following the ux pattern for it: a compact list that grows into a table people compare across, with sortable columns, numbers aligned right and a sticky header.
4. Design with realistic data: long names, empty fields, hundreds of rows, a failed load.
5. Show selection, bulk actions and their confirmations as well as the resting view, each reachable by touch as well as by pointer and keyboard.
6. Check every width between the canvases too: nothing overlaps or jumps when the frame changes shape.

## Bringing in an aesthetic and a sector

A web app keeps its working frame in any aesthetic. Navigation, view titles, tables, forms and actions stay where people expect them, readable at a glance after hours of use.

An aesthetic usually lands in:

- the frame's character: the sidebar's surface, the brand mark, the accent colour, the corner and shadow style;
- a dashboard's overview or home view, the one view people pause on;
- empty states, onboarding, "all done" moments and illustration;
- charts' styling, as long as their values stay exact and readable.

The sector's protected zones here are usually the data itself and anything that changes it: tables, figures, forms, bulk and destructive actions, errors. They stay plain, compact and high-contrast. Then take the aesthetic's level onto the rest:

- **A touch:** the accent colour, the brand mark and one styled overview panel; the rest a neutral, fast tool.
  This is the usual level.
- **Themed:** the frame, the overview, the empty states and the charts in the aesthetic; working views stay
  neutral and dense.
- **Immersive:** rare, and only for tools whose use is itself the experience, such as a game's companion or a
  creative tool. Keep working views fast even then.

Every flourish in a tool is seen thousands of times: put it where people arrive and pause, never in the rows they work through.
