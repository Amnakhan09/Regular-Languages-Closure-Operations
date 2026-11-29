// ============================================
// PRODUCT CONSTRUCTION ALGORITHM
// ============================================

import { DFA } from "../core/dfa.js";

export function productConstruction(dfaA, dfaB, operation) {

    // Step 1: Check alphabets

    if (
        JSON.stringify(dfaA.alphabet) !==
        JSON.stringify(dfaB.alphabet)
    ) {
        throw new Error(
            "Both DFAs must have the same alphabet."
        );
    }


    // Step 2: Create product states

    const states = [];

    const transitions = {};

    const finalStates = [];

    const alphabet = dfaA.alphabet;


    // Step 3: Create initial product state

    const initialState =
        `${dfaA.initialState},${dfaB.initialState}`;


    // Step 4: Store initial state for BFS

    const queue = [initialState];

    const visited = new Set([initialState]);


    // Step 5: Process every reachable product state

    while (queue.length > 0) {

        const currentPair = queue.shift();

        states.push(currentPair);


        // Split product state

        const [stateA, stateB] =
            currentPair.split(",");


        // Step 6: Check final state condition

        const isFinalA =
            dfaA.finalStates.includes(stateA);

        const isFinalB =
            dfaB.finalStates.includes(stateB);


        let isFinal = false;


        if (operation === "union") {

            isFinal = isFinalA || isFinalB;

        }

        else if (operation === "intersection") {

            isFinal = isFinalA && isFinalB;

        }

        else if (operation === "difference") {

            isFinal = isFinalA && !isFinalB;

        }


        if (isFinal) {

            finalStates.push(currentPair);

        }


        // Step 7: Generate transitions

        for (const symbol of alphabet) {

            const nextA =
                dfaA.getNextState(stateA, symbol);

            const nextB =
                dfaB.getNextState(stateB, symbol);


            const nextPair = `${nextA},${nextB}`;


            // Save transition

            transitions[
                `${currentPair},${symbol}`
            ] = nextPair;


            // Add unseen states to BFS queue

            if (!visited.has(nextPair)) {

                visited.add(nextPair);

                queue.push(nextPair);

            }

        }

    }


    // Step 8: Return the resulting DFA

    return new DFA(
        states,
        alphabet,
        initialState,
        finalStates,
        transitions
    );

}