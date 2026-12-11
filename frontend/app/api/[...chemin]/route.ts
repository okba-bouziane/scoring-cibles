import type { NextRequest } from 'next/server';

/**
 * Relaie /api/* vers le backend. L'adresse est lue à l'exécution, ce qui permet de construire
 * l'image une fois et de la lancer avec Docker comme en local.
 */
async function relayer(
  requete: NextRequest,
  { params }: { params: Promise<{ chemin: string[] }> },
) {
  const backend = process.env.BACKEND_URL ?? 'http://localhost:3001';
  const { chemin } = await params;
  const cible = new URL(`/api/${chemin.map(encodeURIComponent).join('/')}`, backend);
  cible.search = requete.nextUrl.search;

  const entetes = new Headers();
  for (const nom of ['authorization', 'content-type', 'accept']) {
    const valeur = requete.headers.get(nom);
    if (valeur) entetes.set(nom, valeur);
  }

  try {
    const reponse = await fetch(cible, {
      method: requete.method,
      headers: entetes,
      body: ['GET', 'HEAD'].includes(requete.method) ? undefined : await requete.arrayBuffer(),
      cache: 'no-store',
    });
    return new Response(reponse.body, {
      status: reponse.status,
      headers: { 'content-type': reponse.headers.get('content-type') ?? 'application/json' },
    });
  } catch {
    return Response.json({ message: "L'API ne répond pas" }, { status: 502 });
  }
}

export { relayer as GET, relayer as POST, relayer as PATCH };
