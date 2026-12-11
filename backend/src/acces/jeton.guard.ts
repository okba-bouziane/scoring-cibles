import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { UTILISATEURS, type Utilisateur } from './utilisateurs.js';

type RequeteIdentifiee = Request & { utilisateur?: Utilisateur };

/** Appliqué à toutes les routes : une nouvelle route est protégée sans rien ajouter. */
@Injectable()
export class JetonGuard implements CanActivate {
  canActivate(contexte: ExecutionContext): boolean {
    const requete = contexte.switchToHttp().getRequest<RequeteIdentifiee>();
    const jeton = /^Bearer (.+)$/i.exec(requete.headers.authorization ?? '')?.[1];
    const utilisateur = jeton && UTILISATEURS.get(jeton);
    if (!utilisateur) throw new UnauthorizedException('Jeton absent ou inconnu');
    requete.utilisateur = utilisateur;
    return true;
  }
}

/** Entité de l'utilisateur identifié par le jeton, jamais une valeur envoyée par le client. */
export const EntiteCourante = createParamDecorator(
  (_: unknown, contexte: ExecutionContext): string => {
    const { utilisateur } = contexte.switchToHttp().getRequest<RequeteIdentifiee>();
    if (!utilisateur) throw new UnauthorizedException();
    return utilisateur.entite;
  },
);
