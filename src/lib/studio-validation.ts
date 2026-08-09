import type { Client, Invoice, LineItem, Offer } from '../types';

export type StudioValidation = {
  messages: string[];
  needsClient: boolean;
  needsLineItems: boolean;
};

export function validateStudioDocument(
  client: Client | undefined,
  items: LineItem[] | undefined
): StudioValidation {
  const messages: string[] = [];
  const needsClient = !client;
  const needsLineItems =
    !items?.length || items.every((i) => !i.description.trim());

  if (needsClient) {
    messages.push('Add or select a client — the PDF must show who you are billing.');
  }
  if (needsLineItems) {
    messages.push('Add at least one line item with a description.');
  }

  return { messages, needsClient, needsLineItems };
}

export function validateInvoiceDraft(
  client: Client | undefined,
  invoice: Invoice | null
): StudioValidation {
  return validateStudioDocument(client, invoice?.items);
}

export function validateOfferDraft(
  client: Client | undefined,
  offer: Offer | null
): StudioValidation {
  return validateStudioDocument(client, offer?.items);
}
