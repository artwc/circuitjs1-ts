# Circuit file format

The plain-text circuit format, one record per line, that Circuit Simulator reads.

- Parser: [`ts/src/io/CircuitLoader.ts`](../ts/src/io/CircuitLoader.ts)
- Base element: [`ts/src/core/CircuitElm.ts`](../ts/src/core/CircuitElm.ts)
- One parser per element: `ts/src/elements/<category>/<Name>Elm.ts`, named in each section below

Everything here was checked against that code, so generating a file does not require
reading the upstream Java. Where a field is optional, the constructor reads it inside a
`try`/guarded block; that is noted per element.

## 0. Why text, when this project writes XML

This project reads both this format and XML, but it only *writes* XML
(`ts/src/io/CircuitXMLSerializer.ts`, through `CirSim.dumpCircuit()`). Older builds are the
constraint:

| Format | This project, and other current builds | Older builds |
| --- | --- | --- |
| legacy text | reads | reads |
| XML | reads | **fails** |

So a generated text file loads everywhere; a generated XML file only loads on recent
builds. Text is a read-only format here: the reader was kept when writing moved to XML, so
this document describes the reader's grammar, never a writer's habits.

## 1. Lines and tokens

### 1.1 Splitting

`readCircuitText()` splits the file on `\r\n`, `\n`, or `\r`. Lines that are empty after
splitting are skipped.

### 1.2 Tokenising

```ts
const st = new StringTokenizer(line, " +\t\n\r\f");
```

The delimiter set is space, `+`, tab, LF, CR, FF. Consequences, in order of how often they
bite:

- **`+` is a separator, never part of a field.** This is the single most important rule in
  the format.
- Runs of delimiters collapse; leading and trailing ones are ignored.
- No quoting, no comments, no escape at the token level. Escaping (§3) is applied by
  individual fields, after tokenising.

### 1.3 One record per line

Every dispatch branch `break`s out of the token loop, and the loop `break`s again at the
end, so a line can never produce two records.

### 1.4 Dispatch on the first token

Dispatch is on the first character of the first token, in this order:

| First char | Meaning | Handled by |
| --- | --- | --- |
| `o` | scope | `Scope.undump()` |
| `h` | hint | `readHint()` |
| `$` | options / header | `readOptions()` (§2) |
| `!` | custom logic model | `CustomLogicModel.undumpModel()` |
| `%` `?` `B` | ignored ("afilter-specific") | skipped silently |
| `0`-`9` | decimal type for a model or element | see below |
| `34` | diode model | `DiodeModel.undumpModel()` |
| `32` | transistor model | `TransistorModel.undumpModel()` |
| `38` | adjustable / slider | `new Adjustable(st, app)` |
| `.` | subcircuit model | `SubcircuitModel.undumpModel()` |
| anything else | circuit element | §4 |

A token starting with a digit is parsed as a decimal integer first, so single-character
dump types can never be digits.

### 1.5 Element line

```
<type> <x> <y> <x2> <y2> <flags> [type-specific fields...]
```

`x`, `y`, `x2`, `y2` and `flags` are integers. All five are parsed with
`parseIntStrict()`, which throws on an unparseable token — see 1.7.

Failure modes, all per-line and all silent to the user:

- Unknown type: logs `unrecognized dump type: <token>` and skips the rest of the line.
- Any exception while building the element (bad number, missing token, …): logs
  `exception while undumping …`, sets `consoleExceptionOccurred`, drops just that element.

Nothing is rolled back, so a malformed line leaves the circuit without that element rather
than failing the load.

### 1.6 The type token

A type below 128 is written as a single character; 128 and above as a decimal integer.
The reader decides by looking at the first character of the token, not by its length, so
the two encodings cannot collide. There are about 140 registered types; `getDumpType()` in
each `ts/src/elements/<category>/<Name>Elm.ts` is the authority for any given one.

### 1.7 Numbers

Doubles are plain decimal or `E`-notation, parsed with `parseFloat()`. One caveat that
matters when generating files: `parseIntStrict`/`parseFloatStrict`
([`ts/src/util/NumberParse.ts`](../ts/src/util/NumberParse.ts)) only throw when the *whole* token is
unparseable. JavaScript's `parseInt`/`parseFloat` stop at the first bad character, so
`1000k` silently parses as `1000`, where Java would have thrown. Do not rely on
truncation to produce an error.

> **Gotcha.** Never emit an exponent containing `+`. JavaScript renders `1e21` as `1e+21`,
> and `+` splits the token: the value becomes `1e`, which fails to parse, and every later
> field on that line shifts one position left. Java's number formatting never emits `+`
> here, so upstream files are unaffected — this hazard is specific to generators written
> in JavaScript.

## 2. Options line `$`

```
$ <flags> <maxTimeStep> <iterCount> <currentBar> <voltageRange> [<powerBar> <minTimeStep>]
```

Reader: `readOptions()` in [`ts/src/io/CircuitLoader.ts`](../ts/src/io/CircuitLoader.ts).

| # | Field | Type | Notes |
| --- | --- | --- | --- |
| 1 | `flags` | int | bits below |
| 2 | `maxTimeStep` | double, s | sets both `maxTimeStep` and `timeStep` |
| 3 | `iterCount` | double | simulation speed, converted to the speed slider (below) |
| 4 | `currentBar` | int 0-100 | current-display slider |
| 5 | `voltageRange` | double | `CircuitElm.voltageRange` |
| 6 | `powerBar` | int 0-100 | **optional**, inside one `try` with 7 |
| 7 | `minTimeStep` | double, s | **optional**, inside the same `try` |

Fields 6 and 7 share a single `try` block, so they are all-or-nothing: emit both or neither.

Flag bits (`readCircuitFlags()`):

| Bit | Value | Meaning |
| --- | --- | --- |
| 0 | 1 | show current dots |
| 1 | 2 | small grid |
| 2 | 4 | **inverted** — set = do *not* show voltage colours |
| 3 | 8 | show power |
| 4 | 16 | **inverted** — set = do *not* show values |
| 5 | 32 | unused in this format (comment: "linear scale in afilter") |
| 6 | 64 | adaptive timestep |
| 7 | 128 | auto-DC on reset |

Speed: the reader does `speedBar = trunc(ln(10 * iterCount) * 24 + 61.5)`. To land on a
given slider value `s`, emit `iterCount = 0.1 * exp((s - 61.5) / 24)`; `trunc` means the
result can be one bar off.

Real example, `tests/fullrect.txt:1`:

```
$ 1 0.000005 10.20027730826997 53 5 50
```

## 3. String escaping

[`ts/src/models/CustomLogicModel.ts`](../ts/src/models/CustomLogicModel.ts) holds the only escaping
mechanism in the format. Fields opt in individually — there is no file-wide escaping.

`escape(s)`, applied in this order:

| Char | Becomes | | Char | Becomes |
| --- | --- | --- | --- | --- |
| (empty string) | `\0` | | `=` | `\q` |
| `\` | `\\` | | `#` | `\h` |
| LF | `\n` | | `&` | `\a` |
| space | `\s` | | CR | `\r` |
| `+` | `\p` | | | |

`unescape(s)`: `\0` alone means the empty string. Otherwise scan left to right, mapping
`n r s p q h a` back to their characters; **any other character after a backslash is passed
through literally with the backslash removed**, which is how `\\` decodes to `\`.

> **Gotchas.** Tab and form feed are token delimiters but are *not* escaped — never put a
> tab in a string field. `unescape` throws on a string ending in a lone backslash. Some
> fields still accept a legacy unescaped form gated on a flag bit; those are called out
> per element.

## 4. Elements

`<x> <y> <x2> <y2>` is in screen pixels; the loader does not snap to a grid. Flags listed
for each element are the ones this format uses; runtime-only flags are omitted.

### `w` Wire — [`ts/src/elements/wiring/WireElm.ts`](../ts/src/elements/wiring/WireElm.ts)

```
w <x> <y> <x2> <y2> <f>
```

No extra fields. Flags: `SHOWCURRENT=1`, `SHOWVOLTAGE=2`, `SHOW_BUS_VALUE=4`,
`SHOW_BUS_VALUE_HEX=8`. `busWidth` has no text field — text wires are always 1 bit.

Example: `w 304 64 304 128 0`

### `r` Resistor — [`ts/src/elements/passive/ResistorElm.ts`](../ts/src/elements/passive/ResistorElm.ts)

```
r <x> <y> <x2> <y2> <f> <resistance>
```

`resistance` in ohms, **required** — no `try`, so a missing token drops the element. No
flags.

Example: `r 96 112 192 112 0 1000`

### `c` Capacitor — [`ts/src/elements/passive/CapacitorElm.ts`](../ts/src/elements/passive/CapacitorElm.ts)

```
c <x> <y> <x2> <y2> <f> <capacitance> <voltdiff> [<initialVoltage> [<seriesResistance>]]
```

| # | Field | Required |
| --- | --- | --- |
| 1 | `capacitance` (F) | yes |
| 2 | `voltdiff` (V, saved state) | yes |
| 3 | `initialVoltage` (V on reset) | optional `try`, default `1e-3` |
| 4 | `seriesResistance` (ohms) | only if `flags & FLAG_RESISTANCE` |

Flags: `FLAG_BACK_EULER=2` (clear = trapezoidal), `FLAG_RESISTANCE=4`. Set
`FLAG_RESISTANCE` if you emit field 4, or it is ignored.

`PolarCapacitor` (type `209`) appends `maxNegativeVoltage` (V), required.

### `l` Inductor — [`ts/src/elements/passive/InductorElm.ts`](../ts/src/elements/passive/InductorElm.ts)

```
l <x> <y> <x2> <y2> <f> <inductance> <current> [<initialCurrent> <saturationCurrent>]
```

Fields 3 and 4 share one guarded block — emit both or neither. `saturationCurrent` 0 means
linear. Flag: `FLAG_BACK_EULER=2`.

### `v` Voltage — [`ts/src/elements/source/VoltageElm.ts`](../ts/src/elements/source/VoltageElm.ts)

```
v <x> <y> <x2> <y2> <f> <waveform> <frequency> <maxVoltage> <bias> <phaseShift> <dutyCycle>
```

| # | Field | Type | Default |
| --- | --- | --- | --- |
| 1 | `waveform` | int | 0 |
| 2 | `frequency` | Hz | 40 |
| 3 | `maxVoltage` | V, **amplitude** (not peak-to-peak) | 5 |
| 4 | `bias` | V, DC offset | 0 |
| 5 | `phaseShift` | **radians** | 0 |
| 6 | `dutyCycle` | 0..1 | 0.5 |

All six are optional as a suffix but always emit all six.

Waveforms: `DC=0`, `AC=1`, `SQUARE=2`, `TRIANGLE=3`, `SAWTOOTH=4`, `PULSE=5`, `NOISE=6`,
`VAR=7`.

Flags: `FLAG_COS=2` (legacy — on load it is cleared and `phaseShift` forced to pi/2; never
emit), `FLAG_PULSE_DUTY=4` (**must** be set for `PULSE`, otherwise the loader overrides
`dutyCycle`), `FLAG_CIRCLE_SYMBOL=8`, `FLAG_SHOW_VOLTAGE=16`, `FLAG_SHOW_VOLTAGE_RAIL=64`.
`FLAG_TIME_SPEC=32` is declared but nothing reads it (see §8).

`DCVoltage` and `ACVoltage` are UI conveniences; both dump as `v`. `riseTime` and
`internalResistance` have no text field.

Example: `v 96 256 96 112 0 1 40 5 0 0 0.5` (AC, 40 Hz, 5 V)

### `R` Rail — [`ts/src/elements/source/RailElm.ts`](../ts/src/elements/source/RailElm.ts)

Same field list as `v`. One post only: `x2,y2` positions the label, it is not a terminal.
Extra flag: `FLAG_CLOCK=1`. `ACRail` and `SquareRail` also dump as `R`.

Example: `R 240 56 240 24 0 0 40 10 0 0 0.5` (+10 V DC rail)

### `g` Ground — [`ts/src/elements/wiring/GroundElm.ts`](../ts/src/elements/wiring/GroundElm.ts)

```
g <x> <y> <x2> <y2> <f> [<symbolType>]
```

`symbolType` optional, default 0: `0`=Earth, `1`=Chassis, `2`=Signal, `3`=Common. Flag
`FLAG_OLD_STYLE=1` makes it an explicit 0 V source — legacy, do not emit. One post.

### `s` Switch — [`ts/src/elements/switch/SwitchElm.ts`](../ts/src/elements/switch/SwitchElm.ts)

```
s <x> <y> <x2> <y2> <f> <position> <momentary> [<label>]
```

`position`: `0` = closed, `1` = open. `momentary`: `true`/`false`. `label` is read only if
`flags & FLAG_LABEL`, escaped. Flags: `FLAG_IEC=2`, `FLAG_LABEL=4`. `keyShortcut` and
`resistance` have no text field.

(`L` LogicInput reuses this line, then reads an optional `<hiV> <loV>` pair — default `5`
and `0`. Extra flags: `FLAG_TERNARY=1`, `FLAG_NUMERIC=2`. For the *legacy* `true`/`false`
form of `position`, switches and logic inputs read the two words the other way round, so
prefer the numeric `0`/`1` form.)

Example: `s 352 208 400 208 0 1 false`

### `S` Switch2 — [`ts/src/elements/switch/Switch2Elm.ts`](../ts/src/elements/switch/Switch2Elm.ts)

Parent fields of `s`, then `<link>` (int, required; 0 = unlinked) and `<throwCount>` (int,
optional, default 2). Extra flag: `FLAG_CENTER_OFF=1`. Post count is `1 + throwCount`.

### `d` Diode — [`ts/src/elements/semiconductor/DiodeElm.ts`](../ts/src/elements/semiconductor/DiodeElm.ts)

Two variants, chosen by `FLAG_MODEL`:

- **modern** (`FLAG_MODEL` set): `d <x> <y> <x2> <y2> <f> <modelName>` — escaped.
- **legacy** (`FLAG_MODEL` clear): `<fwdrop>` (V), read only if `FLAG_FWDROP`, default
  `0.805904783`.

Flags: `FLAG_FWDROP=1`, `FLAG_MODEL=2`. Built-in model names: `default`, `default-led`,
`zener-<V>`, `fwdrop=<V>`. Any other name needs a preceding `34` line (§5).

Example: `d 304 128 368 192 2 default`

### `162` LED — [`ts/src/elements/semiconductor/LEDElm.ts`](../ts/src/elements/semiconductor/LEDElm.ts)

```
162 <x> <y> <x2> <y2> <f> <diode fields...> <colorR> <colorG> <colorB> [<maxBrightnessCurrent>]
```

The diode fields come first (model name if `FLAG_MODEL`, else fwdrop if `FLAG_FWDROP`, else
nothing). RGB are 0..1, all three required. `maxBrightnessCurrent` optional, default `.01`.
With neither flag set the loader synthesises `fwdrop = 2.1024259`.

Example: `162 176 96 176 192 2 default-led 1 0 0 0.01`

### `i` Current source — [`ts/src/elements/source/CurrentElm.ts`](../ts/src/elements/source/CurrentElm.ts)

```
i <x> <y> <x2> <y2> <f> <currentValue> [<maxVoltage>]
```

`currentValue` (A) is forced to `.01` if zero or absent. `maxVoltage` is the compliance
limit, 0 = ideal. No flags.

### `207` Labeled node — [`ts/src/elements/wiring/LabeledNodeElm.ts`](../ts/src/elements/wiring/LabeledNodeElm.ts)

```
207 <x> <y> <x2> <y2> <f> <text>
```

- **modern** (`FLAG_ESCAPE` set): the rest of the line is one escaped token.
- **legacy** (clear): all remaining tokens joined with single spaces.

Flags: `FLAG_INTERNAL=1`, `FLAG_ESCAPE=4`, `FLAG_ROTATE_TEXT=8`. `busWidth` has no text
field.

> **Gotcha.** The legacy form silently loses `+`. `tests/fullrect.txt:9` is
> `207 304 64 304 16 0 in+`, which loads as the label `in`. Always set `FLAG_ESCAPE` and
> write a literal `+` as `\p`.

Nodes sharing a label are electrically connected — this is what makes label-based
connection possible without routing wires.

### `t` Transistor — [`ts/src/elements/semiconductor/TransistorElm.ts`](../ts/src/elements/semiconductor/TransistorElm.ts)

```
t <x> <y> <x2> <y2> <f> <pnp> <vbc> <vbe> <beta> [<modelName>]
```

`pnp`: `1` = NPN, `-1` = PNP, required, read outside the guarded block. Fields 3-6 share
one guarded block; `modelName` defaults to `default` and is escaped.

Node order: 0 = base, 1 = collector, 2 = emitter. Flags: `FLAG_FLIP=1`, `FLAG_CIRCLE=2`.

> **Naming trap.** Upstream's Java field names call these two tokens `lastvbe` /
> `lastvbc`, but the on-disk order is vbc then vbe — i.e. `volts[0]-volts[1]` first,
> then `volts[0]-volts[2]`. The TS port documents this at the read site. Trust the
> electrical meaning, not the old field names.

Example: `t 224 240 304 240 0 1 0 0 100`

### `a` Op-amp — [`ts/src/elements/analog/OpAmpElm.ts`](../ts/src/elements/analog/OpAmpElm.ts)

```
a <x> <y> <x2> <y2> <f> <maxOut> <minOut> <gbw> <volts0> <volts1> [<gain>]
```

`gbw` **has no effect** — kept for format compatibility, conventionally `1e6`.
`volts0`/`volts1` are saved state for the `-` and `+` inputs.

Flags: `FLAG_SWAP=1`, `FLAG_SMALL=2`, `FLAG_LOWGAIN=4`, `FLAG_GAIN=8`.

> **Gotcha.** Without `FLAG_GAIN`, any `<gain>` you write is ignored. If you supply a gain,
> set bit 8.

Node order: 0 = `-` in, 1 = `+` in, 2 = out.

### `x` Text — [`ts/src/elements/graphic/TextElm.ts`](../ts/src/elements/graphic/TextElm.ts)

```
x <x> <y> <x2> <y2> <f> <size> <escapedText>
```

`size` is the font point size, required. The legacy variant (no `FLAG_ESCAPE`) joins the
remaining tokens and rewrites `%2b`/`%2B` as `+`. A literal `\n` inside unescaped text is a
line break.

Flags: `FLAG_CENTER=1` (declared, not implemented), `FLAG_BAR=2`, `FLAG_ESCAPE=4`. No
posts — a text element connects to nothing. `color` has no text field.

### `p` Probe — [`ts/src/elements/meter/ProbeElm.ts`](../ts/src/elements/meter/ProbeElm.ts)

```
p <x> <y> <x2> <y2> <f> [<meter> <scale> <resistance>]
```

All three share one guarded block.

Meters: `VOL=0`, `RMS=1`, `MAX=2`, `MIN=3`, `P2P=4`, `BIN=5`, `FRQ=6`, `PER=7`, `PWI=8`,
`DUT=9`, `AVG=10`. Scales: `AUTO=0`, `1=1`, `MILLI=2`, `MICRO=3`. Flags:
`FLAG_SHOWVOLTAGE=1`, `FLAG_CIRCLE=2` (new probes default to 3).

### `O` Output — [`ts/src/elements/meter/OutputElm.ts`](../ts/src/elements/meter/OutputElm.ts)

```
O <x> <y> <x2> <y2> <f> [<scale>]
```

`scale` optional, default 0. Flags: `FLAG_VALUE=1` (show the number instead of the word
"out"), `FLAG_FIXED=2`. One post.

### `174` Potentiometer — [`ts/src/elements/passive/PotElm.ts`](../ts/src/elements/passive/PotElm.ts)

```
174 <x> <y> <x2> <y2> <f> <maxResistance> <position> <sliderText...>
```

`maxResistance` (ohms) and `position` (0..1) required. Flags: `FLAG_SHOW_VALUES=1`,
`FLAG_FLIP=2`, `FLAG_FLIP_OFFSET=4`. Three posts: `point1`, `point2`, wiper.

> **Gotcha.** `sliderText` uses the legacy join-the-rest form, **not** `unescape`. Do not
> escape it; it must be the last field on the line, and it cannot contain `+` or a tab.

### `159` Analog switch — [`ts/src/elements/switch/AnalogSwitchElm.ts`](../ts/src/elements/switch/AnalogSwitchElm.ts)

```
159 <x> <y> <x2> <y2> <f> [<r_on> <r_off> <threshold>]
```

One guarded block; defaults `20`, `1e10`, `2.5`. Flags: `INVERT=1`, `PULLDOWN=2` (on by
default for new elements), `FLIPPED_X=4`, `FLIPPED_Y=8`, `FLIPPED=16`. Three posts: two
signal, one control.

## 5. Non-element records

### `$` options

See §2.

### `!` custom logic model

```
! <name> <flags> <inputs> <outputs> <infoText> <rules>
```

All strings escaped. `inputs`/`outputs` are comma-separated. `FLAG_SCHMITT=1`.

### `34` diode model

```
34 <name> <flags> <satCurrent> <seriesResistance> <emissionCoefficient> <breakdownVoltage> [<forwardCurrent>]
```

`FLAGS_SIMPLE=1`. `forwardCurrent` optional. **Must precede** any `d`/`162` line that names
it: the element resolves its model at construction.

### `32` transistor model

13 required fields, then two all-or-nothing optional blocks (junction capacitances;
transit times). Several fields are stored as **reciprocals** (`invRollOffF` = 1/IKF,
`invEarlyVoltF` = 1/VAF), so do not paste datasheet values directly.

### `38` adjustable / slider

```
38 <elmIndex> [F<flags>] <editItem...> <minValue> <maxValue> [<sharedIndex>] <sliderText> <sliderStep>
```

[`ts/src/ui/controls/Adjustable.ts`](../ts/src/ui/controls/Adjustable.ts). `elmIndex` is a **0-based index into the
element list, in file order**; `-1` ends the adjustable list. The `F`-prefixed flag token
is absent in old files. `sharedIndex` is read only when `FLAG_SHARED=1`. `sliderText` is
escaped and `sliderStep` is read unconditionally, so always emit both. `FLAG_LOG=2`.

Because the index counts elements, `38` lines must come **after** the elements they refer
to, and inserting an element anywhere above one silently re-points the slider.

### `o` scope

```
o <elmIndex> <speed> <value> <flags> <scaleV> <scaleA> ...
```

`elmIndex` -1 ends parsing. `flags` accepts a leading `x` for hexadecimal. The tail
branches on `FLAG_PLOTS` (4096). Values are the `Scope.VAL_*` constants in
[`ts/src/scope/Scope.ts`](../ts/src/scope/Scope.ts). Same ordering rule as `38`.

### `h` hint

```
h <hintType> <hintItem1> <hintItem2>
```

Three integers; the items are element indices.

### `.` subcircuit model

```
. <name> <flags> <sizeX> <sizeY> <extCount> (<label> <node> <pos> <side>)x extCount <nodeList> <elmDump>
```

Read by `SubcircuitModel.undumpModel()`; the trailing element dump is parsed with the same
element grammar.

### `%` `?` `B`

Skipped silently. Reserved by the "afilter" variant.

## 6. Terminals and geometry

Connectivity in this format is **coordinate coincidence**: two posts at the same `(x, y)` are the
same node. Nothing else joins them — not proximity, not a wire crossing, not the order of lines. So
a generator has to know exactly where each element's posts land, and must be able to compute it.

### 6.1 Grid

`gridSize = 16`, and [`CirSim.snapGrid()`](../ts/src/core/CirSim.ts) is `(v + 7) & ~15` — round to the
nearest multiple of 16. Place everything on multiples of 16. Elements with a snapped body
(pot, switch2) want multiples of 32 so their posts stay on the grid.

### 6.2 Post positions by element

| Element | Posts | Positions |
| --- | --- | --- |
| `w` `r` `c` `l` `v` `d` `162` `i` `p` `s` | 2 | 0 = `(x,y)`, 1 = `(x2,y2)` |
| `R` `g` `O` `207` | 1 | 0 = `(x,y)`; `(x2,y2)` only places the label |
| `t` | 3 | 0 = base = `(x,y)`; 1 = collector; 2 = emitter (both offset from `(x2,y2)`) |
| `a` | 3 | 0 = `-` in; 1 = `+` in (both offset from `(x,y)`); 2 = out = `(x2,y2)` |
| `174` | 3 | 0 = `(x,y)`; 1 = `(x2,y2)` *after snapping*; 2 = wiper (offset from the midpoint) |
| `159` | 3 | 0 = `(x,y)`; 1 = `(x2,y2)`; 2 = control (offset from the midpoint) |
| `S` | `1 + throwCount` | 0 = `(x,y)`; 1..n = ways, offset from `(x2,y2)` |
| `x`, boxes | 0 | not connected to anything |

Probe (`p`) is a genuine two-terminal element in this build: it measures `nodes[0] - nodes[1]`.
Both ends must be placed somewhere.

### 6.3 The perpendicular offset

Every offset above uses one helper, from [`ts/src/core/CircuitElm.ts`](../ts/src/core/CircuitElm.ts):

```ts
const gx = b.y - a.y, gy = a.x - b.x;
g /= Math.sqrt(gx*gx + gy*gy);          // g is in pixels; the vector is normalised
c.x = Math.floor(a.x*(1-f) + b.x*f + g*gx + .48);
c.y = Math.floor(a.y*(1-f) + b.y*f + g*gy + .48);
```

Three things to copy exactly:

- the perpendicular of `a→b` is `(b.y - a.y, a.x - b.x)`, i.e. `b→a` rotated — not `(-dy, dx)`;
- `g` is a **pixel** distance, divided by the segment length;
- rounding is `floor(v + 0.48)`, not `round`, so `v` rounds down until it reaches `.52`. One pixel
  off silently detaches the terminal.

### 6.4 Transistor, op-amp, pot, analog switch

With `u` the unit perpendicular of the element's own `(x,y)->(x2,y2)` segment and
`d = sign(y2-y)`, or `sign(x2-x)` when `y2 == y` (this is `dsign`; `FLAG_FLIP=1` negates it):

```
t  q = 16 * d * pnp                     // pnp = +1 NPN, -1 PNP
   collector = (x2,y2) + q*u
   emitter   = (x2,y2) - q*u

a  h = 8 * s * d, negated by FLAG_SWAP   // s = 2, or 1 with FLAG_SMALL
   - in = (x,y) + h*u
   + in = (x,y) - h*u
   out  = (x2,y2)

174  body length L = 32 * ceil(|dxy| / 32) on the major axis, and (x2,y2) is rewritten to
     (x ± L, y) or (x, y ± L) — the coordinate you write is a hint, not the final value.
     The wiper keeps the offset you asked for: for a horizontal pot it lands at
     (x + L/2, y + (y2 - y)); for a vertical one at (x + (x2 - x), y + L/2).
     With matching coordinates (offset 0) it falls back to ±16 by FLAG_FLIP_OFFSET.

159  control = midpoint(lead1, lead2) - 16*u     // with flags = 0
```

Worked example — `t 224 240 304 240 0 1 0 0 100` is horizontal NPN: `d = +1`, `pnp = +1`,
`u = (0,-1)`, so the collector post is `(304, 224)` and the emitter post is `(304, 256)`. A wire
written as `w 304 224 368 224 0` starts exactly on the collector.

`S` (switch2): way `i` of `n` sits at `(x2,y2) + hs*u` where
`hs = -16 * (i - floor((n-1)/2))`, except that `n = 2, i = 0` uses `+16`.

These formulas were checked by re-deriving the post positions of every `t`, `a`, `174` and `159`
line in `ts/public/circuits/` and confirming the result lands on another element's endpoint: 335
elements, no misses.

### 6.5 Two ways to connect a net

1. **Wires.** `w` is itself a two-terminal element: a wire joins whatever its two endpoints touch,
   and joins nothing in its middle. A wire that crosses another wire without sharing an endpoint
   does not connect — there is no implicit junction on the canvas either.
2. **Labels.** A `207` element with `FLAG_ESCAPE=4` and the net name as its escaped text joins every
   other label with the same name, wherever it sits. This needs no routing at all.

For generated circuits the second is far more robust: put one label at each terminal, at the exact
post coordinate, and skip wires entirely. That removes the whole class of "the file loads but
nothing is connected" bugs, because a label is either on the post or it is not.

### 6.6 Ground is mandatory

The solver has no datum without it. A circuit with no ground still loads and still runs, but
`SimulationManager` sets `railsWithoutGround` and
[`UIManager`](../ts/src/ui/UIManager.ts) only warns; every absolute voltage is then meaningless.
Emit one `g` on the net that must be 0 V, and preferably put a `207` label named `gnd` on that same
coordinate so the net is visible in the file.

### 6.7 Check the result

Load the file and read voltages back — a text file that parses proves only that the grammar is
right, not that anything is connected. `?ctz=<lz-string of the file>` loads without a server round
trip, and [`ts/src/io/JSInterface.ts`](../ts/src/io/JSInterface.ts) exposes the running simulation for
reading node voltages back out.

## 7. Generator checklist

Grammar:

1. The first line is the `$` options line.
2. Model lines (`!`, `34`, `32`, `.`) before any element that references them.
3. Element lines in the order that defines their indices — `38` and `o` reference elements
   by 0-based position in this list.
4. `o` and `38` lines after the elements they reference.
5. Never emit a bare `+`, a tab, or an unescaped space inside a field. Escape string fields
   with `escape()` — **except** `PotElm.sliderText`, which uses the legacy form.
6. Never emit a number containing `+` (§1.7).
7. The file must not start with `<`, or it is routed to the XML reader instead.
8. A file may be truncated anywhere: a bad line costs you that element, not the load.

Topology — the steps that decide whether the circuit *works*:

9. Put every coordinate on a multiple of 16 (§6.1).
10. Compute each element's posts with §6.2-6.4. Do not assume a multi-post element's terminals are
    at its two coordinates.
11. Attach one `207` label per terminal, at the exact post coordinate, instead of routing wires
    (§6.5). Same label text means same node.
12. Emit exactly one `g` on the 0 V net (§6.6). No ground, no datum.
13. Load the result and read a voltage back (§6.7). A file that parses is not a circuit that works.

## 8. Known unknowns

Recorded rather than guessed:

- `VoltageElm.FLAG_TIME_SPEC` (32) is declared at [`ts/src/elements/source/VoltageElm.ts`](../ts/src/elements/source/VoltageElm.ts)
  but nothing reads it. Effect unknown.
- `TransistorModel` flags have no named constants; the bit meanings are undocumented.
- These exist only in XML, with no text field in this build: `WireElm.busWidth`,
  `LabeledNodeElm.busWidth`, `VoltageElm.riseTime` / `internalResistance`,
  `SwitchElm.keyShortcut` / `resistance`, `PotElm.link`, `TextElm.color`, scope trigger
  settings, `SimulationManager.solverType`.
- Field orders for elements whose parser uses the legacy "join the rest" form (labels,
  pot slider text, text elements) cannot be extended with later fields without changing
  that field's meaning.
