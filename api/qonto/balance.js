// Vercel Serverless Function — GET /api/qonto/balance
// Interroge l'API Qonto côté serveur (jamais côté client) et renvoie
// uniquement le solde du compte bancaire principal actif.
//
// Variables d'environnement requises (à définir dans Vercel > Settings > Environment Variables) :
//   QONTO_LOGIN       = identifiant/slug de l'organisation Qonto (ex: mansa-holding-1234)
//   QONTO_SECRET_KEY  = clé secrète générée dans Qonto > Intégrations et partenariats > Clé API

export default async function handler(req, res) {
  const { QONTO_LOGIN, QONTO_SECRET_KEY } = process.env;

  if (!QONTO_LOGIN || !QONTO_SECRET_KEY) {
    return res.status(500).json({
      error: "missing_credentials",
      detail: "QONTO_LOGIN ou QONTO_SECRET_KEY absent des variables d'environnement Vercel.",
    });
  }

  try {
    const response = await fetch("https://thirdparty.qonto.com/v2/organization", {
      headers: {
        Authorization: `${QONTO_LOGIN}:${QONTO_SECRET_KEY}`,
      },
    });

    if (!response.ok) {
      const body = await response.text();
      return res.status(response.status).json({
        error: "qonto_api_error",
        status: response.status,
        detail: body.slice(0, 300),
      });
    }

    const data = await response.json();
    const accounts = data?.organization?.bank_accounts || [];

    // Priorité au compte principal actif, sinon premier compte actif, sinon le premier disponible.
    const account =
      accounts.find((a) => a.main && a.status === "active") ||
      accounts.find((a) => a.status === "active") ||
      accounts[0];

    if (!account) {
      return res.status(404).json({ error: "no_bank_account", detail: "Aucun compte bancaire trouvé pour cette organisation." });
    }

    // Chercher le compte "Aide et subventions" (compte courant d'associé)
    const aidesAccount = accounts.find((a) =>
      a.name && (a.name.toLowerCase().includes("aide") || a.name.toLowerCase().includes("subvention"))
    );

    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      balance: account.balance,
      balanceAides: aidesAccount?.balance || 0,
      authorizedBalance: account.authorized_balance,
      currency: account.currency,
      accountName: account.name,
      accountNameAides: aidesAccount?.name || "Aide et subventions",
      iban: account.iban ? `••••${String(account.iban).slice(-4)}` : null,
      updatedAt: account.updated_at,
    });
  } catch (err) {
    return res.status(502).json({ error: "network_error", detail: String(err?.message || err) });
  }
}
