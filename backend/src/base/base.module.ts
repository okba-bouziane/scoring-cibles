import { TypeOrmModule } from '@nestjs/typeorm';
import { CreationSchema1765411200000 } from './1765411200000-creation-schema.js';
import { AjoutIndisponibles1765450000000 } from './1765450000000-ajout-indisponibles.js';

export const BaseModule = TypeOrmModule.forRootAsync({
  useFactory: () => {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("La variable d'environnement DATABASE_URL est obligatoire");
    return {
      type: 'postgres' as const,
      url,
      autoLoadEntities: true,
      synchronize: false,
      migrations: [CreationSchema1765411200000, AjoutIndisponibles1765450000000],
      migrationsRun: true,
    };
  },
});
