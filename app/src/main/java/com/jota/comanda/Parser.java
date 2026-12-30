package com.jota.comanda;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lee el texto de una notificación y decide si es un gasto o un ingreso con monto.
 * Es Java puro (sin Android) para poder probarlo fuera del teléfono.
 */
public final class Parser {

    public static final class Result {
        public double amount;
        public String currency = "ARS";
        public String type = "gasto"; // gasto | ingreso
        public String merchant = "";
        public String category = "otros";
        public boolean doubtful = false; // trae monto pero no una palabra clara de pago
    }

    private Parser() {}

    // $ 1.234,56 | $1234 | ARS 1.234 | U$S 20 | USD 15,50 | 1.234,56 pesos
    private static final Pattern AMOUNT = Pattern.compile(
            "(U\\$S|US\\$|USD|u\\$s|AR\\$|ARS|\\$)\\s?(\\d{1,3}(?:[.\\s]\\d{3})+|\\d+)(?:([.,])(\\d{1,2}))?(?!\\d)");
    private static final Pattern AMOUNT_PESOS = Pattern.compile(
            "(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d{1,2}))?\\s?(pesos|ars)\\b");

    private static final String[] INCOME = {
            "recibiste", "te transfirieron", "te enviaron", "te envio", "te pago", "te pagaron",
            "acreditamos", "se acredito", "acreditado", "acreditada", "ingreso", "ingresaron",
            "deposito", "depositaron", "cobraste", "reintegramos", "te devolvimos", "devolucion",
            "cobro recibido", "rendimiento", "rindio", "rendiste", "ingresaste",
            "te acreditamos", "te llego", "cargaste dinero"
    };
    private static final String[] EXPENSE = {
            "pagaste", "pago", "compraste", "compra", "consumo", "consumiste", "debito", "debitamos",
            "se debito", "transferiste", "enviaste", "extraccion", "extrajiste", "retiraste",
            "abonaste", "cargo", "cobramos", "realizaste", "suscripcion", "renovacion", "recargaste",
            "recarga", "pagamos", "usaste tu", "con tu tarjeta", "recibimos tu pago", "tu compra",
            "compra confirmada", "pago aprobado", "aprobamos tu pago", "se acredito tu pago", "total pagado",
            "pagado", "abonado", "cuota"
    };
    private static final String[] PROMO = {
            "hasta $", "ganá", "gana ", "ganate", "descuento", "cuotas sin interes", "oferta", "promo",
            "beneficio", "sorteo", "aprovecha", "invita", "prestamo preaprobado", "te prestamos",
            "pedi tu", "solicita", "cupon", "cashback de hasta", "llevate", "exclusivo", "black friday",
            "cyber monday", "hot sale"
    };
    private static final String[] SKIP = {
            "tu resumen", "vence el", "vencimiento", "codigo de seguridad", "codigo de verificacion",
            "clave", "token", "saldo disponible", "tu saldo es", "limite", "rechazad", "no pudimos",
            "fallo", "cancelad", "anulad", "pendiente de aprobacion", "programaste", "solicitud de dinero",
            "te pidio", "te pide", "pedido de dinero"
    };

    private static final String[][] CATEGORIES = {
            {"super", "carrefour", "coto", "jumbo", "disco", "vea", "changomas", "chango mas", "supermercado",
                    "dia ", "dia%", "walmart", "maxiconsumo", "vital", "makro", "yaguar", "almacen", "autoservicio",
                    "verduleria", "carniceria", "dietetica", "kiosco", "polirubro"},
            {"comida", "rappi", "pedidosya", "pedidos ya", "mcdonald", "burger", "mostaza", "starbucks", "cafe",
                    "resto", "restaurant", "pizza", "parrilla", "sushi", "heladeria", "grido", "freddo", "panaderia",
                    "bar ", "cerveceria", "delivery", "empanada", "rotiseria", "havanna", "bonafide"},
            {"transporte", "uber", "cabify", "didi", "sube", "ypf", "shell", "axion", "puma", "nafta", "combustible",
                    "peaje", "estacionamiento", "autopista", "taxi", "remis", "tren", "colectivo", "subte", "aerolineas",
                    "flybondi", "jetsmart", "despegar"},
            {"servicios", "edenor", "edesur", "metrogas", "naturgy", "aysa", "camuzzi", "personal", "claro", "movistar",
                    "telecentro", "fibertel", "flow", "netflix", "spotify", "disney", "youtube", "google", "apple",
                    "icloud", "amazon prime", "hbo", "max ", "paramount", "directv", "internet", "luz", "gas ", "agua",
                    "expensas", "alquiler", "abl", "arba", "afip", "arca", "monotributo", "seguro", "chatgpt", "openai",
                    "claude", "anthropic", "microsoft", "xbox", "playstation", "steam"},
            {"salud", "farmacia", "farmacity", "osde", "swiss medical", "galeno", "medife", "omint", "clinica",
                    "sanatorio", "hospital", "odontolog", "optica", "laboratorio", "gimnasio", "gym", "megatlon"},
            {"compras", "mercado libre", "mercadolibre", "amazon", "temu", "shein", "aliexpress", "tiendamia",
                    "garbarino", "fravega", "musimundo", "falabella", "ropa", "zara", "adidas", "nike", "dexter",
                    "grimoldi", "tienda", "shop"},
            {"hogar", "easy", "sodimac", "ferreteria", "pintureria", "ikea", "bazar", "lavadero", "tintoreria",
                    "corralon", "muebles", "colchon"},
    };

    /** Normaliza: minúsculas y sin acentos, para comparar palabras. */
    public static String fold(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return n.toLowerCase(Locale.ROOT).replace('\u00a0', ' ');
    }

    private static boolean has(String folded, String[] words) {
        for (String w : words) if (folded.contains(w)) return true;
        return false;
    }

    /**
     * @param text      título y texto de la notificación juntos
     * @param financial si la app que la mandó es de banco o billetera
     * @return el movimiento detectado, o null si no parece un pago con monto
     */
    public static Result parse(String text, boolean financial) {
        if (text == null) return null;
        String raw = text.replace('\u00a0', ' ').replaceAll("\\s+", " ").trim();
        if (raw.isEmpty()) return null;
        String f = fold(raw).replace("mercado pago", "mp").replace("mercadopago", "mp");

        Result r = new Result();
        int amountEnd = -1;
        int amountStart = -1;
        Matcher m = AMOUNT.matcher(raw);
        if (m.find()) {
            String cur = m.group(1);
            r.currency = (cur.startsWith("U") || cur.startsWith("u")) ? "USD" : "ARS";
            r.amount = toNumber(m.group(2), m.group(3), m.group(4));
            amountStart = m.start();
            amountEnd = m.end();
        } else {
            Matcher p = AMOUNT_PESOS.matcher(f);
            if (!p.find()) return null;
            r.amount = toNumber(p.group(1), p.group(2) == null ? null : ",", p.group(2));
            amountStart = p.start();
            amountEnd = p.end();
        }
        if (r.amount <= 0 || r.amount > 100_000_000) return null;

        boolean income = has(f, INCOME);
        boolean expense = has(f, EXPENSE);
        if (has(f, SKIP)) return null;
        if (has(f, PROMO) && !hasStrongPayment(f)) return null;

        if (f.contains("acredito tu pago") || f.contains("recibimos tu pago")) income = false;
        if (income && !startsWithExpense(f)) {
            r.type = "ingreso";
        } else if (expense) {
            r.type = "gasto";
        } else if (financial) {
            r.type = "gasto";
            r.doubtful = true;
        } else {
            return null;
        }

        r.merchant = merchant(raw, amountStart, amountEnd, r.type);
        if (r.merchant.isEmpty() && (f.contains("mercado libre") || f.contains("mercadolibre"))) r.merchant = "Mercado Libre";
        r.category = r.type.equals("ingreso") ? "ingresos" : category(fold(r.merchant) + " " + f, f);
        return r;
    }

    private static boolean hasStrongPayment(String f) {
        return f.contains("pagaste") || f.contains("compraste") || f.contains("transferiste")
                || f.contains("recibiste") || f.contains("te transfirieron") || f.contains("debitamos");
    }

    // "Transferiste $ 500. Te devolvimos..." -> gana el primer verbo
    private static boolean startsWithExpense(String f) {
        int firstIncome = Integer.MAX_VALUE, firstExpense = Integer.MAX_VALUE;
        for (String w : INCOME) { int i = f.indexOf(w); if (i >= 0 && i < firstIncome) firstIncome = i; }
        for (String w : EXPENSE) { int i = f.indexOf(w); if (i >= 0 && i < firstExpense) firstExpense = i; }
        return firstExpense < firstIncome;
    }

    static double toNumber(String intPart, String sep, String dec) {
        String digits = intPart.replace(".", "").replace(" ", "");
        double v;
        try { v = Double.parseDouble(digits); } catch (NumberFormatException e) { return 0; }
        if (dec != null && sep != null) {
            // "1.250.50" no existe; "$12.50" (punto + 2 dígitos al final) se toma como decimales
            if (sep.equals(",") || (sep.equals(".") && dec.length() == 2 && !intPart.contains("."))) {
                v += Double.parseDouble(dec) / (dec.length() == 1 ? 10.0 : 100.0);
            }
        }
        return Math.round(v * 100) / 100.0;
    }

    private static final Pattern AFTER = Pattern.compile(
            "^\\s*(?:en|a|de|para|del|al|con)\\s+([^.,;:!\\n(]{2,40})", Pattern.CASE_INSENSITIVE);
    private static final Pattern ANY_PREP = Pattern.compile(
            "\\b(?:en|a|de|para)\\s+([A-ZÁÉÍÓÚÑ0-9][^.,;:!\\n(]{1,40})");

    static String merchant(String raw, int start, int end, String type) {
        String tail = end >= 0 && end <= raw.length() ? raw.substring(end) : "";
        Matcher a = AFTER.matcher(tail);
        String cand = null;
        if (a.find()) cand = a.group(1);
        if (cand == null) {
            Matcher b = ANY_PREP.matcher(raw);
            while (b.find()) {
                if (b.start() > end || b.end() < start) { cand = b.group(1); break; }
            }
        }
        if (cand == null) return "";
        cand = cand.replaceAll("(?i)\\s+(el|hoy|con|desde|por|por un total|y|ayer|a las|fue|ha sido|se|que|ya)\\b.*$", "").trim();
        cand = cand.replaceAll("(?i)^(tu|su|la|el)\\s+", "").trim();
        cand = cand.replaceAll("(?i)\\b(tu cuenta|tu tarjeta|mercado pago)\\b.*$", "").trim();
        if (cand.length() < 2) return "";
        if (cand.length() > 32) cand = cand.substring(0, 32).trim();
        return cand;
    }

    static String category(String haystack, String f) {
        String h = " " + haystack + " ";
        for (String[] c : CATEGORIES) {
            for (int i = 1; i < c.length; i++) {
                String k = c[i].replace("%", "");
                if (c[i].endsWith("%")) { if (h.startsWith(" " + k) || h.contains(" " + k)) return c[0]; }
                else if (h.contains(k)) return c[0];
            }
        }
        if (f.contains("transferiste") || f.contains("enviaste") || f.contains("transferencia")) return "transferencias";
        return "otros";
    }

    /** Apps de banco o billetera por nombre de paquete o etiqueta. */
    private static final String[] FINANCIAL_HINTS = {
            "mercadopago", "mercado pago", "mercadolibre", "mercado libre", "uala", "brubank", "naranja", "galicia", "santander", "bbva", "frances",
            "macro", "nacion", "bna", "provincia", "bapro", "cuenta dni", "ciudad", "credicoop", "icbc", "hsbc",
            "supervielle", "patagonia", "hipotecario", "comafi", "itau", "columbia", "modo", "playdigital",
            "lemon", "belo", "prex", "personalpay", "personal pay", "astropay", "wallet", "walletnfc", "billetera",
            "bank", "banco", "banking", "pay", "cuenta", "fintech", "tarjeta", "visa", "mastercard", "amex",
            "cabal", "openbank", "reba", "wilobank", "libertad", "rebanking", "claro pay", "dinero"
    };

    public static boolean looksFinancial(String pkg, String label) {
        String s = fold((pkg == null ? "" : pkg) + " " + (label == null ? "" : label));
        return has(s, FINANCIAL_HINTS);
    }
}
