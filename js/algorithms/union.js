// ============================================
// UNION OPERATION
// ============================================

import { productConstruction } from "./product-construction.js";

export function union(dfaA, dfaB) {

    return productConstruction(
        dfaA,
        dfaB,
        "union"
    );

}