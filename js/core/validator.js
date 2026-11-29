// ============================================
// DFA VALIDATOR
// ============================================

export function validateDFA(dfa) {

    const errors = [];


    // Check states

    if (!dfa.states || dfa.states.length === 0) {

        errors.push("DFA must contain at least one state.");

    }


    // Check alphabet

    if (!dfa.alphabet || dfa.alphabet.length === 0) {

        errors.push("Alphabet cannot be empty.");

    }


    // Check initial state

    if (!dfa.states.includes(dfa.initialState)) {

        errors.push("Initial state does not exist.");

    }


    // Check final states

    for (const state of dfa.finalStates) {

        if (!dfa.states.includes(state)) {

            errors.push(
                `Final state ${state} does not exist.`
            );

        }

    }


    // Check transitions

    for (const state of dfa.states) {

        for (const symbol of dfa.alphabet) {

            const nextState = dfa.getNextState(
                state,
                symbol
            );


            if (nextState === null) {

                errors.push(
                    `Missing transition: ${state} on ${symbol}`
                );

            }


            else if (!dfa.states.includes(nextState)) {

                errors.push(
                    `Invalid destination state: ${nextState}`
                );

            }

        }

    }


    return {

        valid: errors.length === 0,

        errors: errors

    };

}