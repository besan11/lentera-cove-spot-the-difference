# Lentera Cove — design notes

One harbour, painted twice. The left panel is the truth; the right panel is
the same procedural scene with a set of difference ids switched on. Because
both panels come from one painter, they can never drift apart anywhere the
design did not intend — every visible difference is a planted, findable lie
with a known centre and radius, and clicks are tested against that list.

## The fifteen lies

Tower flag colour, clock time, lighthouse lamp colour, a window going dark,
stall awning stripes, the pier cat, sail stripe colour, a missing lantern,
a misspelled fish sign, chimney smoke shape, umbrella colours, an extra
bird, buoy repaint, a missing barrel, curtain colour. They are spread over
the whole frame — sky, rooftops, street, pier, water — so the hunt scans the
full picture instead of camping in one corner. Each level rotates the list
by five, so Harbor Dusk, Market Noon and Lantern Night hide different sets
even at the same difficulty.

## Difficulty that raises

Casual asks for 8 with no clock and generous click radius. Classic asks for
12 in three minutes; a wrong click costs 5 seconds. Expert asks for all 15
in two and a half minutes with a tighter radius and 8-second penalties.
Hints are limited (5/3/2), cost 75 points, and only narrow the search to a
flickering ring — they never mark the spot for you.

## Feel

A find blooms a numbered teal marker on both panels at once, bursts sparks,
floats the points, and raises the streak multiplier (up to x10). The counter
of how many still hide is the biggest number on screen. Under 20 seconds the
clock pulses red and the last ten seconds tick. The zoom lens magnifies the
real scene canvas 2.1x, so inspecting closely is a genuine tool, not a
picture of one. Sound is synthesized WebAudio — find chimes climb with the
streak.

## Honest limits

The scene is one harbour repainted in three lights rather than three
different places; variety comes from palette, sky, and which lies are
planted. Differences are toggles on fixed elements, so a player who replays
a level will memorise positions — the rotation across levels and
difficulties is the mitigation. There is no save file; a run is one sitting.
