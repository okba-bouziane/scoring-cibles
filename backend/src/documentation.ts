import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function documenterApi(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle("Scoring de cibles d'acquisition")
    .setDescription(
      'Cliquez sur « Authorize » et saisissez `jeton-horus` ou `jeton-strong`. ' +
        "Chaque jeton ne donne accès qu'aux cibles de son entité.",
    )
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer' })
    .build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config));
}
