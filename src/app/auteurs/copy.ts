import type { Locale } from "@/lib/preferences";

export function authorCopy(locale: Locale) {
  return locale === "fr" ? {
    portal: "Espace auteurs", intro: "Propose un article pour le blog. Une fois validé, il sera publié sous ton nom.",
    register: "Créer un compte auteur", signIn: "Se connecter", signOut: "Se déconnecter", busy: "En cours…",
    name: "Nom affiché", email: "Adresse e-mail", password: "Mot de passe", passwordHint: "Au moins 12 caractères, dans la limite de 72 octets.",
    loginFailed: "Connexion impossible. Vérifie ton adresse et ton mot de passe.",
    invalidAccount: "Vérifie le nom, l’adresse e-mail et la longueur du mot de passe.",
    accountExists: "Cette adresse ne peut pas servir à créer un compte. Si tu es déjà auteur, connecte-toi.",
    limited: "Trop de tentatives. Réessaie plus tard.", error: "Une erreur est survenue. Réessaie dans un instant.",
    myArticles: "Mes articles", newArticle: "Écrire un article", editArticle: "Modifier l’article", back: "Mes articles",
    noArticles: "Tu n’as encore aucun article.", title: "Titre", excerpt: "Résumé", content: "Article (Markdown)", tags: "Mots-clés séparés par des virgules",
    draft: "Enregistrer le brouillon", submit: "Soumettre à validation", saving: "Enregistrement…",
    saved: "Brouillon enregistré.", submitted: "Article soumis à validation.", unavailable: "Cet article ne peut plus être modifié.",
    incomplete: "Pour soumettre l’article, ajoute un titre, un résumé d’au moins 10 caractères et un texte d’au moins 20 caractères. Limite chaque mot-clé à 30 caractères.",
    invalid: "Vérifie le titre et la longueur des champs.", feedback: "Retour de la modération", viewArticle: "Voir l’article publié",
    state: { DRAFT: "Brouillon", PENDING: "En attente de validation", REJECTED: "À retravailler", APPROVED: "Approuvé" },
  } : {
    portal: "Author workspace", intro: "Submit an article for the blog. Once approved, it will be published under your name.",
    register: "Create an author account", signIn: "Sign in", signOut: "Sign out", busy: "Please wait…",
    name: "Display name", email: "Email address", password: "Password", passwordHint: "At least 12 characters and no more than 72 bytes.",
    loginFailed: "Could not sign in. Check your email address and password.",
    invalidAccount: "Check your name, email address and password length.",
    accountExists: "This address cannot be used to register. If you already have an author account, sign in.",
    limited: "Too many attempts. Try again later.", error: "Something went wrong. Try again shortly.",
    myArticles: "My articles", newArticle: "Write an article", editArticle: "Edit article", back: "My articles",
    noArticles: "You haven’t written any articles yet.", title: "Title", excerpt: "Summary", content: "Article (Markdown)", tags: "Comma-separated tags",
    draft: "Save draft", submit: "Submit for review", saving: "Saving…",
    saved: "Draft saved.", submitted: "Article submitted for review.", unavailable: "This article can no longer be edited.",
    incomplete: "Add a title, a summary of at least 10 characters and an article of at least 20 characters. Keep each tag within 30 characters.",
    invalid: "Check the title and field lengths.", feedback: "Review feedback", viewArticle: "View published article",
    state: { DRAFT: "Draft", PENDING: "Awaiting review", REJECTED: "Changes requested", APPROVED: "Approved" },
  };
}
