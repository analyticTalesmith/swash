# Coverage matrix: <Product>

Every `open` cell is an obligation the build must meet, with a note on how. `n/a` cells are out of scope and
must not be built (say why when it is not obvious). `later` cells are agreed for a later version. No cell is
left blank. Conventions used below (what "the list", "the menu" and "phone" mean here).

## 1. Actions by input

| Object   | Action   | Mouse       | Keyboard                       | Touch           | Screen reader                         |
| -------- | -------- | ----------- | ------------------------------ | --------------- | ------------------------------------- |
| <object> | <action> | open: <how> | open: <keys>                   | open: <gesture> | open: <name, role, what is announced> |
| <object> | <action> | open: <how> | n/a: <why, and the other path> | later           | open: <announcement>                  |

## 2. States by representation

Each `open` cell is a state that representation must render distinctly from idle.

| State    | <representation, e.g. list row>  | <tile> | <detail panel> |
| -------- | -------------------------------- | ------ | -------------- |
| idle     | open                             | open   | open           |
| selected | open                             | open   | n/a            |
| loading  | open                             | open   | open           |
| empty    | open                             | n/a    | n/a            |
| failed   | open: <message and how to retry> | n/a    | open           |

## 3. Rules and failure states

- open · <object>: <a rule the build must honour, e.g. names are unique among siblings>.
- open · <failure that can happen>: <what the person sees and can do>.

## 4. Stress values (layout must hold)

| Object   | Attribute   | Values                                                          |
| -------- | ----------- | --------------------------------------------------------------- |
| <object> | <attribute> | <longest> · <shortest> · <unbroken> · <right-to-left> · <empty> |

## 5. Not in this product (do not build)

- n/a · <capability>: <why>
