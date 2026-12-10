import { existsSync, readFileSync } from 'node:fs';
import tls from 'node:tls';
import { Logger } from '@nestjs/common';

// GigaChat подписан корневым сертификатом Минцифры (Russian Trusted Root CA),
// которого нет в стандартном наборе Node. Без него любой запрос к GigaChat
// падает с SELF_SIGNED_CERT_IN_CHAIN. Сертификат добавляется к стандартным,
// а не заменяет их, поэтому остальные сайты проверяются как обычно.
// Путь можно переопределить переменной EXTRA_CA_CERTS.
const DEFAULT_PATH = 'certs/russian_trusted_root_ca.pem';

export function trustExtraCertificates() {
  const path = process.env.EXTRA_CA_CERTS || DEFAULT_PATH;
  if (!existsSync(path)) {
    new Logger('ExtraCA').warn(
      `Сертификат ${path} не найден — запросы к GigaChat не пройдут проверку TLS`,
    );
    return;
  }
  tls.setDefaultCACertificates([
    ...tls.getCACertificates('default'),
    readFileSync(path, 'utf8'),
  ]);
}
