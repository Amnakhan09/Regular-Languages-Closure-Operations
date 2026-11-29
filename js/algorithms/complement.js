// ============================================
// COMPLEMENT OPERATION
// ============================================

import { DFA } from "../core/dfa.js";

export function complement(dfa) {

    // Step 1: Get all non-final states

    const finalStates = dfa.states.filter(
        state => !dfa.finalStates.includes(state)
    );


    // Step 2: Reverse final and non-final states

    return new DFA(
        [...dfa.states],
        [...dfa.alphabet],
        dfa.initialState,
        finalStates,
        { ...dfa.transitions }
    );

}