/* ---------- ADAPTATEUR DE STOCKAGE (PWA) ----------
   Hors Artifact, window.storage n'existe pas : on le recrée sur
   localStorage (disponible et persistant dans un vrai navigateur).
   Le reste du code est strictement identique à la v0.8. */
if (typeof window !== "undefined" && !window.storage) {
  window.storage = {
    async get(key) {
      const value = localStorage.getItem(key);
      if (value == null) throw new Error("Key not found: " + key);
      return { key, value };
    },
    async set(key, value) {
      localStorage.setItem(key, value);
      return { key, value };
    },
    async delete(key) {
      localStorage.removeItem(key);
      return { key, deleted: true };
    },
  };
}

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  HeartHandshake, Eye, EyeOff, TrendingUp, Home, Plus, ChevronRight, ChevronLeft,
  Bell, Lock, Unlock, CheckCircle2, Building2, ShieldCheck, X, PartyPopper, Baby,
  GraduationCap, Scale, Briefcase, Bike, Package, Settings, Globe, RotateCcw, Landmark, Sparkles,
  Wallet2, TrendingDown,
} from "lucide-react";

/* ============================================================
   LEGACY EXECUTIVE DASHBOARD — v0.8
   · CODE PIN : écran de verrouillage à l'ouverture, activation /
     désactivation dans les Réglages, PIN stocké haché (SHA-256)
   · Gestion des passifs sans intérêt (qard hasan / Murabaha)
   · Revenus externes, dépenses par enveloppe, moteur fiscal IS/IR
   · PERSISTANCE via window.storage · Devises · i18n FR/EN
   ============================================================ */

const STORAGE_KEY = "legacy-executive-state-v1"; // sync-check-marker

/** Hachage SHA-256 du PIN — on ne stocke JAMAIS le PIN en clair */
async function hasherPin(pin) {
  const data = new TextEncoder().encode("legacy-pin-" + pin);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ================= DESIGN TOKENS =================
const T = {
  bg: "#050609", surface: "#0A0B10", card: "#0D0F16", cardHi: "#12141D",
  border: "#1E2230", borderSoft: "#1A1D29",
  txt: "#EDEFF7", txtMid: "#AAB0C5", txtLow: "#767C93", txtGhost: "#4A4F63",
  gold: "#E8C55F", goldHi: "#F6E3A1", goldLo: "#B9902F",
  blue: "#5B8CFF", violet: "#9B6CFF", red: "#E86A6A", green: "#5FD49A",
};
const goldGrad = `linear-gradient(135deg, ${T.goldHi}, ${T.goldLo})`;
const goldText = {
  background: `linear-gradient(180deg, ${T.goldHi} 0%, ${T.gold} 45%, ${T.goldLo} 100%)`,
  WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
};

// ================= i18n =================
const STRINGS = {
  fr: {
    salam: "Salam, bon retour", remuLegitime: "MA RÉMUNÉRATION LÉGITIME",
    pctEncaissements: "50 % des encaissements + salaires nets − dépenses perso",
    revenusExternes: "REVENUS EXTERNES / SALAIRES",
    salaire1: "Salaire 1 (net)", salaire2: "Salaire 2 (net)",
    noteSalaires: "Ajoutés à 100 % à ta rémunération et à ta trésorerie : déjà nets et taxés à la source, ils ne passent pas par la cascade.",
    encaissement: "Encaissement", depense: "Dépense",
    nouvelleDepense: "Nouvelle Dépense", montantDepense: "Montant dépensé",
    enveloppe: "ENVELOPPE IMPACTÉE", envOpe: "Dépenses Opérationnelles", envPerso: "Rémunération / Perso",
    validerDepense: "Enregistrer cette dépense",
    enveloppes: "ENVELOPPES RESTANTES", remuRestante: "Rémunération dispo", opeRestante: "Opérations dispo",
    passifs: "SUIVI DES PASSIFS", capitalRestant: "Capital restant dû", mensualite: "Mensualité",
    sortieDette: "Sortie de dette", rembourse: "remboursé", soldee: "Soldé",
    ajouterDette: "Ajouter un passif", nouvelleDette: "Nouveau Passif",
    libelleDettePlaceholder: "Ex : Prêt appartement, dette pro…",
    validerDette: "Suivre ce passif", envDette: "Mensualité de passif",
    mensualitesMois: "Mensualités passifs / mois",
    demoMois: "Simuler le prélèvement d'un mois (démo)",
    notePassifs: "Chaque mois écoulé, la mensualité est prélevée automatiquement sur ta trésorerie et le capital restant dû diminue.",
    pinTitre: "Code PIN", pinSaisir: "Saisis ton code PIN", pinCreer: "Choisis un code PIN (4 chiffres)",
    pinConfirmer: "Confirme ton code PIN", pinErreur: "Code incorrect", pinDiff: "Les codes ne correspondent pas",
    pinActiver: "Activer le code PIN", pinDesactiver: "Désactiver le code PIN",
    pinActif: "Verrouillage actif à l'ouverture", pinNote: "Le PIN protège l'affichage sur ton téléphone. Il est stocké haché, jamais en clair — mais ce n'est pas un chiffrement des données : la vraie sécurité viendra du backend en production.", tresoReelle: "TRÉSORERIE RÉELLE DISPONIBLE",
    live: "Qonto · live", soldeBrut: "Solde brut du compte (simulation)", duEtat: "Dû à l'État (impôts + cotisations)",
    qontoConnexion: "Qonto · connexion…", qontoConnecte: "Qonto · connecté", qontoErreur: "Qonto · hors ligne",
    qontoSolde: "Solde Qonto (temps réel)", qontoMaj: "maj", qontoIndispo: "Indisponible pour le moment",
    detail: "Détail", cascade: "CASCADE PROFIT FIRST", ventiles: "ventilés",
    remu: "Rémunération", profit: "Profit", ope: "Opérations", provEtat: "Provisions État",
    modules: "Modules", fiscalite: "Fiscalité", immobilier: "Immobilier", famille: "Famille", bourse: "Bourse",
    fiscSub: "IS · IR · Urssaf", immoSub: "Murabaha", famSub: "Avenir enfants", bourseSub: "Bourse Halal",
    historique: "HISTORIQUE DES FLUX", aucunFlux: "Aucun encaissement pour l'instant. Appuie sur + pour ventiler ton premier flux.",
    accueil: "Accueil", encaisser: "Encaisser",
    // Fiscalité
    fiscTitre: "Fiscalité au Réel", fiscSous: "Module Isolation Administrative",
    totalDu: "TOTAL DÛ À L'ÉTAT", provisionIsolee: "Provision isolée automatiquement de ta Trésorerie Réelle",
    regimeSociete: "REGIME D'IMPOSITION · SOCIÉTÉ", regimeIS: "IS (Société)", regimeIR: "IR (Revenu)",
    beneficeSASU: "Bénéfice imposable société (exercice projeté)", assietteIS: "Assiette de l'impôt — pas le chiffre d'affaires",
    caServices: "CA Micro · Prestations de services", caMarchandises: "CA Micro · Vente de marchandises",
    assietteUrssaf: "Assiette cotisations = CA encaissé",
    impotSociete: "IMPÔT SOCIÉTÉ", trancheReduite: "Tranche réduite — jusqu'à", trancheNormale: "Tranche normale — au-delà",
    tauxEffectif: "Taux effectif", cotisations: "COTISATIONS SOCIALES · MICRO",
    services: "Services", marchandises: "Marchandises",
    alerteIR: "Mode IR : le bénéfice remonte dans ton revenu imposable personnel. Le taux réel dépend du barème progressif de ton foyer — ce taux de provision est un forfait de sécurité, ajuste-le dans les réglages.",
    alerte25: "de bénéfice taxé au taux normal. Levier d'optimisation : rémunération, épargne, charges déductibles — à arbitrer avec ton expert-comptable.",
    disclaimer: "Estimation indicative. Le calcul réel dépend de l'exercice, des acomptes versés et de ta situation (ACRE, versement libératoire…). Ce module isole la provision — il ne remplace pas l'expert-comptable.",
    reglagesTaxe: "Paramètres de taxe",
    // Réglages
    regTitre: "Paramètres de Taxe", regSous: "Adaptation à ta législation locale",
    langue: "Langue", devise: "Devise", tauxFiscaux: "TAUX FISCAUX ÉDITABLES",
    seuilReduit: "Seuil du taux réduit (société)", tauxReduit: "Taux réduit société (%)",
    tauxNormal: "Taux normal société (%)", tauxIR: "Provision IR forfaitaire (%)",
    tauxServices: "Cotisations Services (%)", tauxMarchandises: "Cotisations Marchandises (%)",
    reset: "Rétablir les taux français", noteIntl: "Utilisateur hors France : adapte chaque taux à ta législation (US, UK, AU…). Les calculs utilisent ces valeurs immédiatement, partout dans l'app.",
    noteFx: "La devise change l'affichage, pas la valeur : aucune conversion de change n'est appliquée.",
    notePersist: "Sauvegarde automatique : tes encaissements, taux personnalisés, régime, langue et devise sont conservés d'une session à l'autre.",
    resetData: "Effacer toutes les données sauvegardées",
    resetDataConfirm: "Tout effacer ? Cette action est définitive.",
    chargement: "Chargement de ton empire…",
    // Encaissement
    nouvelEnc: "Nouvel Encaissement", montant: "Montant encaissé", libelle: "Libellé (optionnel)",
    libellePlaceholder: "Ex : Mission client, vente…", ventilation: "VENTILATION AUTOMATIQUE",
    valider: "Ventiler cet encaissement", annuler: "Annuler",
    // Murabaha
    immoTitre: "Projet Immobilier · Murabaha", immoSous: "Module Planification",
    apport: "APPORT CONSTITUÉ", verrouille: "Verrouillé", debloqueBadge: "Débloqué",
    prixVise: "Prix visé", apportRequis: "Apport requis", encore: "Encore",
    rythme: "à ton rythme de", deblocageEstime: "déblocage estimé en",
    financer: "Financer mon bien", seDebloque: "Se débloque quand ton apport atteint",
    transparence: "Transparence Murabaha :", transparenceTxt: "coût d'acquisition + marge connue à l'avance = prix final fixe. Aucun intérêt, aucun taux variable, aucune pénalité capitalisée.",
    felicitations: "Félicitations !", apportConstitue: "Ton apport de", merite: "est constitué. Tu as mérité l'accès au financement de ton bien.",
    miseEnRelation: "Être mis en relation", plusTard: "Plus tard",
    partenaires: "Organismes partenaires", partenairesTxt: "Ton dossier (apport constitué + historique d'épargne) sera transmis à l'organisme choisi. Financement 100 % Murabaha, sans Riba.",
    accord: "La transmission de ton dossier nécessite ton accord explicite.",
    demoEpargne: "MODE DÉMO — SIMULER L'ÉPARGNE", parMois: "/mois",
    // Famille
    famTitre: "Famille · Avenir des Enfants", famSous: "Module Transmission",
    capitalTotal: "CAPITAL TRANSMIS TOTAL", placements: "Placements éthiques", enfants: "enfants",
    objectifMajorite: "Objectif majorité :", objectif: "de l'objectif", verser: "Verser",
    simuPlacement: "Simulateur de placement éthique",
    simuTxt: "Projette la croissance du capital de chaque enfant via des fonds conformes (actifs tangibles, ETF filtrés). À venir : brique de calcul dédiée.",
    ans: "ans",
    // Bourse Halal
    bourseTitre: "Bourse Halal", bourseSousTitre: "Croissance du capital investi",
    capitalInvesti: "CAPITAL INVESTI PROJETÉ", versementMensuel: "Versement mensuel",
    rendementAnnuel: "Rendement annuel moyen visé (%)", horizon: "Horizon de projection",
    ansSuffix: "ans", capitalActuel: "Capital déjà investi",
    projectionCourbe: "Projection de croissance", parAn: "/an",
    totalVerse: "Total versé", plusValueEstimee: "Plus-value estimée",
    supportsEligibles: "SUPPORTS CONFORMES (INDICATIF)", etf1: "ETF actions mondiales filtrées charia",
    etf1Sub: "Ex : indices type MSCI World Islamic, sans dette excessive ni secteurs prohibés (Riba, alcool, jeu…)",
    etf2: "Actifs tangibles", etf2Sub: "Or physique, immobilier locatif — valeur adossée à un actif réel",
    etf3: "Comptes d'investissement participatifs", etf3Sub: "Partage des profits et pertes (Moudaraba/Moucharaka), sans intérêt fixe",
    disclaimerBourse: "Simulation indicative à but pédagogique, basée sur une hypothèse de rendement moyen — non garantie et non contractuelle. Ceci ne constitue pas un conseil en investissement personnalisé : les marchés actions comportent un risque de perte en capital. Rapproche-toi d'un conseiller en gestion de patrimoine agréé et vérifie la conformité charia de chaque support avant tout versement réel.",
    demoVersement: "Ajuster le versement mensuel (démo)",
  },
  en: {
    salam: "Salam, welcome back", remuLegitime: "MY RIGHTFUL COMPENSATION",
    pctEncaissements: "50% of income + net salaries − personal spending",
    revenusExternes: "EXTERNAL INCOME / SALARIES",
    salaire1: "Salary 1 (net)", salaire2: "Salary 2 (net)",
    noteSalaires: "Added 100% to your compensation and cash: already net and taxed at source, they skip the cascade.",
    encaissement: "Income", depense: "Expense",
    nouvelleDepense: "New Expense", montantDepense: "Amount spent",
    enveloppe: "IMPACTED ENVELOPE", envOpe: "Operating Expenses", envPerso: "Owner's Pay / Personal",
    validerDepense: "Record this expense",
    enveloppes: "REMAINING ENVELOPES", remuRestante: "Pay available", opeRestante: "Operating available",
    passifs: "LIABILITIES TRACKING", capitalRestant: "Outstanding principal", mensualite: "Monthly payment",
    sortieDette: "Debt-free by", rembourse: "repaid", soldee: "Paid off",
    ajouterDette: "Add a liability", nouvelleDette: "New Liability",
    libelleDettePlaceholder: "E.g.: Home loan, business debt…",
    validerDette: "Track this liability", envDette: "Liability payment",
    mensualitesMois: "Liability payments / month",
    demoMois: "Simulate one month's debit (demo)",
    notePassifs: "Every elapsed month, the payment is automatically debited from your cash and the outstanding principal decreases.",
    pinTitre: "PIN Code", pinSaisir: "Enter your PIN", pinCreer: "Choose a PIN (4 digits)",
    pinConfirmer: "Confirm your PIN", pinErreur: "Wrong PIN", pinDiff: "PINs don't match",
    pinActiver: "Enable PIN lock", pinDesactiver: "Disable PIN lock",
    pinActif: "Lock active on opening", pinNote: "The PIN protects the display on your phone. It's stored hashed, never in plain text — but it is not data encryption: real security will come from the production backend.", tresoReelle: "REAL AVAILABLE CASH",
    live: "Bank · live", soldeBrut: "Gross account balance (simulation)", duEtat: "Owed to tax authorities",
    qontoConnexion: "Qonto · connecting…", qontoConnecte: "Qonto · connected", qontoErreur: "Qonto · offline",
    qontoSolde: "Qonto balance (real-time)", qontoMaj: "updated", qontoIndispo: "Unavailable right now",
    detail: "Details", cascade: "PROFIT FIRST CASCADE", ventiles: "allocated",
    remu: "Owner's Pay", profit: "Profit", ope: "Operating", provEtat: "Tax Provisions",
    modules: "Modules", fiscalite: "Taxes", immobilier: "Real Estate", famille: "Family", bourse: "Investing",
    fiscSub: "Corp · Personal · Social", immoSub: "Murabaha", famSub: "Children's future", bourseSub: "Halal Investing",
    historique: "TRANSACTION HISTORY", aucunFlux: "No income yet. Tap + to allocate your first cash inflow.",
    accueil: "Home", encaisser: "New income",
    fiscTitre: "Real-Time Taxes", fiscSous: "Administrative Isolation Module",
    totalDu: "TOTAL OWED TO TAX AUTHORITIES", provisionIsolee: "Provision automatically isolated from your Real Cash",
    regimeSociete: "COMPANY TAX REGIME", regimeIS: "Corporate Tax", regimeIR: "Personal Income",
    beneficeSASU: "Company taxable profit (projected)", assietteIS: "Tax base — not revenue",
    caServices: "Sole trader revenue · Services", caMarchandises: "Sole trader revenue · Goods",
    assietteUrssaf: "Contribution base = collected revenue",
    impotSociete: "COMPANY TAX", trancheReduite: "Reduced bracket — up to", trancheNormale: "Standard bracket — above",
    tauxEffectif: "Effective rate", cotisations: "SOCIAL CONTRIBUTIONS · SOLE TRADER",
    services: "Services", marchandises: "Goods",
    alerteIR: "Personal income mode: profit flows into your personal taxable income. The real rate depends on your household's progressive brackets — this provision rate is a safety flat rate, adjust it in settings.",
    alerte25: "of profit taxed at the standard rate. Optimization levers: compensation, savings schemes, deductible expenses — review with your accountant.",
    disclaimer: "Indicative estimate. Actual tax depends on your fiscal year, prepayments and personal situation. This module isolates the provision — it does not replace your accountant.",
    reglagesTaxe: "Tax settings",
    regTitre: "Tax Settings", regSous: "Adapt to your local legislation",
    langue: "Language", devise: "Currency", tauxFiscaux: "EDITABLE TAX RATES",
    seuilReduit: "Reduced-rate threshold (company)", tauxReduit: "Company reduced rate (%)",
    tauxNormal: "Company standard rate (%)", tauxIR: "Personal income flat provision (%)",
    tauxServices: "Services contributions (%)", tauxMarchandises: "Goods contributions (%)",
    reset: "Restore French default rates", noteIntl: "Outside France (US, UK, AU…): adjust each rate to your legislation. Calculations use these values immediately, across the whole app.",
    noteFx: "Currency changes the display only, not the value: no FX conversion is applied.",
    notePersist: "Auto-save: your income entries, custom tax rates, regime, language and currency are kept across sessions.",
    resetData: "Clear all saved data",
    resetDataConfirm: "Delete everything? This cannot be undone.",
    chargement: "Loading your empire…",
    nouvelEnc: "New Income", montant: "Amount collected", libelle: "Label (optional)",
    libellePlaceholder: "E.g.: Client project, sale…", ventilation: "AUTOMATIC ALLOCATION",
    valider: "Allocate this income", annuler: "Cancel",
    immoTitre: "Real Estate · Murabaha", immoSous: "Planning Module",
    apport: "DOWN PAYMENT SAVED", verrouille: "Locked", debloqueBadge: "Unlocked",
    prixVise: "Target price", apportRequis: "Required down payment", encore: "Still",
    rythme: "at your pace of", deblocageEstime: "estimated unlock in",
    financer: "Finance my home", seDebloque: "Unlocks when your savings reach",
    transparence: "Murabaha transparency:", transparenceTxt: "acquisition cost + margin known upfront = fixed final price. No interest, no variable rate, no compounding penalties.",
    felicitations: "Congratulations!", apportConstitue: "Your down payment of", merite: "is complete. You've earned access to your home financing.",
    miseEnRelation: "Get connected", plusTard: "Later",
    partenaires: "Partner institutions", partenairesTxt: "Your file (saved down payment + savings history) will be sent to the institution you choose. 100% Murabaha financing, Riba-free.",
    accord: "Sharing your file requires your explicit consent.",
    demoEpargne: "DEMO MODE — SIMULATE SAVINGS", parMois: "/mo",
    famTitre: "Family · Children's Future", famSous: "Legacy Module",
    capitalTotal: "TOTAL CAPITAL PASSED ON", placements: "Ethical investments", enfants: "children",
    objectifMajorite: "Goal at 18:", objectif: "of the goal", verser: "Deposit",
    simuPlacement: "Ethical investment simulator",
    simuTxt: "Project each child's capital growth through compliant funds (tangible assets, screened ETFs). Coming soon: dedicated calculation module.",
    ans: "y.o.",
    // Halal Investing
    bourseTitre: "Halal Investing", bourseSousTitre: "Growth of invested capital",
    capitalInvesti: "PROJECTED INVESTED CAPITAL", versementMensuel: "Monthly contribution",
    rendementAnnuel: "Targeted average annual return (%)", horizon: "Projection horizon",
    ansSuffix: "years", capitalActuel: "Already invested",
    projectionCourbe: "Growth projection", parAn: "/yr",
    totalVerse: "Total contributed", plusValueEstimee: "Estimated gain",
    supportsEligibles: "COMPLIANT VEHICLES (INDICATIVE)", etf1: "Sharia-screened global equity ETFs",
    etf1Sub: "E.g.: MSCI World Islamic-type indices, excluding excessive debt and prohibited sectors (Riba, alcohol, gambling…)",
    etf2: "Tangible assets", etf2Sub: "Physical gold, rental real estate — value backed by a real asset",
    etf3: "Profit-sharing investment accounts", etf3Sub: "Profit-and-loss sharing (Mudaraba/Musharaka), no fixed interest",
    disclaimerBourse: "Indicative simulation for educational purposes, based on an assumed average return — not guaranteed and not contractual. This is not personalized investment advice: equity markets carry a risk of capital loss. Consult a licensed wealth advisor and verify each vehicle's Sharia compliance before any real contribution.",
    demoVersement: "Adjust the monthly contribution (demo)",
  },
};

// ================= DEVISES =================
const DEVISES = {
  EUR: { code: "EUR", locale: "fr-FR" },
  USD: { code: "USD", locale: "en-US" },
  GBP: { code: "GBP", locale: "en-GB" },
};

/* ============================================================
   ⚙️ MOTEUR FISCAL v2 — flexible & international
   Tous les taux sont des PARAMÈTRES (état éditable), plus des constantes.
   ============================================================ */
const DEFAUTS_FR = {
  seuilReduit: 42500,      // ✅ seuil légal français actuel (corrigé de 42 112)
  tauxReduit: 0.15,
  tauxNormal: 0.25,
  tauxIR: 0.30,            // provision forfaitaire mode IR (le réel dépend du barème du foyer)
  tauxServices: 0.212,     // Urssaf micro — prestations de services
  tauxMarchandises: 0.123, // Urssaf micro — vente de marchandises
};

/** Impôt société par tranches (mode IS) — fonction pure */
function calculImpotSociete(benefice, p) {
  const b = Math.max(benefice, 0);
  const trancheReduite = Math.min(b, p.seuilReduit) * p.tauxReduit;
  const trancheNormale = Math.max(b - p.seuilReduit, 0) * p.tauxNormal;
  const total = trancheReduite + trancheNormale;
  return { trancheReduite, trancheNormale, total, tauxEffectif: b > 0 ? total / b : 0 };
}

/** Provision forfaitaire mode IR — fonction pure */
function calculProvisionIR(benefice, p) {
  const b = Math.max(benefice, 0);
  return { total: b * p.tauxIR, taux: p.tauxIR };
}

/** Cotisations micro : deux flux distincts, deux taux — fonction pure */
function calculCotisations(caServices, caMarchandises, p) {
  const s = Math.max(caServices, 0) * p.tauxServices;
  const m = Math.max(caMarchandises, 0) * p.tauxMarchandises;
  return { services: s, marchandises: m, total: s + m };
}

/** Agrégat : LA source de vérité de la dette fiscale */
function calculProvisionsEtat({ regime, beneficeSASU, caServices, caMarchandises, params }) {
  const societe = regime === "IS"
    ? calculImpotSociete(beneficeSASU, params)
    : { ...calculProvisionIR(beneficeSASU, params), trancheReduite: 0, trancheNormale: 0, tauxEffectif: params.tauxIR };
  const cotis = calculCotisations(caServices, caMarchandises, params);
  return { societe, cotis, total: societe.total + cotis.total };
}

// ================= CASCADE PROFIT FIRST =================
const CASCADE = [
  { key: "remu", pct: 0.5, color: T.gold },
  { key: "profit", pct: 0.05, color: T.blue },
  { key: "ope", pct: 0.3, color: T.violet },
  { key: "provEtat", pct: 0.15, color: "#3A3F52" },
];
const ventiler = (montant) =>
  CASCADE.map((c) => ({ ...c, montant: montant * c.pct }));

// ================= DONNÉES DÉMO =================
const SOLDE_INITIAL = 12847.52;
const TX_DEMO = [
  { id: 1, type: "encaissement", label: "Mission conseil — Client A", montant: 6400, date: "2026-07-03", initial: true },
  { id: 2, type: "encaissement", label: "Missions Carlili — Juin", montant: 3450, date: "2026-07-01", initial: true },
  { id: 3, type: "depense", categorie: "ope", label: "Abonnements logiciels", montant: 186, date: "2026-07-05", initial: true },
];

const BIEN = { prix: 285000, tauxApport: 0.15 };
const APPORT_CIBLE = BIEN.prix * BIEN.tauxApport;
const EPARGNE_MENSUELLE = 1450;
const PALIERS = [0.25, 0.5, 0.75, 1];
const PARTENAIRES = [
  { nom: "570easi", tag: "Financement Murabaha" },
  { nom: "Noorassur", tag: "Immobilier & épargne" },
];
const ENFANTS = [
  { prenom: "Enfant 1", age: 6, capital: 2840, objectif: 15000, couleur: T.blue },
  { prenom: "Enfant 2", age: 3, capital: 1620, objectif: 15000, couleur: T.violet },
];

// ---- Passifs (dettes & engagements) ----
// paidThrough = dernier mois (YYYY-MM) dont la mensualité a été prélevée
const DETTES_DEMO = [
  {
    id: 1,
    label: "Prêt familial — Apport",
    capitalInitial: 15000,
    capital: 12200,
    mensualite: 350,
    paidThrough: moisActuel(),
  },
];

function moisActuel() {
  return new Date().toISOString().slice(0, 7); // "2026-07"
}
/** Nombre de mois entiers entre deux "YYYY-MM" (b − a, ≥ 0) */
function moisEcoules(a, b) {
  const [ay, am] = a.split("-").map(Number);
  const [by, bm] = b.split("-").map(Number);
  return Math.max((by - ay) * 12 + (bm - am), 0);
}
/** Date de sortie de dette estimée = aujourd'hui + ceil(capital / mensualité) mois */
function dateSortieDette(capital, mensualite, locale) {
  if (capital <= 0 || mensualite <= 0) return null;
  const d = new Date();
  d.setMonth(d.getMonth() + Math.ceil(capital / mensualite));
  return d.toLocaleDateString(locale, { month: "short", year: "numeric" });
}
/**
 * Applique n mensualités à une dette (dernière échéance possiblement partielle).
 * Retourne { dette mise à jour, paiements générés }.
 */
function preleverMensualites(dette, n, dateISO) {
  let capital = dette.capital;
  const paiements = [];
  for (let i = 0; i < n && capital > 0; i++) {
    const montant = Math.min(dette.mensualite, capital);
    capital -= montant;
    paiements.push({ montant, label: dette.label, date: dateISO });
  }
  return { dette: { ...dette, capital }, paiements };
}

// ================= UTILITAIRES =================
function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { prev.current = target; return setValue(target); }
    let raf;
    const from = prev.current;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/**
 * Projection de croissance d'un capital investi avec versements mensuels
 * réguliers et un rendement annuel moyen constant (intérêts composés
 * mensualisés) — fonction pure, aucune donnée de marché réelle.
 */
function projeterCroissanceBourse(capitalInitial, versementMensuel, tauxAnnuel, mois) {
  const tauxMensuel = tauxAnnuel / 12;
  let capital = capitalInitial;
  const serie = [{ mois: 0, capital }];
  for (let i = 1; i <= mois; i++) {
    capital = capital * (1 + tauxMensuel) + versementMensuel;
    serie.push({ mois: i, capital });
  }
  const totalVerse = capitalInitial + versementMensuel * mois;
  const plusValue = capital - totalVerse;
  return { capitalFinal: capital, totalVerse, plusValue, serie };
}

function dateDeblocage(restant, mensuel, locale) {
  if (restant <= 0) return null;
  const d = new Date();
  d.setMonth(d.getMonth() + Math.ceil(restant / mensuel));
  return d.toLocaleDateString(locale, { month: "long", year: "numeric" });
}

function Card({ children, style = {}, className = "" }) {
  return (
    <section
      className={className}
      style={{
        borderRadius: 22, border: `1px solid ${T.border}`,
        background: `linear-gradient(165deg, ${T.cardHi} 0%, ${T.card} 100%)`,
        padding: "18px 18px 16px", ...style,
      }}
    >
      {children}
    </section>
  );
}
function Kicker({ children, color = T.txtLow }) {
  return <p style={{ fontSize: 10.5, letterSpacing: "0.15em", color, fontWeight: 600 }}>{children}</p>;
}
function ScreenHeader({ title, sub, onBack, right = null }) {
  return (
    <header className="flex items-center gap-3 px-5 pt-6 pb-3">
      <button
        onClick={onBack} aria-label="Back"
        className="flex items-center justify-center transition-transform active:scale-90"
        style={{ width: 38, height: 38, borderRadius: 12, background: T.cardHi, border: `1px solid ${T.border}` }}
      >
        <ChevronLeft size={17} color={T.txtLow} />
      </button>
      <div className="flex-1">
        <p style={{ fontSize: 11, color: T.txtLow }}>{sub}</p>
        <p style={{ fontSize: 15, fontWeight: 600, color: T.txt }}>{title}</p>
      </div>
      {right}
    </header>
  );
}
function ChampMontant({ label, icone: Icone, accent, value, onChange, hint, suffix = "" }) {
  return (
    <div style={{ borderRadius: 16, border: `1px solid ${T.border}`, background: T.cardHi, padding: "12px 14px" }}>
      <div className="flex items-center gap-2 mb-2">
        {Icone && <Icone size={13} color={accent} />}
        <span style={{ fontSize: 11, color: T.txtLow, fontWeight: 600 }}>{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number" inputMode="decimal" min={0} value={value}
          onChange={(e) => onChange(Math.max(Number(e.target.value) || 0, 0))}
          aria-label={label} className="num w-full"
          style={{ background: "transparent", border: "none", outline: "none", fontSize: 20, fontWeight: 700, color: T.txt }}
        />
        <span className="num" style={{ fontSize: 14, color: T.txtGhost }}>{suffix}</span>
      </div>
      {hint && <p className="mt-1" style={{ fontSize: 10, color: T.txtGhost }}>{hint}</p>}
    </div>
  );
}
function Segmented({ options, value, onChange }) {
  return (
    <div className="flex" style={{ background: "#171A26", border: `1px solid ${T.border}`, borderRadius: 14, padding: 3 }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className="flex-1 transition-all"
          style={{
            fontSize: 11.5, fontWeight: 600, padding: "8px 6px", borderRadius: 11,
            color: value === o.value ? T.surface : T.txtLow,
            background: value === o.value ? goldGrad : "transparent",
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ================= ÉCRAN : ACCUEIL =================
function EcranAccueil({ naviguer, provisions, agregats, transactions, salaires, setSalaires, fmt, t, ouvrirEnc, ouvrirDep, lang, qonto, revolut, wise, traderepublic }) {
  const [showEtat, setShowEtat] = useState(false);
  const tresorerieReelle = agregats.soldeBrut - provisions.total;
  const remu = useCountUp(agregats.remuneration);
  const treso = useCountUp(tresorerieReelle, 800);

  return (
    <>
      <header className="flex items-center justify-between px-5 pt-6 pb-2">
        <div className="flex items-center gap-3">
          <div className="num flex items-center justify-center"
            style={{ width: 40, height: 40, borderRadius: 99, background: goldGrad, color: T.surface, fontWeight: 700, fontSize: 14 }}>
            HT
          </div>
          <div>
            <p style={{ fontSize: 11, color: T.txtLow }}>{t("salam")}</p>
            <p style={{ fontSize: 14, fontWeight: 600, color: T.txt }}>Hamara Touré</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => naviguer("reglages")} aria-label={t("regTitre")}
            className="flex items-center justify-center"
            style={{ width: 38, height: 38, borderRadius: 12, background: T.cardHi, border: `1px solid ${T.border}` }}>
            <Settings size={16} color={T.txtLow} />
          </button>
          <button className="relative flex items-center justify-center" aria-label="Notifications"
            style={{ width: 38, height: 38, borderRadius: 12, background: T.cardHi, border: `1px solid ${T.border}` }}>
            <Bell size={16} color={T.txtLow} />
            <span style={{ position: "absolute", top: 9, right: 10, width: 6, height: 6, borderRadius: 99, background: T.blue }} />
          </button>
        </div>
      </header>

      <main className="flex-1 px-5 pb-28">
        {/* COMPTEUR DORÉ */}
        <section className="relative mt-4 overflow-hidden"
          style={{
            borderRadius: 24, border: "1px solid rgba(232,197,95,0.25)",
            background: "radial-gradient(120% 140% at 50% 0%, rgba(232,197,95,0.14) 0%, rgba(20,22,31,0.9) 55%, #0D0F16 100%)",
            padding: "26px 20px 22px",
          }}>
          <div className="glow" style={{
            position: "absolute", top: -70, left: "50%", transform: "translateX(-50%)",
            width: 260, height: 140,
            background: "radial-gradient(ellipse, rgba(232,197,95,0.28), transparent 70%)",
            animation: "pulseGlow 4s ease-in-out infinite", pointerEvents: "none",
          }} />
          <div className="relative flex flex-col items-center text-center">
            <Kicker color="#C9A94E">{t("remuLegitime")}</Kicker>
            <p className="num mt-3" style={{ fontSize: 42, fontWeight: 700, lineHeight: 1, ...goldText }}>
              {fmt(remu)}
            </p>
            <div className="flex items-center gap-1.5 mt-3"
              style={{ background: "rgba(232,197,95,0.08)", border: "1px solid rgba(232,197,95,0.2)", borderRadius: 99, padding: "5px 12px" }}>
              <TrendingUp size={12} color={T.gold} />
              <span style={{ fontSize: 11.5, color: T.gold, fontWeight: 500 }}>{t("pctEncaissements")}</span>
            </div>
          </div>
        </section>

        {/* REVENUS EXTERNES / SALAIRES — 100 % nets, hors cascade */}
        <Card className="mt-4">
          <div className="flex items-center justify-between mb-3">
            <Kicker>{t("revenusExternes")}</Kicker>
            <span className="num" style={{ fontSize: 11.5, color: T.green, fontWeight: 700 }}>
              +{fmt(agregats.totalSalaires, 0)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <ChampMontant
              label={t("salaire1")} icone={Wallet2} accent={T.green}
              value={salaires.s1}
              onChange={(v) => setSalaires((s) => ({ ...s, s1: v }))}
            />
            <ChampMontant
              label={t("salaire2")} icone={Wallet2} accent={T.green}
              value={salaires.s2}
              onChange={(v) => setSalaires((s) => ({ ...s, s2: v }))}
            />
          </div>
          <p className="mt-3" style={{ fontSize: 10.5, color: T.txtGhost, lineHeight: 1.5 }}>
            {t("noteSalaires")}
          </p>
        </Card>

        {/* TRÉSORERIE RÉELLE */}
        <Card className="mt-4">
          <div className="flex items-center justify-between">
            <Kicker>{t("tresoReelle")}</Kicker>
            <span style={{
              fontSize: 10, fontWeight: 600,
              color: qonto.status === "connected" ? T.blue : qonto.status === "error" ? T.red : T.txtGhost,
              background: qonto.status === "connected" ? "rgba(91,140,255,0.1)" : qonto.status === "error" ? "rgba(255,90,90,0.1)" : "rgba(154,164,192,0.1)",
              border: `1px solid ${qonto.status === "connected" ? "rgba(91,140,255,0.25)" : qonto.status === "error" ? "rgba(255,90,90,0.25)" : "rgba(154,164,192,0.25)"}`,
              borderRadius: 99, padding: "3px 9px",
            }}>
              {qonto.status === "connected" ? t("qontoConnecte") : qonto.status === "error" ? t("qontoErreur") : t("qontoConnexion")}
            </span>
          </div>
          <p className="num mt-2" style={{ fontSize: 30, fontWeight: 600, color: T.txt }}>{fmt(treso)}</p>

          {/* Soldes des comptes bancaires réels — Format B : Qonto regroupé */}
          <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${T.borderSoft}` }}>
            {/* QONTO (Compte principal + Compte courant d'associé) */}
            <div style={{
              borderRadius: 14, border: `1px solid ${T.border}`, background: T.cardHi, padding: "12px 14px", marginBottom: 10
            }}>
              <p style={{ fontSize: 11.5, color: T.txtLow, fontWeight: 600, marginBottom: 8 }}>Qonto</p>
              {qonto.status === "connected" ? (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                    <span style={{ fontSize: 10.5, color: T.txtMid }}>Compte principal</span>
                    <span className="num" style={{ fontSize: 15, fontWeight: 700, color: T.blue }}>{fmt(qonto.balance)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span style={{ fontSize: 10.5, color: T.txtMid }}>Compte d'associé</span>
                    <span className="num" style={{ fontSize: 15, fontWeight: 700, color: T.gold }}>{fmt(qonto.balanceAides || 0)}</span>
                  </div>
                  <p style={{ fontSize: 9, color: T.txtGhost, marginTop: 6 }}>
                    Mis à jour {new Date(qonto.updatedAt).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </>
              ) : qonto.status === "error" ? (
                <p style={{ fontSize: 10.5, color: T.red }}>Erreur de connexion</p>
              ) : (
                <p style={{ fontSize: 10.5, color: T.txtGhost }}>Chargement…</p>
              )}
            </div>

            {/* Autres comptes bancaires (Revolut, Wise, Trade Rep) */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: "Revolut", account: revolut, color: "#00D084" },
                { name: "Wise", account: wise, color: "#FE2E5D" },
                { name: "Trade Rep.", account: traderepublic, color: "#1E3A5F" },
              ].map(({ name, account, color }) => (
                <div key={name} style={{
                  borderRadius: 12, border: `1px solid ${T.border}`, background: T.cardHi, padding: "10px 12px"
                }}>
                  <p style={{ fontSize: 10.5, color: T.txtLow, fontWeight: 600, marginBottom: 4 }}>{name}</p>
                  {account.status === "connected" ? (
                    <>
                      <p className="num" style={{ fontSize: 14, fontWeight: 700, color }}>{fmt(account.balance)}</p>
                      <p style={{ fontSize: 9, color: T.txtGhost, marginTop: 2 }}>
                        {new Date(account.updatedAt).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </>
                  ) : account.status === "error" ? (
                    <p style={{ fontSize: 10.5, color: T.red }}>Erreur</p>
                  ) : (
                    <p style={{ fontSize: 10.5, color: T.txtGhost }}>…</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-3 flex flex-col gap-2" style={{ borderTop: `1px solid ${T.borderSoft}` }}>
            <div className="flex items-center justify-between">
              <span style={{ fontSize: 12, color: T.txtLow }}>{t("soldeBrut")}</span>
              <span className="num" style={{ fontSize: 12.5, color: "#CDD1E0" }}>{fmt(agregats.soldeBrut)}</span>
            </div>
            {agregats.totalMensualites > 0 && (
              <div className="flex items-center justify-between">
                <span style={{ fontSize: 12, color: T.txtLow }}>{t("mensualitesMois")}</span>
                <span className="num" style={{ fontSize: 12.5, color: T.red }}>
                  −{fmt(agregats.totalMensualites, 0)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span style={{ fontSize: 12, color: T.txtLow }}>{t("duEtat")}</span>
              <button onClick={() => setShowEtat((v) => !v)} className="flex items-center gap-2"
                aria-label={showEtat ? "Hide" : "Show"}>
                <span className="num" style={{
                  fontSize: 12.5, color: showEtat ? T.violet : T.txtGhost,
                  letterSpacing: showEtat ? 0 : "0.15em",
                }}>
                  {showEtat ? "− " + fmt(provisions.total) : "••••••"}
                </span>
                {showEtat ? <EyeOff size={13} color={T.violet} /> : <Eye size={13} color={T.txtGhost} />}
              </button>
            </div>
            {showEtat && (
              <button onClick={() => naviguer("fiscalite")}
                className="flex items-center justify-between mt-1"
                style={{ background: "rgba(155,108,255,0.07)", border: "1px solid rgba(155,108,255,0.2)", borderRadius: 12, padding: "8px 12px" }}>
                <span style={{ fontSize: 11, color: T.txtMid }}>
                  {t("impotSociete").split("·")[0].trim()}{" "}
                  <span className="num" style={{ color: T.txt, fontWeight: 600 }}>{fmt(provisions.societe.total)}</span>
                  {"  ·  "}Urssaf{" "}
                  <span className="num" style={{ color: T.txt, fontWeight: 600 }}>{fmt(provisions.cotis.total)}</span>
                </span>
                <span className="flex items-center gap-0.5" style={{ fontSize: 10.5, color: T.violet, fontWeight: 600 }}>
                  {t("detail")} <ChevronRight size={12} />
                </span>
              </button>
            )}
          </div>
        </Card>

        {/* CASCADE */}
        <Card className="mt-4" style={{ background: T.card }}>
          <div className="flex items-center justify-between mb-3">
            <Kicker>{t("cascade")}</Kicker>
            <span className="num" style={{ fontSize: 11.5, color: T.blue }}>
              {fmt(agregats.encaissements, 0)} {t("ventiles")}
            </span>
          </div>
          <div className="flex w-full overflow-hidden" style={{ height: 6, borderRadius: 99, background: "#14161F" }}>
            {CASCADE.map((s) => (
              <div key={s.key} style={{ width: `${s.pct * 100}%`, background: s.color, opacity: s.key === "provEtat" ? 0.55 : 1 }} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
            {CASCADE.map((s) => (
              <div key={s.key} className="flex items-center gap-1">
                <span style={{
                  width: 7, height: 7, borderRadius: 99, display: "inline-block",
                  background: s.color, opacity: s.key === "provEtat" ? 0.55 : 1,
                }} />
                <span style={{ fontSize: 11, color: T.txtLow }}>
                  {t(s.key)} <span style={{ color: "#CDD1E0", fontWeight: 600 }}>{Math.round(s.pct * 100)}%</span>
                </span>
              </div>
            ))}
          </div>

          {/* Enveloppes restantes après dépenses — le reste-à-vivre exact */}
          <div className="mt-4 pt-3" style={{ borderTop: `1px solid ${T.borderSoft}` }}>
            <Kicker>{t("enveloppes")}</Kicker>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <div style={{ borderRadius: 14, background: "rgba(232,197,95,0.06)", border: "1px solid rgba(232,197,95,0.18)", padding: "10px 12px" }}>
                <p style={{ fontSize: 10, color: T.txtLow, fontWeight: 600 }}>{t("remuRestante")}</p>
                <p className="num mt-1" style={{ fontSize: 16, fontWeight: 700, color: agregats.remuneration < 0 ? T.red : T.gold }}>
                  {fmt(agregats.remuneration, 0)}
                </p>
              </div>
              <div style={{ borderRadius: 14, background: "rgba(155,108,255,0.06)", border: "1px solid rgba(155,108,255,0.18)", padding: "10px 12px" }}>
                <p style={{ fontSize: 10, color: T.txtLow, fontWeight: 600 }}>{t("opeRestante")}</p>
                <p className="num mt-1" style={{ fontSize: 16, fontWeight: 700, color: agregats.enveloppeOpe < 0 ? T.red : T.violet }}>
                  {fmt(agregats.enveloppeOpe, 0)}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* HISTORIQUE DES FLUX */}
        <Card className="mt-4" style={{ background: T.card }}>
          <div className="flex items-center justify-between mb-3">
            <Kicker>{t("historique")}</Kicker>
            <div className="flex items-center gap-3">
              <button onClick={ouvrirDep} className="flex items-center gap-1"
                style={{ fontSize: 11, color: T.red, fontWeight: 600 }}>
                {t("depense")} <TrendingDown size={12} />
              </button>
              <button onClick={ouvrirEnc} className="flex items-center gap-1"
                style={{ fontSize: 11, color: T.gold, fontWeight: 600 }}>
                {t("encaisser")} <Plus size={12} />
              </button>
            </div>
          </div>
          {transactions.length === 0 ? (
            <p style={{ fontSize: 11.5, color: T.txtGhost, lineHeight: 1.5 }}>{t("aucunFlux")}</p>
          ) : (
            <div className="flex flex-col gap-3">
              {[...transactions].reverse().slice(0, 6).map((tx) => {
                const estDep = tx.type === "depense";
                return (
                  <div key={tx.id} style={{ borderBottom: `1px solid ${T.borderSoft}`, paddingBottom: 10 }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="flex items-center justify-center"
                          style={{
                            width: 30, height: 30, borderRadius: 10,
                            background: estDep ? "rgba(232,106,106,0.1)" : "rgba(95,212,154,0.1)",
                            border: estDep ? "1px solid rgba(232,106,106,0.25)" : "1px solid rgba(95,212,154,0.25)",
                          }}>
                          {estDep
                            ? <TrendingDown size={13} color={T.red} />
                            : <TrendingUp size={13} color={T.green} />}
                        </span>
                        <div>
                          <p style={{ fontSize: 12, fontWeight: 600, color: T.txt }}>{tx.label}</p>
                          <p style={{ fontSize: 10, color: T.txtGhost }}>
                            {tx.date}
                            {estDep && (
                              <span style={{
                                color: tx.categorie === "remu" ? T.gold
                                  : tx.categorie === "dette" ? T.blue : T.violet,
                              }}>
                                {" "}· {tx.categorie === "remu" ? t("envPerso")
                                  : tx.categorie === "dette" ? t("envDette") : t("envOpe")}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="num" style={{ fontSize: 13, fontWeight: 700, color: estDep ? T.red : T.green }}>
                        {estDep ? "−" : "+"}{fmt(tx.montant, 0)}
                      </span>
                    </div>
                    {/* mini-ventilation : uniquement pour les encaissements */}
                    {!estDep && (
                      <>
                        <div className="flex w-full overflow-hidden mt-2" style={{ height: 4, borderRadius: 99, background: "#14161F" }}>
                          {ventiler(tx.montant).map((v) => (
                            <div key={v.key} style={{ width: `${v.pct * 100}%`, background: v.color, opacity: v.key === "provEtat" ? 0.55 : 1 }} />
                          ))}
                        </div>
                        <div className="flex justify-between mt-1.5">
                          {ventiler(tx.montant).map((v) => (
                            <span key={v.key} className="num" style={{ fontSize: 9.5, color: v.key === "provEtat" ? T.txtGhost : v.color }}>
                              {fmt(v.montant, 0)}
                            </span>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* MODULES */}
        <section className="mt-6">
          <p className="mb-3 px-0.5" style={{ fontSize: 13.5, fontWeight: 600, color: T.txt }}>{t("modules")}</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Scale, title: t("fiscalite"), sub: t("fiscSub"), accent: T.violet, dest: "fiscalite" },
              { icon: Landmark, title: t("immobilier"), sub: t("immoSub"), accent: T.gold, dest: "murabaha" },
              { icon: HeartHandshake, title: t("famille"), sub: t("famSub"), accent: T.blue, dest: "famille" },
              { icon: TrendingUp, title: t("bourse"), sub: t("bourseSub"), accent: T.green, dest: "bourse" },
            ].map(({ icon: Icon, title, sub, accent, dest }) => (
              <button key={title} onClick={() => naviguer(dest)}
                className="flex flex-col items-start gap-3 text-left w-full transition-transform duration-150 active:scale-95"
                style={{
                  background: "linear-gradient(160deg, #141722 0%, #0F1119 100%)",
                  border: `1px solid ${T.border}`, borderRadius: 18, padding: "14px 12px",
                }}>
                <span className="flex items-center justify-center"
                  style={{ width: 36, height: 36, borderRadius: 12, background: accent + "1A", border: `1px solid ${accent}40` }}>
                  <Icon size={17} color={accent} strokeWidth={2} />
                </span>
                <span>
                  <span className="block" style={{ fontSize: 13, fontWeight: 600, color: T.txt }}>{title}</span>
                  <span className="block mt-0.5" style={{ fontSize: 10.5, color: T.txtLow }}>{sub}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

// ================= MODAL : FLUX (ENCAISSEMENT / DÉPENSE) =================
function ModalFlux({ modeInitial, fermer, ajouter, fmt, t }) {
  const [mode, setMode] = useState(modeInitial === "depense" ? "depense" : "encaissement");
  const [montant, setMontant] = useState(0);
  const [label, setLabel] = useState("");
  const [categorie, setCategorie] = useState("ope"); // enveloppe impactée par la dépense
  const lignes = ventiler(montant);
  const estDepense = mode === "depense";

  return (
    <div className="fixed inset-0 flex items-end justify-center"
      style={{ background: "rgba(5,6,9,0.8)", backdropFilter: "blur(6px)", zIndex: 70 }}
      onClick={fermer}>
      <div className="anim w-full" onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 420, borderRadius: "26px 26px 0 0",
          border: `1px solid ${T.border}`, borderBottom: "none",
          background: T.card, padding: "22px 20px 30px",
          animation: "popIn .35s cubic-bezier(.22,1,.36,1)",
        }}>
        <div className="flex items-center justify-between mb-3">
          <p style={{ fontSize: 15, fontWeight: 700, color: T.txt }}>
            {estDepense ? t("nouvelleDepense") : t("nouvelEnc")}
          </p>
          <button onClick={fermer} aria-label={t("annuler")}><X size={18} color={T.txtGhost} /></button>
        </div>

        {/* Bascule Encaissement / Dépense */}
        <Segmented
          options={[
            { value: "encaissement", label: "+ " + t("encaissement") },
            { value: "depense", label: "− " + t("depense") },
          ]}
          value={mode}
          onChange={setMode}
        />

        <div className="mt-3">
          <ChampMontant
            label={estDepense ? t("montantDepense") : t("montant")}
            accent={estDepense ? T.red : T.gold}
            value={montant} onChange={setMontant}
          />
        </div>

        <div className="mt-3" style={{ borderRadius: 16, border: `1px solid ${T.border}`, background: T.cardHi, padding: "12px 14px" }}>
          <span style={{ fontSize: 11, color: T.txtLow, fontWeight: 600 }}>{t("libelle")}</span>
          <input
            type="text" value={label} onChange={(e) => setLabel(e.target.value)}
            placeholder={t("libellePlaceholder")} aria-label={t("libelle")}
            className="w-full mt-1"
            style={{ background: "transparent", border: "none", outline: "none", fontSize: 14, color: T.txt }}
          />
        </div>

        {estDepense ? (
          /* Choix de l'enveloppe impactée */
          <div className="mt-4">
            <Kicker>{t("enveloppe")}</Kicker>
            <div className="grid grid-cols-2 gap-3 mt-3">
              {[
                { value: "ope", label: t("envOpe"), icone: Briefcase, accent: T.violet },
                { value: "remu", label: t("envPerso"), icone: Wallet2, accent: T.gold },
              ].map(({ value, label: lbl, icone: Icone, accent }) => {
                const actif = categorie === value;
                return (
                  <button key={value} onClick={() => setCategorie(value)}
                    className="flex flex-col items-start gap-2 text-left transition-transform active:scale-95"
                    style={{
                      borderRadius: 16, padding: "12px 13px",
                      background: actif ? accent + "14" : T.cardHi,
                      border: `1px solid ${actif ? accent + "66" : T.border}`,
                      transition: "all .2s",
                    }}>
                    <Icone size={16} color={actif ? accent : T.txtGhost} />
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: actif ? T.txt : T.txtLow, lineHeight: 1.3 }}>
                      {lbl}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Aperçu de ventilation en direct */
          <div className="mt-4">
            <Kicker>{t("ventilation")}</Kicker>
            <div className="flex flex-col gap-2 mt-3">
              {lignes.map((v) => (
                <div key={v.key} className="flex items-center justify-between">
                  <span className="flex items-center gap-2" style={{ fontSize: 12, color: T.txtMid }}>
                    <span style={{
                      width: 8, height: 8, borderRadius: 99, background: v.color,
                      opacity: v.key === "provEtat" ? 0.55 : 1, display: "inline-block",
                    }} />
                    {t(v.key)} · {Math.round(v.pct * 100)}%
                  </span>
                  <span className="num" style={{ fontSize: 13, fontWeight: 700, color: v.key === "provEtat" ? T.txtLow : T.txt }}>
                    {fmt(v.montant)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          disabled={montant <= 0}
          onClick={() => { ajouter(mode, montant, label, categorie); fermer(); }}
          className="w-full flex items-center justify-center gap-2 mt-5 transition-transform active:scale-95"
          style={{
            borderRadius: 16, padding: "15px 0", fontSize: 14, fontWeight: 700,
            color: montant > 0 ? (estDepense ? T.txt : T.surface) : T.txtGhost,
            background: montant > 0
              ? (estDepense ? "linear-gradient(135deg, #E86A6A, #B84545)" : goldGrad)
              : T.cardHi,
            border: montant > 0 ? "none" : `1px solid ${T.border}`,
            boxShadow: montant > 0
              ? (estDepense ? "0 8px 28px rgba(232,106,106,0.3)" : "0 8px 28px rgba(232,197,95,0.35)")
              : "none",
            cursor: montant > 0 ? "pointer" : "not-allowed",
          }}>
          <Sparkles size={16} /> {estDepense ? t("validerDepense") : t("valider")}
        </button>
      </div>
    </div>
  );
}

// ================= ÉCRAN : FISCALITÉ =================
function EcranFiscalite({ retour, naviguer, etat, setEtat, provisions, fmt, t, pctFmt }) {
  const { regime, beneficeSASU, caServices, caMarchandises, params } = etat;
  const totalAnime = useCountUp(provisions.total, 600);
  const partNormale = regime === "IS" ? Math.max(beneficeSASU - params.seuilReduit, 0) : 0;

  return (
    <>
      <ScreenHeader
        title={t("fiscTitre")} sub={t("fiscSous")} onBack={retour}
        right={
          <button onClick={() => naviguer("reglages")} aria-label={t("regTitre")}
            className="flex items-center justify-center"
            style={{ width: 38, height: 38, borderRadius: 12, background: T.cardHi, border: `1px solid ${T.border}` }}>
            <Settings size={16} color={T.violet} />
          </button>
        }
      />
      <main className="flex-1 px-5 pb-28">
        <section className="relative mt-2 overflow-hidden text-center"
          style={{
            borderRadius: 24, border: "1px solid rgba(155,108,255,0.3)",
            background: "radial-gradient(120% 140% at 50% 0%, rgba(155,108,255,0.14) 0%, #0D0F16 60%)",
            padding: "24px 20px",
          }}>
          <Kicker color="#A98BE8">{t("totalDu")}</Kicker>
          <p className="num mt-3" style={{ fontSize: 36, fontWeight: 700, lineHeight: 1, color: T.txt }}>
            {fmt(totalAnime)}
          </p>
          <p className="mt-2" style={{ fontSize: 11.5, color: T.txtLow }}>{t("provisionIsolee")}</p>
        </section>

        {/* Bascule IS / IR */}
        <div className="mt-4">
          <Kicker>{t("regimeSociete")}</Kicker>
          <div className="mt-2">
            <Segmented
              options={[
                { value: "IS", label: t("regimeIS") },
                { value: "IR", label: t("regimeIR") },
              ]}
              value={regime}
              onChange={(v) => setEtat((s) => ({ ...s, regime: v }))}
            />
          </div>
        </div>

        {/* Entrées */}
        <div className="grid grid-cols-1 gap-3 mt-4">
          <ChampMontant
            label={t("beneficeSASU")} icone={Briefcase} accent={T.violet}
            value={beneficeSASU}
            onChange={(v) => setEtat((s) => ({ ...s, beneficeSASU: v }))}
            hint={t("assietteIS")}
          />
          <ChampMontant
            label={`${t("caServices")} (${pctFmt(params.tauxServices)})`} icone={Bike} accent={T.blue}
            value={caServices}
            onChange={(v) => setEtat((s) => ({ ...s, caServices: v }))}
            hint={t("assietteUrssaf")}
          />
          <ChampMontant
            label={`${t("caMarchandises")} (${pctFmt(params.tauxMarchandises)})`} icone={Package} accent={T.green}
            value={caMarchandises}
            onChange={(v) => setEtat((s) => ({ ...s, caMarchandises: v }))}
            hint={t("assietteUrssaf")}
          />
        </div>

        {/* Détail impôt société */}
        <Card className="mt-4" style={{ borderRadius: 20 }}>
          <div className="flex items-center justify-between mb-3">
            <Kicker>{t("impotSociete")} · {regime}</Kicker>
            <span className="num" style={{ fontSize: 12, color: T.violet, fontWeight: 700 }}>
              {fmt(provisions.societe.total)}
            </span>
          </div>

          {regime === "IS" ? (
            <>
              <div className="flex w-full overflow-hidden" style={{ height: 8, borderRadius: 99, background: "#14161F" }}>
                {beneficeSASU > 0 && (
                  <>
                    <div style={{
                      width: `${(Math.min(beneficeSASU, params.seuilReduit) / Math.max(beneficeSASU, 1)) * 100}%`,
                      background: T.violet, opacity: 0.85,
                    }} />
                    <div style={{ width: `${(partNormale / Math.max(beneficeSASU, 1)) * 100}%`, background: T.red }} />
                  </>
                )}
              </div>
              <div className="flex flex-col gap-2 mt-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5" style={{ fontSize: 11.5, color: T.txtLow }}>
                    <span style={{ width: 7, height: 7, borderRadius: 99, background: T.violet, display: "inline-block" }} />
                    {pctFmt(params.tauxReduit)} — {t("trancheReduite")} {fmt(params.seuilReduit, 0)}
                  </span>
                  <span className="num" style={{ fontSize: 12, color: T.txt, fontWeight: 600 }}>
                    {fmt(provisions.societe.trancheReduite)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5" style={{ fontSize: 11.5, color: T.txtLow }}>
                    <span style={{ width: 7, height: 7, borderRadius: 99, background: T.red, display: "inline-block" }} />
                    {pctFmt(params.tauxNormal)} — {t("trancheNormale")}
                  </span>
                  <span className="num" style={{ fontSize: 12, color: partNormale > 0 ? T.txt : T.txtGhost, fontWeight: 600 }}>
                    {fmt(provisions.societe.trancheNormale)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2" style={{ borderTop: `1px solid ${T.borderSoft}` }}>
                  <span style={{ fontSize: 11.5, color: T.txtLow }}>{t("tauxEffectif")}</span>
                  <span className="num" style={{ fontSize: 12, color: T.violet, fontWeight: 700 }}>
                    {pctFmt(provisions.societe.tauxEffectif)}
                  </span>
                </div>
              </div>
              {partNormale > 0 && (
                <div className="flex items-start gap-2 mt-3"
                  style={{ background: "rgba(232,106,106,0.07)", border: "1px solid rgba(232,106,106,0.25)", borderRadius: 12, padding: "9px 12px" }}>
                  <TrendingUp size={13} color={T.red} style={{ marginTop: 1, flexShrink: 0 }} />
                  <p style={{ fontSize: 10.5, color: T.txtMid, lineHeight: 1.5 }}>
                    <span className="num" style={{ color: T.red, fontWeight: 700 }}>{fmt(partNormale, 0)}</span>{" "}
                    {t("alerte25")}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-start gap-2"
              style={{ background: "rgba(232,197,95,0.06)", border: "1px solid rgba(232,197,95,0.2)", borderRadius: 12, padding: "10px 12px" }}>
              <ShieldCheck size={14} color={T.gold} style={{ marginTop: 1, flexShrink: 0 }} />
              <p style={{ fontSize: 11, color: T.txtMid, lineHeight: 1.55 }}>
                <span className="num" style={{ color: T.gold, fontWeight: 700 }}>{pctFmt(params.tauxIR)}</span>{" "}
                {t("alerteIR")}
              </p>
            </div>
          )}
        </Card>

        {/* Cotisations micro — deux flux */}
        <Card className="mt-3" style={{ borderRadius: 20 }}>
          <div className="flex items-center justify-between mb-2">
            <Kicker>{t("cotisations")}</Kicker>
            <span className="num" style={{ fontSize: 12, color: T.blue, fontWeight: 700 }}>
              {fmt(provisions.cotis.total)}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5" style={{ fontSize: 11.5, color: T.txtLow }}>
                <Bike size={12} color={T.blue} /> {t("services")} · {pctFmt(params.tauxServices)}
              </span>
              <span className="num" style={{ fontSize: 12, color: T.txt, fontWeight: 600 }}>
                {fmt(provisions.cotis.services)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5" style={{ fontSize: 11.5, color: T.txtLow }}>
                <Package size={12} color={T.green} /> {t("marchandises")} · {pctFmt(params.tauxMarchandises)}
              </span>
              <span className="num" style={{ fontSize: 12, color: T.txt, fontWeight: 600 }}>
                {fmt(provisions.cotis.marchandises)}
              </span>
            </div>
          </div>
        </Card>

        <Card className="flex items-start gap-3 mt-4" style={{ padding: "14px 16px", borderRadius: 18, background: T.card }}>
          <ShieldCheck size={16} color={T.gold} style={{ marginTop: 2, flexShrink: 0 }} />
          <p style={{ fontSize: 11, color: T.txtLow, lineHeight: 1.55 }}>{t("disclaimer")}</p>
        </Card>
      </main>
    </>
  );
}

// ================= ÉCRAN : PARAMÈTRES DE TAXE =================
function EcranReglages({ retour, etat, setEtat, lang, setLang, devise, setDevise, t, fmt, effacerDonnees, pinActif, ouvrirPin }) {
  const { params } = etat;
  const [confirmeEffacement, setConfirmeEffacement] = useState(false);
  const setParam = (k, v) => setEtat((s) => ({ ...s, params: { ...s.params, [k]: v } }));
  const setTauxPct = (k) => (v) => setParam(k, Math.min(Math.max(v, 0), 100) / 100);

  return (
    <>
      <ScreenHeader title={t("regTitre")} sub={t("regSous")} onBack={retour} />
      <main className="flex-1 px-5 pb-28">
        {/* Langue & Devise */}
        <div className="grid grid-cols-2 gap-3 mt-2">
          <div>
            <Kicker>{t("langue")}</Kicker>
            <div className="mt-2">
              <Segmented
                options={[{ value: "fr", label: "FR 🇫🇷" }, { value: "en", label: "EN 🇬🇧" }]}
                value={lang} onChange={setLang}
              />
            </div>
          </div>
          <div>
            <Kicker>{t("devise")}</Kicker>
            <div className="mt-2">
              <Segmented
                options={[{ value: "EUR", label: "€" }, { value: "USD", label: "$" }, { value: "GBP", label: "£" }]}
                value={devise} onChange={setDevise}
              />
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 mt-3"
          style={{ background: "rgba(91,140,255,0.07)", border: "1px solid rgba(91,140,255,0.2)", borderRadius: 12, padding: "9px 12px" }}>
          <Globe size={13} color={T.blue} style={{ marginTop: 1, flexShrink: 0 }} />
          <p style={{ fontSize: 10.5, color: T.txtMid, lineHeight: 1.5 }}>{t("noteFx")}</p>
        </div>

        {/* Taux éditables */}
        <div className="mt-5">
          <Kicker>{t("tauxFiscaux")}</Kicker>
          <div className="grid grid-cols-1 gap-3 mt-3">
            <ChampMontant
              label={t("seuilReduit")} icone={Scale} accent={T.violet}
              value={params.seuilReduit}
              onChange={(v) => setParam("seuilReduit", v)}
            />
            <div className="grid grid-cols-2 gap-3">
              <ChampMontant label={t("tauxReduit")} accent={T.violet} suffix="%"
                value={+(params.tauxReduit * 100).toFixed(2)} onChange={setTauxPct("tauxReduit")} />
              <ChampMontant label={t("tauxNormal")} accent={T.red} suffix="%"
                value={+(params.tauxNormal * 100).toFixed(2)} onChange={setTauxPct("tauxNormal")} />
            </div>
            <ChampMontant label={t("tauxIR")} accent={T.gold} suffix="%"
              value={+(params.tauxIR * 100).toFixed(2)} onChange={setTauxPct("tauxIR")} />
            <div className="grid grid-cols-2 gap-3">
              <ChampMontant label={t("tauxServices")} icone={Bike} accent={T.blue} suffix="%"
                value={+(params.tauxServices * 100).toFixed(2)} onChange={setTauxPct("tauxServices")} />
              <ChampMontant label={t("tauxMarchandises")} icone={Package} accent={T.green} suffix="%"
                value={+(params.tauxMarchandises * 100).toFixed(2)} onChange={setTauxPct("tauxMarchandises")} />
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 mt-4"
          style={{ background: "rgba(232,197,95,0.06)", border: "1px solid rgba(232,197,95,0.2)", borderRadius: 12, padding: "10px 12px" }}>
          <Globe size={13} color={T.gold} style={{ marginTop: 1, flexShrink: 0 }} />
          <p style={{ fontSize: 10.5, color: T.txtMid, lineHeight: 1.55 }}>{t("noteIntl")}</p>
        </div>

        <button
          onClick={() => setEtat((s) => ({ ...s, params: { ...DEFAUTS_FR } }))}
          className="w-full flex items-center justify-center gap-2 mt-5 transition-transform active:scale-95"
          style={{
            borderRadius: 16, padding: "13px 0", fontSize: 13, fontWeight: 600,
            color: T.txtMid, background: T.cardHi, border: `1px solid ${T.border}`,
          }}>
          <RotateCcw size={14} /> {t("reset")}
        </button>

        {/* Code PIN */}
        <div className="mt-5">
          <Kicker>{t("pinTitre").toUpperCase()}</Kicker>
          <button
            onClick={() => ouvrirPin(pinActif ? "supprimer" : "creer")}
            className="w-full flex items-center justify-between mt-2 transition-transform active:scale-95"
            style={{
              borderRadius: 16, padding: "14px 15px",
              background: pinActif ? "rgba(232,197,95,0.06)" : T.cardHi,
              border: `1px solid ${pinActif ? "rgba(232,197,95,0.3)" : T.border}`,
            }}>
            <span className="flex items-center gap-3">
              <span className="flex items-center justify-center"
                style={{
                  width: 36, height: 36, borderRadius: 12,
                  background: pinActif ? "rgba(232,197,95,0.12)" : "#171A26",
                  border: `1px solid ${pinActif ? "rgba(232,197,95,0.35)" : T.border}`,
                }}>
                {pinActif ? <Lock size={15} color={T.gold} /> : <Unlock size={15} color={T.txtGhost} />}
              </span>
              <span className="text-left">
                <span className="block" style={{ fontSize: 12.5, fontWeight: 600, color: T.txt }}>
                  {pinActif ? t("pinDesactiver") : t("pinActiver")}
                </span>
                {pinActif && (
                  <span className="block" style={{ fontSize: 10.5, color: T.gold }}>{t("pinActif")}</span>
                )}
              </span>
            </span>
            <ChevronRight size={16} color={T.txtGhost} />
          </button>
          <p className="mt-2 px-0.5" style={{ fontSize: 10.5, color: T.txtGhost, lineHeight: 1.5 }}>
            {t("pinNote")}
          </p>
        </div>

        {/* Persistance : note + effacement */}
        <div className="flex items-start gap-2 mt-5"
          style={{ background: "rgba(95,212,154,0.06)", border: "1px solid rgba(95,212,154,0.2)", borderRadius: 12, padding: "10px 12px" }}>
          <ShieldCheck size={13} color={T.green} style={{ marginTop: 1, flexShrink: 0 }} />
          <p style={{ fontSize: 10.5, color: T.txtMid, lineHeight: 1.55 }}>{t("notePersist")}</p>
        </div>

        <button
          onClick={() => {
            if (confirmeEffacement) { effacerDonnees(); setConfirmeEffacement(false); }
            else setConfirmeEffacement(true);
          }}
          className="w-full flex items-center justify-center gap-2 mt-3 transition-transform active:scale-95"
          style={{
            borderRadius: 16, padding: "13px 0", fontSize: 13, fontWeight: 600,
            color: confirmeEffacement ? T.surface : T.red,
            background: confirmeEffacement ? T.red : "rgba(232,106,106,0.07)",
            border: `1px solid ${confirmeEffacement ? T.red : "rgba(232,106,106,0.3)"}`,
            transition: "all .25s",
          }}>
          <X size={14} /> {confirmeEffacement ? t("resetDataConfirm") : t("resetData")}
        </button>
      </main>
    </>
  );
}

// ================= ÉCRAN : MURABAHA =================
function EcranMurabaha({ retour, fmt, t, locale, dettes, ajouterDette, avancerMoisDemo }) {
  const [apport, setApport] = useState(14250);
  const [showFelicitations, setShowFelicitations] = useState(false);
  const [showPartenaires, setShowPartenaires] = useState(false);
  const [formDette, setFormDette] = useState(false);
  const [dLabel, setDLabel] = useState("");
  const [dCapital, setDCapital] = useState(0);
  const [dMensualite, setDMensualite] = useState(0);
  const dejaFete = useRef(false);

  const progression = Math.min(apport / APPORT_CIBLE, 1);
  const restant = Math.max(APPORT_CIBLE - apport, 0);
  const debloque = progression >= 1;
  const projection = useMemo(() => dateDeblocage(restant, EPARGNE_MENSUELLE, locale), [restant, locale]);

  useEffect(() => {
    if (debloque && !dejaFete.current) {
      dejaFete.current = true;
      const timer = setTimeout(() => setShowFelicitations(true), 400);
      return () => clearTimeout(timer);
    }
    if (!debloque) dejaFete.current = false;
  }, [debloque]);

  return (
    <>
      <ScreenHeader title={t("immoTitre")} sub={t("immoSous")} onBack={retour} />
      <main className="flex-1 px-5 pb-28">
        <Card className="flex items-center gap-3 mt-2" style={{ padding: "14px 16px", borderRadius: 18 }}>
          <span className="flex items-center justify-center"
            style={{ width: 42, height: 42, borderRadius: 14, flexShrink: 0, background: "rgba(91,140,255,0.1)", border: "1px solid rgba(91,140,255,0.3)" }}>
            <Home size={19} color={T.blue} />
          </span>
          <div className="flex-1">
            <p style={{ fontSize: 13.5, fontWeight: 600, color: T.txt }}>Appartement T4 · Île-de-France</p>
            <p style={{ fontSize: 11.5, color: T.txtLow }}>
              {t("prixVise")} <span className="num" style={{ color: "#CDD1E0", fontWeight: 600 }}>{fmt(BIEN.prix, 0)}</span>
              {" "}· {t("apportRequis")} {BIEN.tauxApport * 100} %
            </p>
          </div>
        </Card>

        <section className="relative mt-4 overflow-hidden"
          style={{
            borderRadius: 24,
            border: debloque ? "1px solid rgba(232,197,95,0.5)" : `1px solid ${T.border}`,
            background: debloque
              ? "radial-gradient(120% 140% at 50% 0%, rgba(232,197,95,0.16) 0%, #0D0F16 60%)"
              : `linear-gradient(165deg, ${T.cardHi} 0%, ${T.card} 100%)`,
            padding: "22px 20px", transition: "border .4s, background .4s",
          }}>
          <div className="flex items-center justify-between">
            <Kicker color={debloque ? "#C9A94E" : T.txtLow}>{t("apport")}</Kicker>
            <span className="flex items-center gap-1"
              style={{
                fontSize: 10.5, fontWeight: 600,
                color: debloque ? T.surface : T.txtLow,
                background: debloque ? goldGrad : "#171A26",
                border: debloque ? "none" : `1px solid ${T.border}`,
                borderRadius: 99, padding: "4px 10px",
              }}>
              {debloque ? <><Unlock size={11} /> {t("debloqueBadge")}</> : <><Lock size={11} /> {t("verrouille")}</>}
            </span>
          </div>

          <p className="num mt-3" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>
            <span style={goldText}>{fmt(apport, 0)}</span>
            <span style={{ fontSize: 15, color: T.txtGhost, fontWeight: 500 }}> / {fmt(APPORT_CIBLE, 0)}</span>
          </p>

          <div className="relative mt-5" style={{ height: 26 }}>
            <div style={{
              position: "absolute", top: 9, left: 0, right: 0, height: 8,
              borderRadius: 99, background: "#14161F", border: `1px solid ${T.borderSoft}`,
            }} />
            <div className="anim" style={{
              position: "absolute", top: 9, left: 0,
              width: `${progression * 100}%`, height: 8, borderRadius: 99,
              background: "linear-gradient(90deg, #B9902F, #E8C55F, #F6E3A1, #E8C55F)",
              backgroundSize: "200% auto",
              animation: debloque ? "shine 2.5s linear infinite" : "none",
              transition: "width .5s cubic-bezier(.22,1,.36,1)",
              boxShadow: "0 0 12px rgba(232,197,95,0.35)",
            }} />
            {PALIERS.map((p) => {
              const atteint = progression >= p;
              return (
                <div key={p} className="flex items-center justify-center"
                  style={{
                    position: "absolute", top: 3, left: `calc(${p * 100}% - 10px)`,
                    width: 20, height: 20, borderRadius: 99,
                    background: atteint ? T.gold : T.cardHi,
                    border: atteint ? `2px solid ${T.goldHi}` : `2px solid ${T.border}`,
                    transition: "all .4s",
                  }}>
                  {atteint && <CheckCircle2 size={11} color={T.surface} />}
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-1 px-0.5">
            {PALIERS.map((p) => (
              <span key={p} className="num" style={{ fontSize: 10, color: progression >= p ? T.gold : T.txtGhost, fontWeight: 600 }}>
                {p * 100} %
              </span>
            ))}
          </div>

          {!debloque && (
            <div className="flex items-center gap-2 mt-4"
              style={{ background: "rgba(91,140,255,0.07)", border: "1px solid rgba(91,140,255,0.2)", borderRadius: 14, padding: "10px 13px" }}>
              <TrendingUp size={14} color={T.blue} style={{ flexShrink: 0 }} />
              <p style={{ fontSize: 11.5, color: T.txtMid, lineHeight: 1.45 }}>
                {t("encore")} <span className="num" style={{ color: T.txt, fontWeight: 600 }}>{fmt(restant, 0)}</span>
                {" "}· {t("rythme")}{" "}
                <span className="num" style={{ color: T.blue, fontWeight: 600 }}>{fmt(EPARGNE_MENSUELLE, 0)}{t("parMois")}</span>,
                {" "}{t("deblocageEstime")} <span style={{ color: T.txt, fontWeight: 600 }}>{projection}</span>
              </p>
            </div>
          )}

          <button
            disabled={!debloque}
            onClick={() => setShowPartenaires(true)}
            className="w-full flex items-center justify-center gap-2 mt-4 transition-transform active:scale-95"
            style={{
              borderRadius: 16, padding: "15px 0", fontSize: 14, fontWeight: 700,
              cursor: debloque ? "pointer" : "not-allowed",
              color: debloque ? T.surface : T.txtGhost,
              background: debloque ? goldGrad : T.cardHi,
              border: debloque ? "none" : `1px solid ${T.border}`,
              boxShadow: debloque ? "0 8px 28px rgba(232,197,95,0.35)" : "none",
              transition: "all .4s",
            }}>
            {debloque ? <><Sparkles size={16} /> {t("financer")}</> : <><Lock size={15} /> {t("financer")}</>}
          </button>
          {!debloque && (
            <p className="text-center mt-2" style={{ fontSize: 10.5, color: T.txtGhost }}>
              {t("seDebloque")} {fmt(APPORT_CIBLE, 0)}
            </p>
          )}
        </section>

        <Card className="flex items-start gap-3 mt-4" style={{ padding: "14px 16px", borderRadius: 18, background: T.card }}>
          <ShieldCheck size={16} color={T.violet} style={{ marginTop: 2, flexShrink: 0 }} />
          <p style={{ fontSize: 11.5, color: T.txtLow, lineHeight: 1.55 }}>
            <span style={{ color: "#CDD1E0", fontWeight: 600 }}>{t("transparence")}</span> {t("transparenceTxt")}
          </p>
        </Card>

        {/* ============ SUIVI DES PASSIFS ============ */}
        <section className="mt-6">
          <div className="flex items-center justify-between mb-3 px-0.5">
            <Kicker>{t("passifs")}</Kicker>
            <button onClick={() => setFormDette((v) => !v)} className="flex items-center gap-1"
              style={{ fontSize: 11, color: T.blue, fontWeight: 600 }}>
              {t("ajouterDette")} <Plus size={12} />
            </button>
          </div>

          {/* Formulaire d'ajout */}
          {formDette && (
            <Card className="mb-3" style={{ borderRadius: 20, border: `1px solid rgba(91,140,255,0.3)` }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: T.txt, marginBottom: 10 }}>{t("nouvelleDette")}</p>
              <div style={{ borderRadius: 16, border: `1px solid ${T.border}`, background: T.cardHi, padding: "12px 14px" }}>
                <span style={{ fontSize: 11, color: T.txtLow, fontWeight: 600 }}>{t("libelle")}</span>
                <input
                  type="text" value={dLabel} onChange={(e) => setDLabel(e.target.value)}
                  placeholder={t("libelleDettePlaceholder")} aria-label={t("libelle")}
                  className="w-full mt-1"
                  style={{ background: "transparent", border: "none", outline: "none", fontSize: 14, color: T.txt }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <ChampMontant label={t("capitalRestant")} accent={T.red} value={dCapital} onChange={setDCapital} />
                <ChampMontant label={t("mensualite")} accent={T.blue} value={dMensualite} onChange={setDMensualite} />
              </div>
              <button
                disabled={dCapital <= 0 || dMensualite <= 0}
                onClick={() => {
                  ajouterDette(dLabel, dCapital, dMensualite);
                  setDLabel(""); setDCapital(0); setDMensualite(0); setFormDette(false);
                }}
                className="w-full flex items-center justify-center gap-2 mt-4 transition-transform active:scale-95"
                style={{
                  borderRadius: 14, padding: "13px 0", fontSize: 13, fontWeight: 700,
                  color: dCapital > 0 && dMensualite > 0 ? T.surface : T.txtGhost,
                  background: dCapital > 0 && dMensualite > 0
                    ? `linear-gradient(135deg, ${T.blue}, #3D63C9)` : T.cardHi,
                  border: dCapital > 0 && dMensualite > 0 ? "none" : `1px solid ${T.border}`,
                  cursor: dCapital > 0 && dMensualite > 0 ? "pointer" : "not-allowed",
                }}>
                {t("validerDette")}
              </button>
            </Card>
          )}

          {/* Liste des passifs */}
          <div className="flex flex-col gap-3">
            {dettes.map((d) => {
              const soldee = d.capital <= 0;
              const prog = d.capitalInitial > 0 ? 1 - d.capital / d.capitalInitial : 1;
              const sortie = dateSortieDette(d.capital, d.mensualite, locale);
              return (
                <Card key={d.id} style={{
                  borderRadius: 20,
                  border: soldee ? "1px solid rgba(95,212,154,0.4)" : `1px solid ${T.border}`,
                }}>
                  <div className="flex items-center justify-between">
                    <p style={{ fontSize: 13, fontWeight: 600, color: T.txt }}>{d.label}</p>
                    {soldee ? (
                      <span className="flex items-center gap-1"
                        style={{
                          fontSize: 10.5, fontWeight: 700, color: T.surface,
                          background: `linear-gradient(135deg, ${T.green}, #3DA671)`,
                          borderRadius: 99, padding: "4px 10px",
                        }}>
                        <CheckCircle2 size={11} /> {t("soldee")}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1"
                        style={{
                          fontSize: 10.5, fontWeight: 600, color: T.blue,
                          background: "rgba(91,140,255,0.1)", border: "1px solid rgba(91,140,255,0.25)",
                          borderRadius: 99, padding: "4px 10px",
                        }}>
                        {t("sortieDette")} · {sortie}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline justify-between mt-3">
                    <p className="num" style={{ fontSize: 22, fontWeight: 700, color: soldee ? T.green : T.txt }}>
                      {fmt(d.capital, 0)}
                    </p>
                    <p style={{ fontSize: 11, color: T.txtLow }}>
                      {t("mensualite")} <span className="num" style={{ color: T.red, fontWeight: 600 }}>−{fmt(d.mensualite, 0)}</span>{t("parMois")}
                    </p>
                  </div>

                  <div className="mt-3" style={{ height: 6, borderRadius: 99, background: "#14161F" }}>
                    <div style={{
                      width: `${Math.min(prog, 1) * 100}%`, height: 6, borderRadius: 99,
                      background: soldee
                        ? `linear-gradient(90deg, ${T.green}, #8FE7BB)`
                        : `linear-gradient(90deg, ${T.blue}, ${T.violet})`,
                      transition: "width .5s", boxShadow: soldee ? `0 0 10px ${T.green}55` : `0 0 10px ${T.blue}44`,
                    }} />
                  </div>
                  <p className="mt-2" style={{ fontSize: 10.5, color: T.txtGhost }}>
                    <span className="num" style={{ color: soldee ? T.green : T.txtMid, fontWeight: 600 }}>
                      {Math.round(Math.min(prog, 1) * 100)} %
                    </span>{" "}{t("rembourse")} · {fmt(d.capitalInitial, 0)}
                  </p>
                </Card>
              );
            })}
          </div>

          <p className="mt-3 px-0.5" style={{ fontSize: 10.5, color: T.txtGhost, lineHeight: 1.5 }}>
            {t("notePassifs")}
          </p>

          {/* Démo : avancer d'un mois */}
          {dettes.some((d) => d.capital > 0) && (
            <button onClick={avancerMoisDemo}
              className="w-full flex items-center justify-center gap-2 mt-3 transition-transform active:scale-95"
              style={{
                borderRadius: 14, padding: "12px 0", fontSize: 12, fontWeight: 600,
                color: T.txtMid, background: "transparent", border: "1px dashed #2A2F42",
              }}>
              <TrendingDown size={13} /> {t("demoMois")}
            </button>
          )}
        </section>

        <section className="mt-6" style={{ borderRadius: 18, border: "1px dashed #2A2F42", padding: "14px 16px" }}>
          <p style={{ fontSize: 10, letterSpacing: "0.14em", color: T.txtGhost, fontWeight: 600, marginBottom: 10 }}>
            {t("demoEpargne")}
          </p>
          <input
            type="range" min={0} max={APPORT_CIBLE} step={250} value={apport}
            onChange={(e) => setApport(Number(e.target.value))}
            className="w-full" aria-label={t("demoEpargne")}
          />
        </section>
      </main>

      {showFelicitations && (
        <div className="fixed inset-0 flex items-center justify-center px-6"
          style={{ background: "rgba(5,6,9,0.85)", backdropFilter: "blur(8px)", zIndex: 50 }}>
          <div className="anim w-full relative text-center"
            style={{
              maxWidth: 360, borderRadius: 28, border: "1px solid rgba(232,197,95,0.4)",
              background: "radial-gradient(130% 120% at 50% 0%, rgba(232,197,95,0.18) 0%, #0D0F16 60%)",
              padding: "34px 24px 26px", animation: "popIn .45s cubic-bezier(.22,1,.36,1)",
            }}>
            <button onClick={() => setShowFelicitations(false)} aria-label="Close" className="absolute" style={{ top: 14, right: 14 }}>
              <X size={18} color={T.txtGhost} />
            </button>
            <div className="mx-auto flex items-center justify-center"
              style={{ width: 66, height: 66, borderRadius: 99, background: goldGrad, boxShadow: "0 10px 34px rgba(232,197,95,0.45)" }}>
              <PartyPopper size={28} color={T.surface} />
            </div>
            <h2 className="mt-4" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, color: T.goldHi }}>
              {t("felicitations")}
            </h2>
            <p className="mt-2" style={{ fontSize: 13, color: T.txtMid, lineHeight: 1.6 }}>
              {t("apportConstitue")} <span className="num" style={{ color: T.gold, fontWeight: 700 }}>{fmt(APPORT_CIBLE, 0)}</span>{" "}
              {t("merite")}
            </p>
            <button
              onClick={() => { setShowFelicitations(false); setShowPartenaires(true); }}
              className="w-full mt-5 flex items-center justify-center gap-2 transition-transform active:scale-95"
              style={{ borderRadius: 16, padding: "14px 0", fontSize: 14, fontWeight: 700, color: T.surface, background: goldGrad }}>
              {t("miseEnRelation")} <ChevronRight size={16} />
            </button>
            <button onClick={() => setShowFelicitations(false)} className="mt-3" style={{ fontSize: 12, color: T.txtLow }}>
              {t("plusTard")}
            </button>
          </div>
        </div>
      )}

      {showPartenaires && (
        <div className="fixed inset-0 flex items-end justify-center"
          style={{ background: "rgba(5,6,9,0.8)", backdropFilter: "blur(6px)", zIndex: 60 }}
          onClick={() => setShowPartenaires(false)}>
          <div className="anim w-full" onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 420, borderRadius: "26px 26px 0 0",
              border: `1px solid ${T.border}`, borderBottom: "none",
              background: T.card, padding: "22px 20px 30px",
              animation: "popIn .35s cubic-bezier(.22,1,.36,1)",
            }}>
            <div className="flex items-center justify-between mb-1">
              <p style={{ fontSize: 15, fontWeight: 700, color: T.txt }}>{t("partenaires")}</p>
              <button onClick={() => setShowPartenaires(false)} aria-label="Close">
                <X size={18} color={T.txtGhost} />
              </button>
            </div>
            <p style={{ fontSize: 11.5, color: T.txtLow, lineHeight: 1.5 }}>{t("partenairesTxt")}</p>
            <div className="flex flex-col gap-3 mt-4">
              {PARTENAIRES.map((p) => (
                <button key={p.nom}
                  className="flex items-center gap-3 text-left w-full transition-transform active:scale-95"
                  style={{
                    borderRadius: 16, border: `1px solid ${T.border}`,
                    background: "linear-gradient(160deg, #141722, #0F1119)", padding: "14px 15px",
                  }}>
                  <span className="flex items-center justify-center"
                    style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(232,197,95,0.09)", border: "1px solid rgba(232,197,95,0.25)" }}>
                    <Building2 size={17} color={T.gold} />
                  </span>
                  <span className="flex-1">
                    <span className="block" style={{ fontSize: 13.5, fontWeight: 600, color: T.txt }}>{p.nom}</span>
                    <span className="block" style={{ fontSize: 11, color: T.txtLow }}>{p.tag}</span>
                  </span>
                  <ChevronRight size={16} color={T.txtGhost} />
                </button>
              ))}
            </div>
            <p className="mt-4 text-center" style={{ fontSize: 10, color: T.txtGhost, lineHeight: 1.5 }}>{t("accord")}</p>
          </div>
        </div>
      )}
    </>
  );
}

// ================= ÉCRAN : FAMILLE =================
function EcranFamille({ retour, fmt, t }) {
  const totalCapital = ENFANTS.reduce((s, e) => s + e.capital, 0);
  const total = useCountUp(totalCapital);

  return (
    <>
      <ScreenHeader title={t("famTitre")} sub={t("famSous")} onBack={retour} />
      <main className="flex-1 px-5 pb-28">
        <section className="relative mt-2 overflow-hidden text-center"
          style={{
            borderRadius: 24, border: "1px solid rgba(91,140,255,0.3)",
            background: "radial-gradient(120% 140% at 50% 0%, rgba(91,140,255,0.13) 0%, #0D0F16 60%)",
            padding: "24px 20px",
          }}>
          <Kicker color="#7FA3FF">{t("capitalTotal")}</Kicker>
          <p className="num mt-3" style={{ fontSize: 36, fontWeight: 700, lineHeight: 1, color: T.txt }}>
            {fmt(total, 0)}
          </p>
          <p className="mt-2" style={{ fontSize: 11.5, color: T.txtLow }}>
            {t("placements")} · {ENFANTS.length} {t("enfants")}
          </p>
        </section>

        <div className="flex flex-col gap-3 mt-4">
          {ENFANTS.map((e) => {
            const prog = Math.min(e.capital / e.objectif, 1);
            return (
              <Card key={e.prenom} style={{ borderRadius: 20 }}>
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center"
                    style={{ width: 42, height: 42, borderRadius: 14, background: e.couleur + "1A", border: `1px solid ${e.couleur}40` }}>
                    <Baby size={19} color={e.couleur} />
                  </span>
                  <div className="flex-1">
                    <p style={{ fontSize: 13.5, fontWeight: 600, color: T.txt }}>{e.prenom} · {e.age} {t("ans")}</p>
                    <p style={{ fontSize: 11, color: T.txtLow }}>
                      {t("objectifMajorite")} <span className="num" style={{ color: "#CDD1E0" }}>{fmt(e.objectif, 0)}</span>
                    </p>
                  </div>
                  <p className="num" style={{ fontSize: 16, fontWeight: 700, color: e.couleur }}>{fmt(e.capital, 0)}</p>
                </div>
                <div className="mt-3" style={{ height: 6, borderRadius: 99, background: "#14161F" }}>
                  <div style={{
                    width: `${prog * 100}%`, height: 6, borderRadius: 99,
                    background: e.couleur, transition: "width .5s", boxShadow: `0 0 10px ${e.couleur}55`,
                  }} />
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span style={{ fontSize: 10.5, color: T.txtGhost }}>{Math.round(prog * 100)} % {t("objectif")}</span>
                  <button className="flex items-center gap-1" style={{ fontSize: 11, color: e.couleur, fontWeight: 600 }}>
                    {t("verser")} <Plus size={12} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="flex items-start gap-3 mt-4" style={{ padding: "14px 16px", borderRadius: 18, background: T.card }}>
          <GraduationCap size={16} color={T.gold} style={{ marginTop: 2, flexShrink: 0 }} />
          <div className="flex-1">
            <p style={{ fontSize: 12.5, fontWeight: 600, color: T.txt }}>{t("simuPlacement")}</p>
            <p className="mt-1" style={{ fontSize: 11, color: T.txtLow, lineHeight: 1.5 }}>{t("simuTxt")}</p>
          </div>
          <ChevronRight size={16} color={T.txtGhost} style={{ marginTop: 8 }} />
        </Card>
      </main>
    </>
  );
}

// ================= ÉCRAN : BOURSE HALAL =================
function BourseChart({ serie }) {
  const W = 320, H = 130, PAD = 6, BASE = H - 10;
  const max = Math.max(...serie.map((p) => p.capital), 1);
  const step = serie.length > 1 ? (W - PAD * 2) / (serie.length - 1) : 0;
  const points = serie
    .map((p, i) => {
      const x = PAD + i * step;
      const y = BASE - (p.capital / max) * (BASE - 10);
      return `${x},${y}`;
    })
    .join(" ");
  const lastX = PAD + (serie.length - 1) * step;
  const areaPoints = `${PAD},${BASE} ${points} ${lastX},${BASE}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      <defs>
        <linearGradient id="bourseGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8C55F" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#E8C55F" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1={PAD} y1={BASE} x2={W - PAD} y2={BASE} stroke="rgba(232,197,95,0.18)" strokeWidth="1" />
      <polygon points={areaPoints} fill="url(#bourseGrad)" />
      <polyline points={points} fill="none" stroke="#E8C55F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EcranBourse({
  retour, fmt, t,
  capitalActuel, versement, setVersement,
  tauxAnnuel, setTauxAnnuel, horizonAns, setHorizonAns,
}) {
  const projection = useMemo(
    () => projeterCroissanceBourse(capitalActuel, versement, tauxAnnuel, horizonAns * 12),
    [capitalActuel, versement, tauxAnnuel, horizonAns]
  );
  const capitalAnime = useCountUp(projection.capitalFinal, 700);

  const supports = [
    { icon: TrendingUp, titre: t("etf1"), sub: t("etf1Sub"), accent: T.gold },
    { icon: Landmark, titre: t("etf2"), sub: t("etf2Sub"), accent: T.blue },
    { icon: HeartHandshake, titre: t("etf3"), sub: t("etf3Sub"), accent: T.violet },
  ];

  return (
    <>
      <ScreenHeader title={t("bourseTitre")} sub={t("bourseSousTitre")} onBack={retour} />
      <main className="flex-1 px-5 pb-28">
        <section className="relative mt-2 overflow-hidden text-center"
          style={{
            borderRadius: 24, border: "1px solid rgba(232,197,95,0.35)",
            background: "radial-gradient(120% 140% at 50% 0%, rgba(232,197,95,0.14) 0%, #0D0F16 60%)",
            padding: "24px 20px",
          }}>
          <Kicker color="#C9A94E">{t("capitalInvesti")}</Kicker>
          <p className="num mt-3" style={{ fontSize: 36, fontWeight: 700, lineHeight: 1, ...goldText }}>
            {fmt(capitalAnime, 0)}
          </p>
          <p className="mt-2" style={{ fontSize: 11.5, color: T.txtLow }}>
            {t("horizon")} · {horizonAns} {t("ansSuffix")} · {(tauxAnnuel * 100).toFixed(1)}% {t("parAn")}
          </p>
        </section>

        <Card className="mt-4" style={{ padding: "14px 14px 6px" }}>
          <Kicker>{t("projectionCourbe")}</Kicker>
          <div className="mt-2">
            <BourseChart serie={projection.serie} />
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div style={{ borderRadius: 14, background: "rgba(91,140,255,0.06)", border: "1px solid rgba(91,140,255,0.18)", padding: "10px 12px" }}>
            <p style={{ fontSize: 10, color: T.txtLow, fontWeight: 600 }}>{t("totalVerse")}</p>
            <p className="num mt-1" style={{ fontSize: 16, fontWeight: 700, color: T.blue }}>{fmt(projection.totalVerse, 0)}</p>
          </div>
          <div style={{ borderRadius: 14, background: "rgba(95,212,154,0.06)", border: "1px solid rgba(95,212,154,0.18)", padding: "10px 12px" }}>
            <p style={{ fontSize: 10, color: T.txtLow, fontWeight: 600 }}>{t("plusValueEstimee")}</p>
            <p className="num mt-1" style={{ fontSize: 16, fontWeight: 700, color: T.green }}>{fmt(Math.max(projection.plusValue, 0), 0)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 mt-4">
          <ChampMontant
            label={t("versementMensuel")} icone={Wallet2} accent={T.gold}
            value={versement} onChange={setVersement}
          />
          <div className="grid grid-cols-2 gap-3">
            <ChampMontant
              label={t("rendementAnnuel")} accent={T.violet} suffix="%"
              value={+(tauxAnnuel * 100).toFixed(1)}
              onChange={(v) => setTauxAnnuel(Math.max(0, Math.min(v, 100)) / 100)}
            />
            <ChampMontant
              label={t("horizon")} accent={T.blue} suffix={t("ansSuffix")}
              value={horizonAns}
              onChange={(v) => setHorizonAns(Math.max(1, Math.min(Math.round(v), 40)))}
            />
          </div>
        </div>

        <div className="mt-5">
          <Kicker>{t("supportsEligibles")}</Kicker>
          <div className="flex flex-col gap-3 mt-3">
            {supports.map((s) => (
              <Card key={s.titre} className="flex items-start gap-3" style={{ padding: "12px 14px", borderRadius: 16 }}>
                <span className="flex items-center justify-center"
                  style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, background: s.accent + "1A", border: `1px solid ${s.accent}40` }}>
                  <s.icon size={15} color={s.accent} />
                </span>
                <div>
                  <p style={{ fontSize: 12.5, fontWeight: 600, color: T.txt }}>{s.titre}</p>
                  <p className="mt-0.5" style={{ fontSize: 10.5, color: T.txtLow, lineHeight: 1.5 }}>{s.sub}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <Card className="flex items-start gap-3 mt-4" style={{ padding: "14px 16px", borderRadius: 18, background: T.card }}>
          <ShieldCheck size={16} color={T.gold} style={{ marginTop: 2, flexShrink: 0 }} />
          <p style={{ fontSize: 10.5, color: T.txtLow, lineHeight: 1.55 }}>{t("disclaimerBourse")}</p>
        </Card>
      </main>
    </>
  );
}

// ================= ÉCRAN : CODE PIN =================
function EcranPin({ mode, t, onSuccess, verifier, fermer }) {
  // mode "saisir" : vérifie le PIN existant · mode "creer" : définit un nouveau PIN
  const [pin, setPin] = useState("");
  const [premier, setPremier] = useState(null); // 1ère saisie en mode création
  const [erreur, setErreur] = useState("");
  const [secoue, setSecoue] = useState(false);

  const titre =
    mode === "creer"
      ? premier === null ? t("pinCreer") : t("pinConfirmer")
      : t("pinSaisir");

  const rejeter = (msg) => {
    setErreur(msg);
    setSecoue(true);
    setTimeout(() => setSecoue(false), 450);
    setPin("");
  };

  const traiter = async (nouveauPin) => {
    if (mode === "saisir") {
      const ok = await verifier(nouveauPin);
      if (ok) onSuccess(nouveauPin);
      else rejeter(t("pinErreur"));
    } else {
      if (premier === null) {
        setPremier(nouveauPin);
        setPin("");
        setErreur("");
      } else if (premier === nouveauPin) {
        onSuccess(nouveauPin);
      } else {
        setPremier(null);
        rejeter(t("pinDiff"));
      }
    }
  };

  const appuyer = (chiffre) => {
    if (pin.length >= 4) return;
    const p = pin + chiffre;
    setPin(p);
    setErreur("");
    if (p.length === 4) setTimeout(() => traiter(p), 120);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center"
      style={{ background: T.bg, zIndex: 100, fontFamily: "'Inter', sans-serif" }}>
      {fermer && (
        <button onClick={fermer} aria-label={t("annuler")} className="absolute" style={{ top: 22, right: 22 }}>
          <X size={20} color={T.txtGhost} />
        </button>
      )}
      <div className="flex flex-col items-center w-full" style={{ maxWidth: 320 }}>
        <div className="num flex items-center justify-center"
          style={{
            width: 54, height: 54, borderRadius: 99, background: goldGrad,
            color: T.surface, fontWeight: 700, fontSize: 17,
          }}>
          HT
        </div>
        <p className="mt-5" style={{ fontSize: 14, fontWeight: 600, color: T.txt }}>{titre}</p>

        {/* Points de saisie */}
        <div className="flex gap-4 mt-5"
          style={{ animation: secoue ? "secousse .4s" : "none" }}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} style={{
              width: 14, height: 14, borderRadius: 99,
              background: i < pin.length ? T.gold : "transparent",
              border: `1.5px solid ${i < pin.length ? T.gold : erreur ? T.red : T.border}`,
              boxShadow: i < pin.length ? `0 0 10px ${T.gold}55` : "none",
              transition: "all .15s",
            }} />
          ))}
        </div>
        <p className="mt-3" style={{ fontSize: 11.5, color: T.red, height: 16 }}>{erreur}</p>

        {/* Clavier */}
        <div className="grid grid-cols-3 gap-3 mt-4 w-full px-6">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
            k === "" ? (
              <span key={i} />
            ) : (
              <button key={i}
                onClick={() => (k === "⌫" ? setPin((p) => p.slice(0, -1)) : appuyer(k))}
                className="num flex items-center justify-center transition-transform active:scale-90"
                style={{
                  height: 62, borderRadius: 18, fontSize: k === "⌫" ? 18 : 22, fontWeight: 600,
                  color: k === "⌫" ? T.txtLow : T.txt,
                  background: k === "⌫" ? "transparent" : T.cardHi,
                  border: k === "⌫" ? "none" : `1px solid ${T.border}`,
                }}>
                {k}
              </button>
            )
          )}
        </div>
      </div>
      <style>{`@keyframes secousse { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-8px)} 40%,80%{transform:translateX(8px)} }`}</style>
    </div>
  );
}

// ================= SHELL PRINCIPAL =================
export default function LegacyExecutiveApp() {
  const [ecran, setEcran] = useState("accueil"); // accueil | fiscalite | reglages | murabaha | famille | bourse
  const [lang, setLang] = useState("fr");
  const [devise, setDevise] = useState("EUR");
  const [modalEnc, setModalEnc] = useState(false);

  // ---- État fiscal global ----
  const [etatFiscal, setEtatFiscal] = useState({
    regime: "IS", // IS | IR
    beneficeSASU: 18400,
    caServices: 6850,
    caMarchandises: 0,
    params: { ...DEFAUTS_FR },
  });

  // ---- Transactions (Profit First) : encaissements ET dépenses ----
  const [transactions, setTransactions] = useState(TX_DEMO);

  // ---- Revenus externes / Salaires (nets, hors cascade) ----
  const [salaires, setSalaires] = useState({ s1: 0, s2: 0 });

  // ---- Passifs (dettes & engagements) ----
  const [dettes, setDettes] = useState(DETTES_DEMO);

  // ---- Bourse Halal (simulateur de croissance) ----
  const [bourseCapitalActuel, setBourseCapitalActuel] = useState(4200);
  const [bourseVersement, setBourseVersement] = useState(300);
  const [bourseTaux, setBourseTaux] = useState(0.07);
  const [bourseHorizon, setBourseHorizon] = useState(10);

  // ---- Code PIN ----
  const [pinHash, setPinHash] = useState(null); // SHA-256 du PIN, null = désactivé
  const [verrouille, setVerrouille] = useState(false); // écran de verrouillage au démarrage
  const [pinOverlay, setPinOverlay] = useState(null); // "creer" | "supprimer" (depuis Réglages)

  // ---- Comptes bancaires (soldes réels, en lecture seule) ----
  // status: "loading" | "connected" | "error"
  const [qonto, setQonto] = useState({
    status: "loading",
    balance: null,
    balanceAides: null,
    updatedAt: null,
    accountName: null,
    accountNameAides: null
  });
  const [revolut, setRevolut] = useState({ status: "loading", balance: null, updatedAt: null, accountName: null });
  const [wise, setWise] = useState({ status: "loading", balance: null, updatedAt: null, accountName: null });
  const [traderepublic, setTradeRepublic] = useState({ status: "loading", balance: null, updatedAt: null, accountName: null });

  // Qonto
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const r = await fetch("/api/qonto/balance");
        const data = await r.json();
        if (annule) return;
        if (!r.ok || typeof data.balance !== "number") {
          setQonto({ status: "error", balance: null, balanceAides: null, updatedAt: null, accountName: null, accountNameAides: null });
          return;
        }
        setQonto({
          status: "connected",
          balance: data.balance,
          balanceAides: data.balanceAides || 0,
          updatedAt: data.updatedAt,
          accountName: data.accountName,
          accountNameAides: data.accountNameAides,
        });
      } catch {
        if (!annule) setQonto({ status: "error", balance: null, balanceAides: null, updatedAt: null, accountName: null, accountNameAides: null });
      }
    })();
    return () => { annule = true; };
  }, []);

  // Revolut via Enable Banking
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const r = await fetch("/api/enablebanking/revolut");
        const data = await r.json();
        if (annule) return;
        if (!r.ok || typeof data.balance !== "number") {
          setRevolut({ status: "error", balance: null, updatedAt: null, accountName: null });
          return;
        }
        setRevolut({
          status: "connected",
          balance: data.balance,
          updatedAt: data.updatedAt,
          accountName: data.accountName,
        });
      } catch {
        if (!annule) setRevolut({ status: "error", balance: null, updatedAt: null, accountName: null });
      }
    })();
    return () => { annule = true; };
  }, []);

  // Wise via Enable Banking
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const r = await fetch("/api/enablebanking/wise");
        const data = await r.json();
        if (annule) return;
        if (!r.ok || typeof data.balance !== "number") {
          setWise({ status: "error", balance: null, updatedAt: null, accountName: null });
          return;
        }
        setWise({
          status: "connected",
          balance: data.balance,
          updatedAt: data.updatedAt,
          accountName: data.accountName,
        });
      } catch {
        if (!annule) setWise({ status: "error", balance: null, updatedAt: null, accountName: null });
      }
    })();
    return () => { annule = true; };
  }, []);

  // Trade Republic via Enable Banking
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const r = await fetch("/api/enablebanking/traderepublic");
        const data = await r.json();
        if (annule) return;
        if (!r.ok || typeof data.balance !== "number") {
          setTradeRepublic({ status: "error", balance: null, updatedAt: null, accountName: null });
          return;
        }
        setTradeRepublic({
          status: "connected",
          balance: data.balance,
          updatedAt: data.updatedAt,
          accountName: data.accountName,
        });
      } catch {
        if (!annule) setTradeRepublic({ status: "error", balance: null, updatedAt: null, accountName: null });
      }
    })();
    return () => { annule = true; };
  }, []);

  /* ---------- PERSISTANCE (window.storage — API des Artifacts) ----------
     localStorage n'est PAS supporté dans cet environnement.
     window.storage persiste d'une session à l'autre.
     En production : remplacer par des appels API vers le backend. */
  const [pret, setPret] = useState(false); // true quand l'état sauvegardé est chargé

  // Chargement initial
  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY);
        if (res && res.value) {
          const s = JSON.parse(res.value);
          if (Array.isArray(s.transactions)) {
            // migration : les sauvegardes v0.5 n'avaient pas de champ `type`
            setTransactions(s.transactions.map((tx) => ({ type: "encaissement", ...tx })));
          }
          if (s.salaires) setSalaires({ s1: s.salaires.s1 || 0, s2: s.salaires.s2 || 0 });
          if (Array.isArray(s.dettes)) setDettes(s.dettes);
          if (s.bourse) {
            if (typeof s.bourse.capitalActuel === "number") setBourseCapitalActuel(s.bourse.capitalActuel);
            if (typeof s.bourse.versement === "number") setBourseVersement(s.bourse.versement);
            if (typeof s.bourse.taux === "number") setBourseTaux(s.bourse.taux);
            if (typeof s.bourse.horizon === "number") setBourseHorizon(s.bourse.horizon);
          }
          if (s.pinHash) { setPinHash(s.pinHash); setVerrouille(true); }
          if (s.etatFiscal && s.etatFiscal.params) {
            // fusion défensive : si une nouvelle version ajoute des taux,
            // les défauts comblent les trous d'une sauvegarde ancienne
            setEtatFiscal({
              ...s.etatFiscal,
              params: { ...DEFAUTS_FR, ...s.etatFiscal.params },
            });
          }
          if (s.lang === "fr" || s.lang === "en") setLang(s.lang);
          if (DEVISES[s.devise]) setDevise(s.devise);
        }
      } catch (e) {
        // Clé absente au premier lancement : comportement normal, on part des défauts
      } finally {
        setPret(true);
      }
    })();
  }, []);

  // Sauvegarde automatique (debounce 500 ms pour ne pas marteler le stockage)
  useEffect(() => {
    if (!pret) return; // ne jamais écraser la sauvegarde avant de l'avoir lue
    const timer = setTimeout(async () => {
      try {
        await window.storage.set(
          STORAGE_KEY,
          JSON.stringify({
            transactions, salaires, dettes, etatFiscal, lang, devise, pinHash,
            bourse: { capitalActuel: bourseCapitalActuel, versement: bourseVersement, taux: bourseTaux, horizon: bourseHorizon },
          })
        );
      } catch (e) {
        console.error("Échec de sauvegarde:", e);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [pret, transactions, salaires, dettes, etatFiscal, lang, devise, pinHash, bourseCapitalActuel, bourseVersement, bourseTaux, bourseHorizon]);

  /* ---- PRÉLÈVEMENT AUTOMATIQUE MENSUEL ----
     Au chargement, chaque mois écoulé depuis `paidThrough` génère une
     transaction de dépense (catégorie "dette") et réduit le capital.
     L'utilisateur qui rouvre l'app 3 mois plus tard voit 3 mensualités
     prélevées — la trésorerie réelle reste exacte sans aucune action. */
  const echeancesTraitees = useRef(false);
  useEffect(() => {
    if (!pret || echeancesTraitees.current) return;
    echeancesTraitees.current = true;
    const mois = moisActuel();
    const dateISO = new Date().toISOString().slice(0, 10);
    const nouvellesTx = [];
    setDettes((ds) =>
      ds.map((d) => {
        const n = moisEcoules(d.paidThrough || mois, mois);
        if (n <= 0 || d.capital <= 0) return { ...d, paidThrough: mois };
        const { dette, paiements } = preleverMensualites(d, n, dateISO);
        paiements.forEach((p, i) =>
          nouvellesTx.push({
            id: Date.now() + i, type: "depense", categorie: "dette",
            label: p.label, montant: p.montant, date: p.date, initial: false,
          })
        );
        return { ...dette, paidThrough: mois };
      })
    );
    if (nouvellesTx.length > 0) setTransactions((txs) => [...txs, ...nouvellesTx]);
  }, [pret]);

  // Démo : simuler le prélèvement d'un mois sur tous les passifs actifs
  const compteurDemo = useRef(0);
  const avancerMoisDemo = () => {
    const dateISO = new Date().toISOString().slice(0, 10);
    const nouvellesTx = [];
    setDettes((ds) =>
      ds.map((d) => {
        if (d.capital <= 0) return d;
        const { dette, paiements } = preleverMensualites(d, 1, dateISO);
        paiements.forEach((p) =>
          nouvellesTx.push({
            id: Date.now() + ++compteurDemo.current, type: "depense", categorie: "dette",
            label: p.label, montant: p.montant, date: p.date, initial: false,
          })
        );
        return dette;
      })
    );
    if (nouvellesTx.length > 0) setTransactions((txs) => [...txs, ...nouvellesTx]);
  };

  const ajouterDette = (label, capital, mensualite) => {
    setDettes((ds) => [
      ...ds,
      {
        id: Date.now(),
        label: label || (lang === "fr" ? "Passif" : "Liability"),
        capitalInitial: capital,
        capital,
        mensualite,
        paidThrough: moisActuel(),
      },
    ]);
  };

  // Effacement complet (bouton dans Réglages)
  const effacerDonnees = async () => {
    try { await window.storage.delete(STORAGE_KEY); } catch (e) { /* clé déjà absente */ }
    setTransactions(TX_DEMO);
    setSalaires({ s1: 0, s2: 0 });
    setDettes(DETTES_DEMO);
    setPinHash(null);
    setVerrouille(false);
    echeancesTraitees.current = true; // pas de re-traitement après reset
    setEtatFiscal({ regime: "IS", beneficeSASU: 18400, caServices: 6850, caMarchandises: 0, params: { ...DEFAUTS_FR } });
    setBourseCapitalActuel(4200);
    setBourseVersement(300);
    setBourseTaux(0.07);
    setBourseHorizon(10);
    setLang("fr");
    setDevise("EUR");
  };
  const ajouterFlux = (type, montant, label, categorie) => {
    setTransactions((txs) => [
      ...txs,
      {
        id: Date.now(),
        type, // "encaissement" | "depense"
        categorie: type === "depense" ? categorie : undefined, // "ope" | "remu"
        label:
          label ||
          (type === "depense"
            ? lang === "fr" ? "Dépense" : "Expense"
            : lang === "fr" ? "Encaissement" : "Income"),
        montant,
        date: new Date().toISOString().slice(0, 10),
        initial: false,
      },
    ]);
  };

  // ---- Agrégats dérivés — une seule source de vérité ----
  const agregats = useMemo(() => {
    const encaissements = transactions
      .filter((tx) => tx.type !== "depense")
      .reduce((s, tx) => s + tx.montant, 0);
    const depensesOpe = transactions
      .filter((tx) => tx.type === "depense" && tx.categorie === "ope")
      .reduce((s, tx) => s + tx.montant, 0);
    const depensesPerso = transactions
      .filter((tx) => tx.type === "depense" && tx.categorie === "remu")
      .reduce((s, tx) => s + tx.montant, 0);
    const totalSalaires = (salaires.s1 || 0) + (salaires.s2 || 0);

    // Salaires : 100 % dans la rémunération, hors cascade.
    // Dépenses perso : soustraites de la rémunération. Dépenses opé : de l'enveloppe Opérations.
    const remuneration = encaissements * 0.5 + totalSalaires - depensesPerso;
    const enveloppeOpe = encaissements * 0.3 - depensesOpe;

    // Solde brut = solde initial (qui reflète déjà les flux de démo `initial`)
    // + nouveaux flux de la session (encaissements +, dépenses −) + salaires nets
    const delta = transactions
      .filter((tx) => !tx.initial)
      .reduce((s, tx) => s + (tx.type === "depense" ? -tx.montant : tx.montant), 0);
    const soldeBrut = SOLDE_INITIAL + delta + totalSalaires;

    // Engagement mensuel des passifs actifs — visible sur la Trésorerie
    const totalMensualites = dettes
      .filter((d) => d.capital > 0)
      .reduce((s, d) => s + d.mensualite, 0);

    return { encaissements, depensesOpe, depensesPerso, totalSalaires, remuneration, enveloppeOpe, soldeBrut, totalMensualites };
  }, [transactions, salaires, dettes]);

  const provisions = useMemo(() => calculProvisionsEtat(etatFiscal), [etatFiscal]);

  // ---- i18n & devise ----
  const t = (key) => STRINGS[lang][key] ?? key;
  const { code, locale } = DEVISES[devise];
  const fmt = (n, dec = 2) =>
    n.toLocaleString(locale, { style: "currency", currency: code, minimumFractionDigits: dec, maximumFractionDigits: dec });
  const pctFmt = (n) => (n * 100).toLocaleString(locale, { maximumFractionDigits: 2 }) + " %";

  const commun = { fmt, t, lang, qonto, revolut, wise, traderepublic };
  const verifierPin = async (pin) => (await hasherPin(pin)) === pinHash;

  // Splash pendant la lecture de la sauvegarde — évite un flash de données par défaut
  if (!pret) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ background: T.bg }}>
        <div className="flex flex-col items-center gap-4">
          <div
            className="num flex items-center justify-center glow"
            style={{
              width: 56, height: 56, borderRadius: 99, background: goldGrad,
              color: T.surface, fontWeight: 700, fontSize: 18,
              animation: "pulseGlow 1.6s ease-in-out infinite",
            }}
          >
            HT
          </div>
          <p style={{ fontSize: 12, color: T.txtLow, fontFamily: "'Inter', sans-serif" }}>
            {STRINGS[lang].chargement}
          </p>
        </div>
        <style>{`@keyframes pulseGlow { 0%,100% { opacity:.55 } 50% { opacity:1 } }`}</style>
      </div>
    );
  }

  // Verrouillage au démarrage : rien ne s'affiche tant que le PIN n'est pas validé
  if (verrouille) {
    return (
      <EcranPin
        mode="saisir"
        t={t}
        verifier={verifierPin}
        onSuccess={() => setVerrouille(false)}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex justify-center" style={{ background: T.bg, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');
        .num { font-family: 'Space Grotesk', sans-serif; font-variant-numeric: tabular-nums; }
        @keyframes pulseGlow { 0%,100% { opacity:.55 } 50% { opacity:.9 } }
        @keyframes shine { 0% { background-position: -200% center } 100% { background-position: 200% center } }
        @keyframes popIn { 0% { transform: scale(.85); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .glow, .anim { animation: none !important; } }
        input[type=range] { -webkit-appearance: none; appearance: none; height: 4px; border-radius: 99px; background: #1E2230; outline: none; width: 100%; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; border-radius: 99px; background: linear-gradient(135deg,#F0D27B,#B9902F); cursor: pointer; border: 2px solid #0A0B10; }
        input[type=number]::-webkit-outer-spin-button, input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
      `}</style>

      <div className="w-full relative flex flex-col" style={{ maxWidth: 420, minHeight: "100vh", background: T.surface }}>
        {ecran === "accueil" && (
          <EcranAccueil
            {...commun}
            naviguer={setEcran}
            provisions={provisions}
            agregats={agregats}
            transactions={transactions}
            salaires={salaires}
            setSalaires={setSalaires}
            ouvrirEnc={() => setModalEnc("encaissement")}
            ouvrirDep={() => setModalEnc("depense")}
          />
        )}
        {ecran === "fiscalite" && (
          <EcranFiscalite
            {...commun}
            retour={() => setEcran("accueil")}
            naviguer={setEcran}
            etat={etatFiscal}
            setEtat={setEtatFiscal}
            provisions={provisions}
            pctFmt={pctFmt}
          />
        )}
        {ecran === "reglages" && (
          <EcranReglages
            {...commun}
            retour={() => setEcran("fiscalite")}
            etat={etatFiscal}
            setEtat={setEtatFiscal}
            lang={lang} setLang={setLang}
            devise={devise} setDevise={setDevise}
            effacerDonnees={effacerDonnees}
            pinActif={!!pinHash}
            ouvrirPin={setPinOverlay}
          />
        )}

        {/* Overlay PIN depuis les Réglages : création ou suppression */}
        {pinOverlay === "creer" && (
          <EcranPin
            mode="creer" t={t}
            fermer={() => setPinOverlay(null)}
            onSuccess={async (pin) => {
              setPinHash(await hasherPin(pin));
              setPinOverlay(null);
            }}
          />
        )}
        {pinOverlay === "supprimer" && (
          <EcranPin
            mode="saisir" t={t}
            fermer={() => setPinOverlay(null)}
            verifier={verifierPin}
            onSuccess={() => { setPinHash(null); setPinOverlay(null); }}
          />
        )}
        {ecran === "murabaha" && (
          <EcranMurabaha
            {...commun}
            retour={() => setEcran("accueil")}
            locale={lang === "fr" ? "fr-FR" : "en-GB"}
            dettes={dettes}
            ajouterDette={ajouterDette}
            avancerMoisDemo={avancerMoisDemo}
          />
        )}
        {ecran === "famille" && <EcranFamille {...commun} retour={() => setEcran("accueil")} />}
        {ecran === "bourse" && (
          <EcranBourse
            {...commun}
            retour={() => setEcran("accueil")}
            capitalActuel={bourseCapitalActuel}
            versement={bourseVersement}
            setVersement={setBourseVersement}
            tauxAnnuel={bourseTaux}
            setTauxAnnuel={setBourseTaux}
            horizonAns={bourseHorizon}
            setHorizonAns={setBourseHorizon}
          />
        )}

        {/* MODAL FLUX (encaissement ou dépense) — accessible partout */}
        {modalEnc && (
          <ModalFlux
            modeInitial={modalEnc}
            fermer={() => setModalEnc(false)}
            ajouter={ajouterFlux}
            fmt={fmt} t={t}
          />
        )}

        {/* NAV BASSE */}
        <nav className="fixed bottom-0 left-1/2 flex items-center justify-around"
          style={{
            transform: "translateX(-50%)", width: "100%", maxWidth: 420,
            padding: "10px 18px 22px",
            background: "linear-gradient(180deg, rgba(10,11,16,0) 0%, #0A0B10 30%)", zIndex: 40,
          }}>
          <div className="flex items-center justify-around w-full"
            style={{
              background: "rgba(18,20,29,0.92)", backdropFilter: "blur(14px)",
              border: `1px solid ${T.border}`, borderRadius: 22, padding: "10px 14px",
            }}>
            {[
              { icon: Home, dest: "accueil", label: t("accueil") },
              { icon: Scale, dest: "fiscalite", label: t("fiscalite") },
              { icon: Plus, fab: true, label: t("encaisser") },
              { icon: Landmark, dest: "murabaha", label: t("immobilier") },
              { icon: HeartHandshake, dest: "famille", label: t("famille") },
            ].map(({ icon: Icon, dest, fab, label }) =>
              fab ? (
                <button key={label} aria-label={label}
                  onClick={() => setModalEnc("encaissement")}
                  className="flex items-center justify-center transition-transform active:scale-90"
                  style={{ width: 46, height: 46, borderRadius: 16, background: goldGrad, boxShadow: "0 6px 20px rgba(232,197,95,0.35)" }}>
                  <Icon size={20} color={T.surface} strokeWidth={2.5} />
                </button>
              ) : (
                <button key={label} aria-label={label}
                  onClick={() => setEcran(dest)}
                  className="flex items-center justify-center"
                  style={{ width: 42, height: 42 }}>
                  <Icon size={19} color={ecran === dest ? T.gold : T.txtGhost} />
                </button>
              )
            )}
          </div>
        </nav>
      </div>
    </div>
  );
}
