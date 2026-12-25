// Where players reach support. Both are placeholders until the client gives the real email address and
// WhatsApp number. The WhatsApp number is written with the country code and no "+", as wa.me links need it.
export const SUPPORT_EMAIL = 'support@baazigar11.dev';
export const SUPPORT_WHATSAPP = '910000000000';

export const supportEmailLink = (subject = 'Baazigar11 support') =>
  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;

export const supportWhatsAppLink = (message = 'Hi, I need help with Baazigar11.') =>
  `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(message)}`;
