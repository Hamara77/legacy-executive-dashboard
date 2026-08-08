# Legacy Executive Dashboard — v0.8 (PWA)

Cockpit financier & patrimonial : Profit First, fiscalité au réel (IS/IR),
passifs sans intérêt (qard hasan / Murabaha), code PIN, FR/EN, EUR/USD/GBP.

## 🚀 Déployer sur Vercel (10 minutes)

### Option A — Via GitHub (recommandé : mises à jour faciles)
1. Va sur github.com → "New repository" → nomme-le `legacy-dashboard` (privé)
2. "Uploading an existing file" → glisse TOUT le contenu de ce dossier
   (sauf node_modules et dist s'ils existent) → Commit
3. Va sur vercel.com → "Add New… > Project" → importe le repo `legacy-dashboard`
4. Vercel détecte Vite automatiquement → clique "Deploy"
5. 2 minutes plus tard : ton URL `https://legacy-dashboard-xxx.vercel.app`

### Option B — Via le terminal (si Node.js est installé sur ton ordinateur)
```bash
cd legacy-dashboard
npm install
npx vercel        # connexion à ton compte, puis déploiement
npx vercel --prod # URL de production
```

## 📱 Installer sur ton téléphone
1. Ouvre l'URL Vercel dans **Safari** (iPhone) ou **Chrome** (Android)
2. iPhone : bouton Partager → "Sur l'écran d'accueil"
   Android : menu ⋮ → "Ajouter à l'écran d'accueil" / "Installer l'application"
3. L'icône dorée HT apparaît → l'app s'ouvre en plein écran, code PIN au lancement

## 💾 Données
Stockées dans le navigateur du téléphone (localStorage) : elles survivent
aux fermetures et redémarrages. ⚠️ Supprimer les données du navigateur ou
désinstaller la PWA efface tout. Pas de synchronisation entre appareils —
cela viendra avec le backend de production.

## 🧪 Tester en local
```bash
npm install
npm run dev   # http://localhost:5173
```
