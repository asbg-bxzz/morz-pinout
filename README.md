# Pinout Preview

Render aviation connector, D-Sub / HD15, and RJ45 pinout diagrams directly from `pin` (or `pinout`) fenced code blocks in Morz. Diagrams are pure SVG with an optional wiring table, zoom/download/fullscreen controls from the host, and full English/Chinese UI text.

No permissions, no network access, no file writes — the plugin only reads the code block text and renders a preview.

## Usage

One fenced code block = one connector. To document both ends of a cable, use two separate blocks.

````markdown
```pin
@标题 Serial link
@接口 X1 | DB9 | male | Male connector
1 | RXD | RD | W101
2 | TXD | BK | W102
5 | GND | WH | W105
```
````

### Directives

| Directive | Meaning |
|---|---|
| `@标题` / `@title <text>` | Title above the diagram |
| `@图注` / `@caption <text>` | Caption centered above the SVG (repeatable) |
| `@接口` / `@连接器` / `@conn <label> \| <model> \| [gender] \| [face] \| [desc]` | Declare the connector (required, exactly one per block) |
| `@网口` / `@rj45 <type> \| [face] \| [T568A\|T568B]` | RJ45 shorthand with automatic T568A/B pin assignment |
| `@表` / `@list yes\|no` | Show or hide the wiring table (default `yes`) |

Aliases also accept the older positional form `@接口 DB9 | 公 | 焊接 | 母 | 焊接` (model first, view pairs after).

### Models

- D-Sub / HD: `DB9`, `DB15`, `DB25`, `DB37`, `DB50`, `HD15`, `HD26`, `HD44`, `HD62`, `HD78`, `HD104`
- Circular aviation: `GX12-7`, `GX16-8`, `GX20-12`, `GX25-12`, `GX30-14`, etc. — **include the pin count** (`GX16-8`, not `GX16`)
- Network: `RJ45`

### Pin rows

`pin number | function | color | wire [| note]`

Color codes follow IEC 60757 / GB 7947 conventions: `RD` `BN` `OG` `YE` `GN` `BU` `PU` `GY` `WH` `BK` `YEGN` `PK` `CY` `OGW` `GNW` `BUW` `BNW`. Chinese color names (红、棕、黄绿……) are also accepted.

### Example: RJ45 T568B

````markdown
```pin
@网口 水晶头 | 端接 | T568B
```
````

### Example: solder face

````markdown
```pin
@接口 J1 | HD15 | female | solder | VGA female
1 | R | RD | R
2 | G | GN | G
3 | B | BU | B
```
````

## License

MIT
