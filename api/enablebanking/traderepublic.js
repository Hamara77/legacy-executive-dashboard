// Vercel Serverless Function — GET /api/enablebanking/traderepublic
// Interroge l'API Enable Banking pour récupérer le solde Trade Republic

export default async function handler(req, res) {
  const { ENABLE_BANKING_CLIENT_ID, ENABLE_BANKING_CLIENT_SECRET, ENABLE_BANKING_TRADEREPUBLIC_ACCESS_TOKEN } = process.env;

  if (!ENABLE_BANKING_CLIENT_ID || !ENABLE_BANKING_CLIENT_SECRET || !ENABLE_BANKING_TRADEREPUBLIC_ACCESS_TOKEN) {
    return res.status(500).json({
      error: "missing_credentials",
      detail: "Enable Banking credentials manquants dans les variables d'environnement Vercel.",
    });
  }

  try {
    const accountsResponse = await fetch("https://api.enablebanking.com/v1/accounts", {
      headers: {
        Authorization: `Bearer ${ENABLE_BANKING_TRADEREPUBLIC_ACCESS_TOKEN}`,
        "Accept": "application/json",
      },
    });

    if (!accountsResponse.ok) {
      const body = await accountsResponse.text();
      return res.status(accountsResponse.status).json({
        error: "enablebanking_api_error",
        status: accountsResponse.status,
        detail: body.slice(0, 300),
      });
    }

    const accountsData = await accountsResponse.json();
    const accounts = accountsData?.accounts || [];

    if (accounts.length === 0) {
      return res.status(404).json({
        error: "no_bank_account",
        detail: "Aucun compte Trade Republic trouvé."
      });
    }

    const account = accounts[0];

    const balanceResponse = await fetch(`https://api.enablebanking.com/v1/accounts/${account.id}/balances`, {
      headers: {
        Authorization: `Bearer ${ENABLE_BANKING_TRADEREPUBLIC_ACCESS_TOKEN}`,
        "Accept": "application/json",
      },
    });

    if (!balanceResponse.ok) {
      const body = await balanceResponse.text();
      return res.status(balanceResponse.status).json({
        error: "enablebanking_balance_error",
        status: balanceResponse.status,
        detail: body.slice(0, 300),
      });
    }

    const balanceData = await balanceResponse.json();
    const balance = balanceData?.balances?.[0]?.balanceAmount?.amount || 0;

    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      balance: parseFloat(balance),
      currency: balanceData?.balances?.[0]?.balanceAmount?.currency || "EUR",
      accountName: account.name || "Trade Republic",
      accountId: account.id,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(502).json({
      error: "network_error",
      detail: String(err?.message || err)
    });
  }
}
