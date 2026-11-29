// ============================================
// DFA CORE ENGINE
// ============================================

export class DFA {

    constructor(states, alphabet, initialState, finalStates, transitions) {

        this.states = states;

        this.alphabet = alphabet;

        this.initialState = initialState;

        this.finalStates = finalStates;

        this.transitions = transitions;

    }


    // Get next state for a given input symbol

    getNextState(currentState, symbol) {

        const transitionKey = `${currentState},${symbol}`;

        return this.transitions[transitionKey] ?? null;

    }


    // Check whether a string is accepted by DFA

    acceptsString(inputString) {

        let currentState = this.initialState;


        for (const symbol of inputString) {

            if (!this.alphabet.includes(symbol)) {

                return false;

            }


            const nextState = this.getNextState(
                currentState,
                symbol
            );


            if (nextState === null) {

                return false;

            }


            currentState = nextState;

        }


        return this.finalStates.includes(currentState);

    }


    // Get all transitions of a state

    getTransitionsFromState(state) {

        const result = {};


        for (const symbol of this.alphabet) {

            result[symbol] = this.getNextState(
                state,
                symbol
            );

        }


        return result;

    }


    // Check whether a state is final

    isFinalState(state) {

        return this.finalStates.includes(state);

    }

}