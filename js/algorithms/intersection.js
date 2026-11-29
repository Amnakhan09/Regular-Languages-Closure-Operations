// ============================================
// INTERSECTION OPERATION
// ============================================

import { productConstruction } from "./product-construction.js";

export function intersection(dfaA, dfaB) {

    return productConstruction(
        dfaA,
        dfaB,
        "intersection"
    );

}