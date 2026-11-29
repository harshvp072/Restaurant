package com.rms.common.util;

import com.rms.common.exception.RmsException;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Converts recipe ingredient quantities to the base inventory unit.
 * Base units: kg, L, pcs, pkt
 * Derived units: g (→ kg), mg (→ kg), ml (→ L)
 */
public class UnitConverter {

    private UnitConverter() {}

    /**
     * Convert a quantity from {@code fromUnit} to {@code toUnit}.
     * Both units must be in the same dimension (mass, volume, or count).
     *
     * @param quantity   the amount in fromUnit
     * @param fromUnit   source unit (case-insensitive)
     * @param toUnit     target unit (case-insensitive)
     * @return converted quantity
     */
    public static BigDecimal convert(BigDecimal quantity, String fromUnit, String toUnit) {
        if (fromUnit == null || toUnit == null) {
            throw RmsException.badRequest("Unit cannot be null");
        }
        String from = fromUnit.trim().toLowerCase();
        String to   = toUnit.trim().toLowerCase();

        if (from.equals(to)) {
            return quantity;
        }

        // Convert to base unit first, then to target
        BigDecimal inBase = toBase(quantity, from);
        return fromBase(inBase, to);
    }

    /** Convert to base unit (kg, L, pcs, pkt) */
    private static BigDecimal toBase(BigDecimal qty, String unit) {
        return switch (unit) {
            // Mass
            case "kg"       -> qty;
            case "g"        -> qty.divide(BigDecimal.valueOf(1000), 10, RoundingMode.HALF_UP);
            case "mg"       -> qty.divide(BigDecimal.valueOf(1_000_000), 10, RoundingMode.HALF_UP);
            case "lb"       -> qty.multiply(BigDecimal.valueOf(0.45359237));
            case "oz"       -> qty.multiply(BigDecimal.valueOf(0.02834952));
            // Volume
            case "l", "ltr","litre","liter" -> qty;
            case "ml"       -> qty.divide(BigDecimal.valueOf(1000), 10, RoundingMode.HALF_UP);
            case "cl"       -> qty.divide(BigDecimal.valueOf(100), 10, RoundingMode.HALF_UP);
            case "dl"       -> qty.divide(BigDecimal.valueOf(10), 10, RoundingMode.HALF_UP);
            case "fl oz"    -> qty.multiply(BigDecimal.valueOf(0.0295735));
            // Count
            case "pcs","piece","pieces","unit","units","nos" -> qty;
            case "pkt","packet","packets","pack","packs"     -> qty;
            case "dozen"    -> qty.multiply(BigDecimal.valueOf(12));
            default -> throw RmsException.badRequest("Unknown unit: " + unit);
        };
    }

    /** Convert from base unit to target unit */
    private static BigDecimal fromBase(BigDecimal qty, String unit) {
        return switch (unit) {
            case "kg"       -> qty;
            case "g"        -> qty.multiply(BigDecimal.valueOf(1000));
            case "mg"       -> qty.multiply(BigDecimal.valueOf(1_000_000));
            case "lb"       -> qty.divide(BigDecimal.valueOf(0.45359237), 10, RoundingMode.HALF_UP);
            case "oz"       -> qty.divide(BigDecimal.valueOf(0.02834952), 10, RoundingMode.HALF_UP);
            case "l","ltr","litre","liter" -> qty;
            case "ml"       -> qty.multiply(BigDecimal.valueOf(1000));
            case "cl"       -> qty.multiply(BigDecimal.valueOf(100));
            case "dl"       -> qty.multiply(BigDecimal.valueOf(10));
            case "fl oz"    -> qty.divide(BigDecimal.valueOf(0.0295735), 10, RoundingMode.HALF_UP);
            case "pcs","piece","pieces","unit","units","nos" -> qty;
            case "pkt","packet","packets","pack","packs"     -> qty;
            case "dozen"    -> qty.divide(BigDecimal.valueOf(12), 10, RoundingMode.HALF_UP);
            default -> throw RmsException.badRequest("Unknown unit: " + unit);
        };
    }

    /**
     * Returns true if fromUnit and toUnit are in the same dimension.
     */
    public static boolean areCompatible(String fromUnit, String toUnit) {
        try {
            convert(BigDecimal.ONE, fromUnit, toUnit);
            return true;
        } catch (RmsException e) {
            return false;
        }
    }
}
