import com.jota.comanda.Parser;

public class ParserTest {
    static int fails = 0;
    static void t(String text, boolean fin, String expType, double expAmount, String expMerchant, String expCat) {
        Parser.Result r = Parser.parse(text, fin);
        String got = r == null ? "null" : (r.type + " " + r.amount + " [" + r.merchant + "] " + r.category + (r.doubtful ? " ?" : "") + " " + r.currency);
        boolean ok;
        if (expType == null) ok = r == null;
        else ok = r != null && r.type.equals(expType) && Math.abs(r.amount - expAmount) < 0.001
                && (expMerchant == null || r.merchant.equals(expMerchant)) && (expCat == null || r.category.equals(expCat));
        if (!ok) fails++;
        System.out.println((ok ? "OK   " : "FAIL ") + text + "  ->  " + got);
    }
    public static void main(String[] a) {
        t("Pagaste $ 1.250 en Carrefour", true, "gasto", 1250, "Carrefour", "super");
        t("Mercado Pago Pagaste $ 12.345,50 a Rappi", true, "gasto", 12345.5, "Rappi", "comida");
        t("Recibiste $ 5.000 de Juan Pérez", true, "ingreso", 5000, "Juan Pérez", "ingresos");
        t("Transferiste $ 20.000 a María López", true, "gasto", 20000, "María López", "transferencias");
        t("Compra aprobada Tu compra de $ 8.900,00 en FARMACITY fue aprobada.", true, "gasto", 8900, null, "salud");
        t("Consumo con tu tarjeta Visa terminada en 1234 por $3.499,99 en NETFLIX.COM", true, "gasto", 3499.99, null, "servicios");
        t("Te transfirieron $ 150.000", true, "ingreso", 150000, null, null);
        t("Ganá hasta $ 5.000 de reintegro pagando con QR", true, null, 0, null, null);
        t("Tu resumen de $ 230.450 vence el 10/01", true, null, 0, null, null);
        t("Tu código de seguridad es 482913", true, null, 0, null, null);
        t("Pagaste U$S 20,00 en Spotify", true, "gasto", 20, null, "servicios");
        t("Uber: Tu viaje costó $ 4.560", true, "gasto", 4560, null, "transporte");
        t("Hola! Feliz año nuevo $ 2027", false, null, 0, null, null);
        t("Pagaste $1500.50 en YPF", true, "gasto", 1500.5, "YPF", "transporte");
        t("Débito automático: se debitó $ 18.200 de Edenor", true, "gasto", 18200, null, "servicios");
        t("Tu dinero rindió $ 312,45 hoy", true, "ingreso", 312.45, null, null);
        t("Extracción en cajero por $ 30.000", true, "gasto", 30000, null, null);
        t("Pedí tu préstamo preaprobado de hasta $ 2.000.000", true, null, 0, null, null);
        t("Juan te pidió $ 3.000 por Mercado Pago", true, null, 0, null, null);
        t("Pagaste $ 980 en Pedidos Ya", true, "gasto", 980, null, "comida");
        t("Ualá Compra de $ 2.300 en Kiosco Lo de Tito", true, "gasto", 2300, null, "super");
        t("Pago QR por $ 6.700 a Parrilla Don Julio", true, "gasto", 6700, null, "comida");
        t("Recargaste $ 2.000 en tu SUBE", true, "gasto", 2000, null, "transporte");
        t("Mercado Libre: ¡Listo! Compraste Auriculares. Pagaste $ 25.990", true, "gasto", 25990, null, null);
        t("Tu compra en Mercado Libre por $ 18.500 fue aprobada", true, "gasto", 18500, null, "compras");
        t("Recibimos tu pago de $ 32.000 a Personal", true, "gasto", 32000, null, "servicios");
        t("Se acreditó tu pago de $ 9.999 en Mercado Libre", true, "gasto", 9999, null, "compras");
        t("Te transfirieron $ 2.500 desde Ualá", true, "ingreso", 2500, null, null);
        System.out.println(fails == 0 ? "\nTODO OK" : "\nFALLAS: " + fails);
        if (fails > 0) System.exit(1);
    }
}
