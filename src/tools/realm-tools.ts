/**
 * Additional realm management tools (export, SAML certs, SPIs)
 */

import type { KeycloakService } from '../services/keycloak.js';
import type { ServerConfig } from '../types/index.js';
import { logger } from '../utils/logger.js';
import {
  exportRealmSchema,
  checkSamlCertificatesSchema,
  listRealmSpisSchema,
} from '../schemas/index.js';

/**
 * Export realm configuration
 */
export async function exportRealm(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = exportRealmSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Exporting realm: ${validated.realm}`);

  const client = keycloak.getClient();

  // Note: The Keycloak Admin Client may not have direct export support
  // We'll export the realm representation which can be imported later
  const realm = await client.realms.findOne({ realm: validated.realm });

  if (!realm) {
    throw new Error(`Realm not found: ${validated.realm}`);
  }

  const exportData: any = { ...realm };

  // Include users if requested (note: this may be slow for large user bases)
  if (validated.includeUsers) {
    logger.warn('Including users in export - this may take a while for large user bases');
    const users = await client.users.find({ max: 10000 });
    exportData.users = users;
  }

  // Include clients if requested
  if (validated.includeClients) {
    const clients = await client.clients.find();
    exportData.clients = clients;
  }

  // Include groups if requested
  if (validated.includeGroups) {
    const groups = await client.groups.find({ briefRepresentation: false });
    exportData.groups = groups;
  }

  // Include roles if requested
  if (validated.includeRoles) {
    const realmRoles = await client.roles.find();
    exportData.roles = { realm: realmRoles };

    // Also get client roles if clients are included
    if (validated.includeClients && exportData.clients) {
      const clientRoles: any = {};
      for (const c of exportData.clients) {
        if (c.id) {
          const roles = await client.clients.listRoles({ id: c.id });
          if (roles.length > 0) {
            clientRoles[c.clientId || c.id] = roles;
          }
        }
      }
      exportData.roles.client = clientRoles;
    }
  }

  logger.info('Realm export completed');

  return {
    realm: validated.realm,
    exportOptions: {
      includeUsers: validated.includeUsers,
      includeClients: validated.includeClients,
      includeGroups: validated.includeGroups,
      includeRoles: validated.includeRoles,
    },
    exportData,
  };
}

/**
 * Check SAML certificates for expiration
 */
export async function checkSamlCertificates(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = checkSamlCertificatesSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Checking SAML certificates for realm: ${validated.realm}`);

  const client = keycloak.getClient();
  const realm = await client.realms.findOne({ realm: validated.realm });

  if (!realm) {
    throw new Error(`Realm not found: ${validated.realm}`);
  }

  const certificates: any[] = [];
  const now = Date.now();
  const warnThreshold = now + (validated.warnDays * 24 * 60 * 60 * 1000);

  // Check realm keys (this is where active SAML signing certificates are stored)
  try {
    const keys = await client.realms.getKeys({ realm: validated.realm });

    if (keys.keys) {
      for (const key of keys.keys) {
        // Look for SAML signing keys (algorithm: RS256, use: SIG)
        if (key.algorithm === 'RS256' && key.use === 'SIG' && key.certificate) {
          try {
            const certInfo = await parseCertificateInfo(key.certificate);

            certificates.push({
              type: 'realm-saml-signing-key',
              keyId: key.kid,
              providerId: key.providerId,
              providerPriority: key.providerPriority,
              algorithm: key.algorithm,
              use: key.use,
              status: key.status,
              ...certInfo,
              willExpireSoon: certInfo.expiryDate && certInfo.expiryDate < warnThreshold,
              isExpired: certInfo.expiryDate && certInfo.expiryDate < now,
            });
          } catch (error) {
            logger.warn(`Failed to parse realm key certificate: ${key.kid}`);
          }
        }

        // Also check for RSA-generated SAML keys (some Keycloak versions use rsa-generated)
        if ((key.algorithm === 'RSA' || key.type === 'RSA') && key.certificate) {
          try {
            const certInfo = await parseCertificateInfo(key.certificate);

            certificates.push({
              type: 'realm-rsa-key',
              keyId: key.kid,
              providerId: key.providerId,
              providerPriority: key.providerPriority,
              algorithm: key.algorithm || key.type,
              use: key.use,
              status: key.status,
              ...certInfo,
              willExpireSoon: certInfo.expiryDate && certInfo.expiryDate < warnThreshold,
              isExpired: certInfo.expiryDate && certInfo.expiryDate < now,
            });
          } catch (error) {
            logger.warn(`Failed to parse realm RSA key certificate: ${key.kid}`);
          }
        }
      }
    }
  } catch (error) {
    logger.warn('Failed to fetch realm keys:', error);
  }

  // Check realm-level SAML certificate attributes (legacy/additional)
  if (realm.attributes?.['samlSigningCertificate']) {
    try {
      const certPem = realm.attributes['samlSigningCertificate'] as any;
      const certInfo = await parseCertificateInfo(certPem);

      certificates.push({
        type: 'realm-saml-signing-attribute',
        ...certInfo,
        willExpireSoon: certInfo.expiryDate && certInfo.expiryDate < warnThreshold,
        isExpired: certInfo.expiryDate && certInfo.expiryDate < now,
      });
    } catch (error) {
      logger.warn('Failed to parse realm SAML signing certificate attribute');
    }
  }

  // Check SAML encryption certificate
  if (realm.attributes?.['samlEncryptionCertificate']) {
    try {
      const certPem = realm.attributes['samlEncryptionCertificate'] as any;
      const certInfo = await parseCertificateInfo(certPem);

      certificates.push({
        type: 'realm-saml-encryption-attribute',
        ...certInfo,
        willExpireSoon: certInfo.expiryDate && certInfo.expiryDate < warnThreshold,
        isExpired: certInfo.expiryDate && certInfo.expiryDate < now,
      });
    } catch (error) {
      logger.warn('Failed to parse realm SAML encryption certificate attribute');
    }
  }

  // Check SAML clients for their certificates
  const clients = await client.clients.find();
  const samlClients = clients.filter(c => c.protocol === 'saml');

  for (const samlClient of samlClients) {
    if (samlClient.attributes?.['saml.signing.certificate']) {
      try {
        const certPem = samlClient.attributes['saml.signing.certificate'];
        const certInfo = await parseCertificateInfo(certPem);

        certificates.push({
          type: 'client-saml-signing',
          clientId: samlClient.clientId,
          ...certInfo,
          willExpireSoon: certInfo.expiryDate && certInfo.expiryDate < warnThreshold,
          isExpired: certInfo.expiryDate && certInfo.expiryDate < now,
        });
      } catch (error) {
        logger.warn(`Failed to parse SAML certificate for client: ${samlClient.clientId}`);
      }
    }
  }

  const expiringSoon = certificates.filter(c => c.willExpireSoon && !c.isExpired);
  const expired = certificates.filter(c => c.isExpired);

  return {
    realm: validated.realm,
    warnDays: validated.warnDays,
    totalCertificates: certificates.length,
    expiringSoon: expiringSoon.length,
    expired: expired.length,
    certificates,
    warnings: [
      ...expired.map(c => `EXPIRED: ${c.type} ${c.clientId ? `(${c.clientId})` : ''}`),
      ...expiringSoon.map(c => `Expiring soon: ${c.type} ${c.clientId ? `(${c.clientId})` : ''}`),
    ],
  };
}

/**
 * Parse certificate information using node-forge
 */
async function parseCertificateInfo(certPem: string): Promise<any> {
  try {
    // Dynamic import for node-forge (CommonJS module)
    // Handle CommonJS default export in ESM context
    const forgeModule: any = await import('node-forge');
    const forge = forgeModule.default || forgeModule;

    // Ensure certificate has proper PEM headers
    let cleanCert = certPem.trim();

    // Handle certificates that may not have PEM headers
    if (!cleanCert.includes('BEGIN CERTIFICATE')) {
      cleanCert = `-----BEGIN CERTIFICATE-----\n${cleanCert}\n-----END CERTIFICATE-----`;
    }

    // Parse the certificate using node-forge
    const cert = forge.pki.certificateFromPem(cleanCert);

    // Extract subject information
    const subjectAttrs = cert.subject.attributes;
    const subject = subjectAttrs
      .map((attr: any) => `${attr.shortName}=${attr.value}`)
      .join(', ');

    // Extract issuer information
    const issuerAttrs = cert.issuer.attributes;
    const issuer = issuerAttrs
      .map((attr: any) => `${attr.shortName}=${attr.value}`)
      .join(', ');

    // Get validity dates
    const notBefore = cert.validity.notBefore.getTime();
    const notAfter = cert.validity.notAfter.getTime();

    // Calculate days until expiry
    const now = Date.now();
    const daysUntilExpiry = Math.floor((notAfter - now) / (1000 * 60 * 60 * 24));

    return {
      subject,
      issuer,
      expiryDate: notAfter,
      notBefore,
      serialNumber: cert.serialNumber,
      daysUntilExpiry,
      isValid: now >= notBefore && now <= notAfter,
      formattedExpiry: new Date(notAfter).toISOString(),
      formattedNotBefore: new Date(notBefore).toISOString(),
    };
  } catch (error) {
    logger.warn('Failed to parse certificate:', error);
    return {
      error: 'Failed to parse certificate',
      note: error instanceof Error ? error.message : 'Certificate format may be invalid',
      expiryDate: null,
      notBefore: null,
    };
  }
}

/**
 * List custom SPIs configured in the realm
 */
export async function listRealmSpis(
  keycloak: KeycloakService,
  config: ServerConfig,
  params: unknown
): Promise<any> {
  const validated = listRealmSpisSchema.parse(params);
  keycloak.setRealm(validated.realm);
  await keycloak.ensureAuthenticated();

  logger.info(`Listing custom SPIs for realm: ${validated.realm}`);

  const client = keycloak.getClient();

  // Get server info which contains provider information
  const serverInfo = await client.serverInfo.find();

  const customSpis: any[] = [];

  // Parse through providers to find custom implementations
  if (serverInfo.providers) {
    for (const [spiName, providers] of Object.entries(serverInfo.providers)) {
      const providerList = Array.isArray(providers) ? providers : [providers];

      for (const provider of providerList as any[]) {
        // Look for custom implementations (non-built-in)
        // This is heuristic-based as Keycloak doesn't explicitly mark custom SPIs
        if (provider.id && !isBuiltInProvider(provider.id)) {
          customSpis.push({
            spi: spiName,
            providerId: provider.id,
            order: provider.order,
          });
        }
      }
    }
  }

  // Also check realm-specific component overrides
  const components = await client.components.find({ realm: validated.realm });

  const realmSpecificComponents = components.map(comp => ({
    id: comp.id,
    name: comp.name,
    providerId: comp.providerId,
    providerType: comp.providerType,
    subType: comp.subType,
  }));

  return {
    realm: validated.realm,
    customSpis: {
      count: customSpis.length,
      spis: customSpis,
    },
    realmComponents: {
      count: realmSpecificComponents.length,
      components: realmSpecificComponents,
    },
    note: 'Custom SPI detection is heuristic-based. Review manually for accuracy.',
  };
}

/**
 * Check if a provider is built-in to Keycloak
 */
function isBuiltInProvider(providerId: string): boolean {
  const builtInProviders = [
    'jpa', 'infinispan', 'default', 'base', 'basic', 'fallback',
    'docker', 'ldap', 'kerberos', 'model', 'file', 'theme',
    'freemarker', 'jar', 'module', 'classpath', 'resource',
  ];

  return builtInProviders.some(prefix => providerId.startsWith(prefix));
}
