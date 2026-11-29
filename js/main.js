// ============================================
// IMPORTS
// ============================================

import { DFA } from "./core/dfa.js";

import { validateDFA } from "./core/validator.js";

import { union } from "./algorithms/union.js";

import { intersection } from "./algorithms/intersection.js";

import { complement } from "./algorithms/complement.js";

import { difference } from "./algorithms/difference.js";

import { renderStateDiagram } from "./visualization/state-diagram.js";

// ============================================
// DARK MODE
// ============================================

const themeToggle = document.getElementById("themeToggle");

const themeIcon = document.getElementById("themeIcon");

const savedTheme = localStorage.getItem("automata-theme");

if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
    themeIcon.textContent = "☀️";
} else {
    document.body.classList.remove("dark-mode");
    themeIcon.textContent = "🌙";
}

themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("dark-mode");

    const isDarkMode =
        document.body.classList.contains("dark-mode");

    if (isDarkMode) {

        themeIcon.textContent = "☀️";

        localStorage.setItem("automata-theme", "dark");

    } else {

        themeIcon.textContent = "🌙";

        localStorage.setItem("automata-theme", "light");

    }

});


// ============================================
// GLOBAL VARIABLES
// ============================================

let selectedOperation = null;

let generatedDFA = null;


// ============================================
// OPERATION SELECTION
// ============================================

const operationCards = document.querySelectorAll(
    ".operation-card"
);

operationCards.forEach(card => {

    card.addEventListener("click", () => {

        operationCards.forEach(item => {
            item.classList.remove("active");
        });

        card.classList.add("active");

        selectedOperation = card.dataset.operation;

    });

});


// ============================================
// PARSE DFA INPUT
// ============================================

function parseDFA(suffix) {

    const states = document
        .getElementById(`states${suffix}`)
        .value
        .split(",")
        .map(state => state.trim())
        .filter(Boolean);

    const alphabet = document
        .getElementById(`alphabet${suffix}`)
        .value
        .split(",")
        .map(symbol => symbol.trim())
        .filter(Boolean);

    const initialState = document
        .getElementById(`start${suffix}`)
        .value
        .trim();

    const finalStates = document
        .getElementById(`final${suffix}`)
        .value
        .split(",")
        .map(state => state.trim())
        .filter(Boolean);

    const transitionLines = document
        .getElementById(`transitions${suffix}`)
        .value
        .trim()
        .split("\n")
        .filter(Boolean);

    const transitions = {};

    transitionLines.forEach(line => {

        const parts = line
            .split(",")
            .map(value => value.trim());

        if (parts.length !== 3) {

            throw new Error(
                `Invalid transition format: ${line}`
            );

        }

        const [currentState, symbol, nextState] = parts;

        const key = `${currentState},${symbol}`;

        if (Object.hasOwn(transitions, key)) {

            throw new Error(
                `Duplicate transition: ${currentState} on ${symbol}`
            );

        }

        transitions[key] = nextState;

    });

    return new DFA(
        states,
        alphabet,
        initialState,
        finalStates,
        transitions
    );

}


// ============================================
// AUTOMATIC TRANSITION GENERATOR
// ============================================

function generateAutomaticTransitions(suffix) {

    const states = document
        .getElementById(`states${suffix}`)
        .value
        .split(",")
        .map(state => state.trim())
        .filter(Boolean);

    const alphabet = document
        .getElementById(`alphabet${suffix}`)
        .value
        .split(",")
        .map(symbol => symbol.trim())
        .filter(Boolean);

    const transitionsField = document.getElementById(
        `transitions${suffix}`
    );

    // Clear transitions if states or alphabet are missing
    if (states.length === 0 || alphabet.length === 0) {

        transitionsField.value = "";

        return;

    }

    const transitions = [];

    // Create a transition for every state-symbol combination
    states.forEach(currentState => {

        alphabet.forEach(symbol => {

            // Randomly choose a destination from the given states
            const randomIndex = Math.floor(
                Math.random() * states.length
            );

            const nextState = states[randomIndex];

            transitions.push(
                `${currentState},${symbol},${nextState}`
            );

        });

    });

    // Display generated transitions in the textarea
    transitionsField.value = transitions.join("\n");

}


// ============================================
// AUTO-GENERATE TRANSITIONS WHEN INPUTS CHANGE
// ============================================

["A", "B"].forEach(suffix => {

    const inputIds = [
        `states${suffix}`,
        `alphabet${suffix}`,
        `start${suffix}`,
        `final${suffix}`
    ];

    inputIds.forEach(id => {

        const input = document.getElementById(id);

        if (input) {

            input.addEventListener("change", () => {

                generateAutomaticTransitions(suffix);

            });

        }

    });

});


// ============================================
// GENERATE AUTOMATON
// ============================================

const generateBtn = document.getElementById("generateBtn");

generateBtn.addEventListener("click", () => {

    try {

        if (!selectedOperation) {

            throw new Error(
                "Please select a closure operation."
            );

        }


        // Generate transitions automatically if empty
        if (!document.getElementById("transitionsA").value.trim()) {

            generateAutomaticTransitions("A");

        }

        if (
            selectedOperation !== "complement" &&
            !document.getElementById("transitionsB").value.trim()
        ) {

            generateAutomaticTransitions("B");

        }


        // Parse and validate DFA A
        const dfaA = parseDFA("A");

        const validationA = validateDFA(dfaA);

        if (!validationA.valid) {

            throw new Error(
                "DFA A:\n" + validationA.errors.join("\n")
            );

        }

        let result;

        // dfaB must be available outside the else block
        let dfaB = null;


        // ============================================
        // COMPLEMENT
        // ============================================

        if (selectedOperation === "complement") {

            result = complement(dfaA);

        }


        // ============================================
        // UNION / INTERSECTION / DIFFERENCE
        // ============================================

        else {

            dfaB = parseDFA("B");

            const validationB = validateDFA(dfaB);

            if (!validationB.valid) {

                throw new Error(
                    "DFA B:\n" + validationB.errors.join("\n")
                );

            }


            // Check if both alphabets are equivalent
            if (
                dfaA.alphabet.length !== dfaB.alphabet.length ||
                !dfaA.alphabet.every(
                    symbol => dfaB.alphabet.includes(symbol)
                )
            ) {

                throw new Error(
                    "Both DFAs must have the same alphabet."
                );

            }


            // UNION
            if (selectedOperation === "union") {

                result = union(dfaA, dfaB);

            }


            // INTERSECTION
            else if (selectedOperation === "intersection") {

                result = intersection(dfaA, dfaB);

            }


            // DIFFERENCE
            else if (selectedOperation === "difference") {

                result = difference(dfaA, dfaB);

            }

        }


        // ============================================
        // SAVE GENERATED DFA
        // ============================================

       generatedDFA = result;

        renderTransitionTable(result, dfaA, dfaB);

        console.log("Calling state diagram renderer...");
        renderStateDiagram(result);

        document.getElementById("result-section").scrollIntoView({
            behavior: "smooth"
    });


        // Display success message
        document.getElementById("simulationResult").innerHTML = `
            <p>
                Automaton generated successfully!
                Enter a string to test it.
            </p>
        `;

    } catch (error) {

        alert(error.message);

    }

});


// ============================================
// RENDER TRANSITION TABLE + AUTOMATON DETAILS
// ============================================

function renderTransitionTable(result, dfaA, dfaB = null) {

    const container = document.getElementById("transitionTable");


    // ============================================
    // HELPER FUNCTIONS
    // ============================================

    const statesHTML = (states) => {

        return states
            .map(state => `<span class="result-tag">${state}</span>`)
            .join("");

    };


    const alphabetHTML = (alphabet) => {

        return alphabet
            .map(symbol => `<span class="result-tag">${symbol}</span>`)
            .join("");

    };


    // ============================================
    // INPUT AUTOMATON A DETAILS
    // ============================================

    let html = `

        <div class="automaton-summary">

            <h3>Input Automaton A</h3>

            <p><strong>States:</strong></p>

            <div class="result-tags">
                ${statesHTML(dfaA.states)}
            </div>


            <p><strong>Alphabet:</strong></p>

            <div class="result-tags">
                ${alphabetHTML(dfaA.alphabet)}
            </div>


            <p>
                <strong>Initial State:</strong>
                ${dfaA.initialState}
            </p>


            <p><strong>Final States:</strong></p>

            <div class="result-tags">
                ${statesHTML(dfaA.finalStates)}
            </div>

        </div>

    `;


    // ============================================
    // INPUT AUTOMATON B DETAILS
    // ============================================

    if (dfaB !== null) {

        html += `

            <div class="automaton-summary">

                <h3>Input Automaton B</h3>


                <p><strong>States:</strong></p>

                <div class="result-tags">
                    ${statesHTML(dfaB.states)}
                </div>


                <p><strong>Alphabet:</strong></p>

                <div class="result-tags">
                    ${alphabetHTML(dfaB.alphabet)}
                </div>


                <p>
                    <strong>Initial State:</strong>
                    ${dfaB.initialState}
                </p>


                <p><strong>Final States:</strong></p>

                <div class="result-tags">
                    ${statesHTML(dfaB.finalStates)}
                </div>

            </div>

        `;

    }


    // ============================================
    // GENERATED AUTOMATON DETAILS
    // ============================================

    html += `

        <div class="automaton-summary">

            <h3>Generated Automaton</h3>


            <p><strong>States:</strong></p>

            <div class="result-tags">
                ${statesHTML(result.states)}
            </div>


            <p><strong>Alphabet:</strong></p>

            <div class="result-tags">
                ${alphabetHTML(result.alphabet)}
            </div>


            <p>
                <strong>Initial State:</strong>
                ${result.initialState}
            </p>


            <p><strong>Final States:</strong></p>

            <div class="result-tags">
                ${statesHTML(result.finalStates)}
            </div>

        </div>

    `;


    // ============================================
    // TRANSITION TABLE
    // ============================================

    html += `

        <h3>Transition Table</h3>

        <table class="transition-table">

            <thead>

                <tr>

                    <th>State</th>

                    ${result.alphabet
                        .map(symbol => `<th>${symbol}</th>`)
                        .join("")}

                </tr>

            </thead>


            <tbody>

                ${result.states.map(state => `

                    <tr>

                        <td>

                            ${state === result.initialState ? "→ " : ""}

                            ${result.finalStates.includes(state) ? "* " : ""}

                            ${state}

                        </td>


                        ${result.alphabet.map(symbol => `

                            <td>
                                ${result.getNextState(state, symbol) ?? "—"}
                            </td>

                        `).join("")}

                    </tr>

                `).join("")}

            </tbody>

        </table>

    `;


    // Display everything
    container.innerHTML = html;

}

// ============================================
// STRING SIMULATION
// ============================================

const simulateBtn = document.getElementById("simulateBtn");

simulateBtn.addEventListener("click", () => {

    const inputString = document
        .getElementById("inputString")
        .value
        .trim();

    const resultContainer = document.getElementById(
        "simulationResult"
    );

    // Check whether automaton has been generated
    if (!generatedDFA) {

        resultContainer.innerHTML = `
            <p>Please generate an automaton first.</p>
        `;

        return;

    }

    // Check whether input contains valid alphabet symbols
    for (const symbol of inputString) {

        

        if (!generatedDFA.alphabet.includes(symbol)) {

            resultContainer.innerHTML = `
                <p>
                    Invalid input symbol:
                    <strong>${symbol}</strong>
                </p>
            `;

            return;

        }

    }

    // Run the DFA
    const isAccepted = generatedDFA.acceptsString(inputString);

    // Display result
    if (isAccepted) {

        resultContainer.innerHTML = `
            <p style="color: #22c55e;">
                String <strong>${inputString || "ε"}</strong>
                is Accepted!
            </p>
        `;

    } else {

        resultContainer.innerHTML = `
            <p style="color: #ef4444;">
                String <strong>${inputString || "ε"}</strong>
                is Rejected!
            </p>
        `;

    }

});