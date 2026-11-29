// ============================================
// DIFFERENCE OPERATION
// ============================================

import { productConstruction } from "./product-construction.js";

export function difference(dfaA, dfaB) {

    return productConstruction(
        dfaA,
        dfaB,
        "difference"
    );

}