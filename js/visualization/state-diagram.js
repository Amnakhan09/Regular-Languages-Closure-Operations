// ============================================
// STATE DIAGRAM VISUALIZATION
// Adaptive layout and collision-aware SVG paths
// ============================================

export function renderStateDiagram(dfa) {
    const container = document.getElementById("stateDiagram");

    if (!container) {
        console.error("State diagram container not found.");
        return;
    }

    const states = [...dfa.states];

    if (!states.length) {
        container.innerHTML = "<p>No states to display.</p>";
        return;
    }

    const escapeXML = value => String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");

    const distance = (a, b) =>
        Math.hypot(a.x - b.x, a.y - b.y);

    const point = (x, y) => ({ x, y });

    const add = (a, b, scale = 1) =>
        point(a.x + b.x * scale, a.y + b.y * scale);

    const unit = (a, b) => {
        const length = distance(a, b) || 1;

        return point(
            (b.x - a.x) / length,
            (b.y - a.y) / length
        );
    };

    const perpendicular = v => point(-v.y, v.x);

    const rotate = (v, angle) => point(
        v.x * Math.cos(angle) - v.y * Math.sin(angle),
        v.x * Math.sin(angle) + v.y * Math.cos(angle)
    );

    const xy = p => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

    // ============================================
    // ADAPTIVE STATE POSITIONING
    // ============================================

    const initialIndex = states.indexOf(dfa.initialState);

    if (initialIndex > 0) {
        states.unshift(...states.splice(initialIndex, 1));
    }

    const radius = Math.max(
        38,
        Math.ceil(
            Math.max(...states.map(s => String(s).length))
            * 4.5 + 12
        )
    );

    const gap = Math.max(165, radius * 2 + 78);
    const n = states.length;
    const circular = n >= 4;

    const ringRadius = circular
        ? Math.max(235, gap / (2 * Math.sin(Math.PI / n)))
        : 0;

    const rx = ringRadius * 1.15;
    const ry = ringRadius;
    const margin = radius + 145;

    const width = circular
        ? Math.ceil(2 * (rx + margin))
        : Math.max(700, (n - 1) * gap + margin * 2);

    const height = circular
        ? Math.ceil(2 * (ry + margin))
        : Math.max(420, margin * 2 + 45);

    const center = point(width / 2, height / 2);
    const positions = new Map();

    states.forEach((state, i) => {

        const angle = Math.PI + i * 2 * Math.PI / n;

        const p = circular

            ? point(
                center.x + rx * Math.cos(angle),
                center.y + ry * Math.sin(angle)
            )

            : point(
                center.x + (i - (n - 1) / 2) * gap,
                center.y
            );

        positions.set(state, p);
    });

    // ============================================
    // GROUP TRANSITIONS
    // ============================================

    const transitions = [];
    const bySource = new Map();

    for (const from of states) {

        const destinations = new Map();

        bySource.set(from, destinations);

        for (const symbol of dfa.alphabet) {

            const to = dfa.getNextState(from, symbol);

            if (!positions.has(to)) continue;

            if (!destinations.has(to)) {

                const edge = {
                    from,
                    to,
                    symbols: []
                };

                destinations.set(to, edge);
                transitions.push(edge);
            }

            destinations.get(to).symbols.push(symbol);
        }
    }

    // ============================================
    // BEZIER CURVE HELPERS
    // ============================================

    const quadratic = (a, b, c, t) => point(
        (1 - t) ** 2 * a.x
        + 2 * (1 - t) * t * b.x
        + t ** 2 * c.x,

        (1 - t) ** 2 * a.y
        + 2 * (1 - t) * t * b.y
        + t ** 2 * c.y
    );

    const cubic = (a, b, c, d, t) => point(
        (1 - t) ** 3 * a.x
        + 3 * (1 - t) ** 2 * t * b.x
        + 3 * (1 - t) * t ** 2 * c.x
        + t ** 3 * d.x,

        (1 - t) ** 3 * a.y
        + 3 * (1 - t) ** 2 * t * b.y
        + 3 * (1 - t) * t ** 2 * c.y
        + t ** 3 * d.y
    );

    const sample = fn =>
        Array.from({ length: 31 }, (_, i) => fn(i / 30));

    const segmentDistance = (p, a, b) => {

        const dx = b.x - a.x;
        const dy = b.y - a.y;

        const t = Math.min(
            1,
            Math.max(
                0,
                ((p.x - a.x) * dx + (p.y - a.y) * dy)
                / (dx * dx + dy * dy || 1)
            )
        );

        return distance(
            p,
            point(a.x + t * dx, a.y + t * dy)
        );
    };

    const routes = [];

    // ============================================
    // INITIAL STATE ARROW
    // ============================================

    const initial = positions.get(dfa.initialState);

    const initialArrow = initial ? [
        point(initial.x - radius - 60, initial.y),
        point(initial.x - radius - 4, initial.y)
    ] : null;

    // ============================================
    // SELF LOOP ROUTING
    // ============================================

    function makeLoop(edge) {

        const p = positions.get(edge.from);

        const outward = circular
            ? unit(center, p)
            : point(0, -1);

        const direction =
            edge.from === dfa.initialState && circular

                ? rotate(outward, Math.PI / 3)
                : outward;

        const side = perpendicular(direction);

        const start = add(
            add(p, direction, radius * 0.8),
            side,
            -radius * 0.6
        );

        const end = add(
            add(p, direction, radius * 0.8 + 2),
            side,
            radius * 0.6
        );

        const c1 = add(
            add(p, direction, radius + 100),
            side,
            -radius - 32
        );

        const c2 = add(
            add(p, direction, radius + 100),
            side,
            radius + 32
        );

        const fn = t => cubic(start, c1, c2, end, t);

        return {
            edge,
            fn,
            samples: sample(fn),
            path: `M ${xy(start)}
                   C ${xy(c1)} ${xy(c2)} ${xy(end)}`,
            side: direction
        };
    }

    // ============================================
    // COLLISION-AWARE TRANSITION ROUTING
    // ============================================

    function makeRoute(edge) {

        const a = positions.get(edge.from);
        const b = positions.get(edge.to);

        const direction = unit(a, b);
        const normal = perpendicular(direction);

        const midpoint = point(
            (a.x + b.x) / 2,
            (a.y + b.y) / 2
        );

        const length = distance(a, b);

        const reciprocal =
            bySource.get(edge.to)?.has(edge.from);

        const bend = Math.max(65, radius * 1.45);

        // Opposite directions get separate curves.

        const offsets = reciprocal

            ? [
                bend,
                bend * 1.7,
                bend * 2.6,
                length * 0.45,
                length * 0.7
            ]

            : [
                0,
                bend,
                -bend,
                bend * 1.8,
                -bend * 1.8,
                length * 0.45,
                -length * 0.45,
                length * 0.7,
                -length * 0.7
            ];

        let best;

        for (const offset of [...new Set(offsets)]) {

            const control = add(midpoint, normal, offset);

            const start = add(
                a,
                unit(a, control),
                radius + 1
            );

            const end = add(
                b,
                unit(b, control),
                radius + 4
            );

            const fn = t =>
                quadratic(start, control, end, t);

            const samples = sample(fn);

            let score = Math.abs(offset) * 0.08;

            for (const p of samples) {

                // Avoid diagram boundaries.

                if (
                    p.x < 24 ||
                    p.x > width - 24 ||
                    p.y < 24 ||
                    p.y > height - 24
                ) {
                    score += 5000;
                }

                // Avoid unrelated states.

                for (const [state, pos] of positions) {

                    if (
                        state === edge.from ||
                        state === edge.to
                    ) continue;

                    const clearance =
                        radius + 20 - distance(p, pos);

                    if (clearance > 0) {
                        score += clearance * 25;
                    }
                }

                if (
                    initialArrow &&
                    segmentDistance(p, ...initialArrow) < 12
                ) {
                    score += 60;
                }
            }

            // Reduce overlapping transition paths.

            for (const route of routes) {

                for (let i = 4; i < 27; i += 2) {

                    const p = samples[i];

                    let nearest = Infinity;

                    for (let j = 3; j < 28; j += 2) {

                        nearest = Math.min(
                            nearest,
                            distance(p, route.samples[j])
                        );
                    }

                    if (nearest < 20) {
                        score += (20 - nearest) * 1.7;
                    }
                }
            }

            if (!best || score < best.score) {

                best = {
                    edge,
                    fn,
                    samples,
                    score,
                    path: `M ${xy(start)}
                           Q ${xy(control)} ${xy(end)}`,
                    side: add(
                        point(0, 0),
                        normal,
                        offset < 0 ? -1 : 1
                    )
                };
            }
        }

        return best;
    }

    // Draw self-loops first.

    for (
        const edge of transitions.filter(e => e.from === e.to)
    ) {
        routes.push(makeLoop(edge));
    }

    // Route longer transitions before shorter ones.

    const normalEdges = transitions
        .filter(e => e.from !== e.to)
        .sort((a, b) =>
            distance(
                positions.get(b.from),
                positions.get(b.to)
            )
            -
            distance(
                positions.get(a.from),
                positions.get(a.to)
            )
        );

    for (const edge of normalEdges) {
        routes.push(makeRoute(edge));
    }

    // ============================================
    // COLLISION-AWARE LABEL POSITIONING
    // ============================================

    const labels = [];

    function placeLabel(route) {

        const value = route.edge.symbols.join(", ");
        const w = Math.max(16, value.length * 8.5 + 12);
        const h = 23;

        let best;

        for (
            const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78]
        ) {

            const p = route.fn(t);

            const tangent = unit(
                route.fn(t - 0.015),
                route.fn(t + 0.015)
            );

            const normal = perpendicular(tangent);

            for (const offset of [16, -16, 27, -27, 40, -40]) {

                const pos = add(p, normal, offset);

                let score =
                    Math.abs(t - 0.5) * 45
                    + Math.abs(offset) * 0.3;

                if (
                    pos.x - w / 2 < 12 ||
                    pos.x + w / 2 > width - 12 ||
                    pos.y - h / 2 < 12 ||
                    pos.y + h / 2 > height - 12
                ) {
                    score += 10000;
                }

                // Avoid overlapping state circles.

                for (const node of positions.values()) {

                    const dx = Math.max(
                        0,
                        Math.abs(node.x - pos.x) - w / 2
                    );

                    const dy = Math.max(
                        0,
                        Math.abs(node.y - pos.y) - h / 2
                    );

                    const overlap =
                        radius + 12 - Math.hypot(dx, dy);

                    if (overlap > 0) {
                        score += 1000 + overlap * 30;
                    }
                }

                // Avoid overlapping other labels.

                for (const label of labels) {

                    if (
                        Math.abs(pos.x - label.x)
                        < (w + label.w) / 2 + 5

                        &&

                        Math.abs(pos.y - label.y)
                        < (h + label.h) / 2 + 5
                    ) {
                        score += 1200;
                    }
                }

                // Avoid other transition paths.

                for (const other of routes) {

                    if (other === route) continue;

                    let nearest = Infinity;

                    for (
                        let i = 1;
                        i < other.samples.length;
                        i++
                    ) {

                        nearest = Math.min(
                            nearest,
                            segmentDistance(
                                pos,
                                other.samples[i - 1],
                                other.samples[i]
                            )
                        );
                    }

                    if (nearest < 17) {
                        score += (17 - nearest) * 9;
                    }
                }

                if (!best || score < best.score) {
                    best = {
                        ...pos,
                        value,
                        w,
                        h,
                        score
                    };
                }
            }
        }

        labels.push(best);
    }

    routes.forEach(placeLabel);

    // ============================================
    // SVG CONFIGURATION
    // ============================================

    const minimumWidth = Math.round(width * 0.78);

    let svg = `

        <div style="
            width: 100%;
            min-width: 0;
            overflow-x: auto;
            padding: 8px 0;
            box-sizing: border-box;
        ">

            <svg
                class="automaton-svg"
                viewBox="0 0 ${width} ${height}"
                width="${width}"
                height="${height}"
                style="
                    width: 100%;
                    min-width: ${minimumWidth}px;
                    height: auto;
                    min-height: 0;
                    overflow: hidden;
                "
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Generated DFA state diagram"
            >

                <defs>

                    <marker
                        id="arrowhead"
                        markerWidth="10"
                        markerHeight="8"
                        refX="9"
                        refY="4"
                        orient="auto"
                        markerUnits="userSpaceOnUse"
                    >

                        <polygon
                            points="0 0, 10 4, 0 8"
                            class="arrowhead"
                        />

                    </marker>

                </defs>
    `;

    // ============================================
    // DRAW TRANSITION PATHS
    // ============================================

    routes.forEach((route, i) => {

        svg += `

            <path
                d="${route.path}"
                class="transition-path"
                marker-end="url(#arrowhead)"
                style="
                    --animation-delay: ${Math.min(i * 0.05, 0.6)}s
                "
            >

                <title>
                    ${escapeXML(route.edge.from)}
                    →
                    ${escapeXML(route.edge.to)}
                    :
                    ${escapeXML(route.edge.symbols.join(", "))}
                </title>

            </path>

        `;
    });

    // ============================================
    // DRAW INITIAL STATE ARROW
    // ============================================

    if (initialArrow) {

        svg += `

            <path
                d="M ${xy(initialArrow[0])}
                   L ${xy(initialArrow[1])}"
                class="initial-arrow"
                marker-end="url(#arrowhead)"
            />

        `;
    }

    // ============================================
    // DRAW STATE CIRCLES
    // ============================================

    states.forEach((state, i) => {

        const p = positions.get(state);

        svg += `

            <g
                class="state-node"
                style="
                    --animation-delay: ${Math.min(i * 0.08, 0.6)}s
                "
            >

                <circle
                    cx="${p.x}"
                    cy="${p.y}"
                    r="${radius}"
                    class="state-circle"
                />

                ${
                    dfa.isFinalState(state)

                    ? `
                        <circle
                            cx="${p.x}"
                            cy="${p.y}"
                            r="${radius - 6}"
                            class="final-state-circle"
                        />
                    `

                    : ""
                }

                <text
                    x="${p.x}"
                    y="${p.y + 5}"
                    class="state-label"
                >
                    ${escapeXML(state)}
                </text>

            </g>

        `;
    });

    // ============================================
    // DRAW TRANSITION LABELS
    // ============================================

    labels.forEach(label => {

        svg += `

            <text
                x="${label.x}"
                y="${label.y}"
                class="transition-label"
                dominant-baseline="middle"
                text-anchor="middle"
            >
                ${escapeXML(label.value)}
            </text>

        `;
    });

    // ============================================
    // CLOSE SVG
    // ============================================

    svg += "</svg></div>";

    container.innerHTML = svg;
}