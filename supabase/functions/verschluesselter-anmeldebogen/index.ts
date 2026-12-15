// Edge Function: baut den Anmeldebogen (Layout B, Skoliosenchirurgie) als ECHTES OOXML-.docx (nicht Word-HTML)
// und verschlüsselt es serverseitig mit AES-256, bevor es den Browser erreicht.
//
// Warum serverseitig: Die Verschlüsselung darf NIE clientseitig mit einem im
// (öffentlichen!) Repo oder Browser-Storage abgelegten Passwort erfolgen — das
// Passwort liegt hier ausschließlich als Supabase-Edge-Function-Secret
// (ZBM_PASSWORT), niemals im Client erreichbar. Es entsteht dadurch an keiner
// Stelle des gesamten Ablaufs eine unverschlüsselte, versendbare Datei — der
// Browser bekommt von Anfang an nur die fertig verschlüsselten Bytes.
//
// Warum "docx"-Bibliothek statt Word-HTML: officecrypto-tool kann nur echte
// OOXML-ZIP-Container (word/document.xml etc.) verschlüsseln, keine Word-HTML-
// Datei (das bisherige .doc-Format). Die Edge-Function-Sandbox hat kein
// LibreOffice/Office zur Konvertierung — deshalb wird das Dokument hier direkt
// als valides OOXML gebaut.
//
// Geprüft (02.09.2026, lokal via Deno vor Deploy): docx@9 + officecrypto-tool@0.0.19
// laufen sauber per npm-Specifier in Deno, erzeugen echtes AES-256 (keyBits:256,
// ECMA-376 Agile), Ergebnis mit unabhängigem Werkzeug (Python msoffcrypto)
// verifiziert entschlüsselbar.

import officeCrypto from "npm:officecrypto-tool@0.0.19";
import { baueWordBogen } from "./bogen_word.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ---------- Dateiname (identische Logik wie bogenDateiname() im Frontend — DSGVO: keine Klarnamen im Dateinamen) ----------

function bogenInitialen(pName: string): string {
  const teile = String(pName || "").split(",");
  const nach = (teile[0] || "").trim().charAt(0);
  const vor = (teile[1] || "").trim().charAt(0);
  const kuerzel = (nach + vor).toUpperCase();
  return kuerzel || "XX";
}
function bogenDateiname(b: Record<string, any>): string {
  const initialen = bogenInitialen(b.p_name);
  // Datum im Formular: TT.MM.JJJJ -> JJJJMMTT; Bogen-ID kommt als b.id (Anker).
  const dm = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(b.a_opdatum || b.kopf_opam || ""));
  const datum = dm ? dm[3] + dm[2] + dm[1] : new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const anker = String(b.id || "").replace(/\D/g, "").slice(-6) || "000000";
  const roh = [initialen, datum, anker].join("_");
  const sicher = roh.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, "_");
  return sicher + ".docx";
}

// ---------- HTTP-Handler ----------

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Nur POST erlaubt" }), { status: 405, headers: { ...CORS, "Content-Type": "application/json" } });
    }

    const password = Deno.env.get("ZBM_PASSWORT");
    if (!password) {
      // Fail-safe: ohne gesetztes Secret wird NICHTS ausgeliefert — kein
      // unverschlüsselter Fallback, lieber ein sichtbarer Fehler im Frontend.
      return new Response(JSON.stringify({ error: "ZBM_PASSWORT ist auf dem Server nicht gesetzt. Kein Export möglich." }), {
        status: 500, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    const { b } = await req.json();
    if (!b || typeof b !== "object") {
      return new Response(JSON.stringify({ error: "Fehlende Formulardaten" }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });
    }

    const roh = await baueWordBogen(b);
    const verschluesselt = await officeCrypto.encrypt(roh, { password });
    const dateiname = bogenDateiname(b);

    return new Response(verschluesselt, {
      status: 200,
      headers: {
        ...CORS,
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${dateiname}"`,
        "X-Dateiname": dateiname,
      },
    });
  } catch (err) {
    console.error("Fehler beim verschlüsselten Export:", err);
    return new Response(JSON.stringify({ error: String(err instanceof Error ? err.message : err) }), {
      status: 500, headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
