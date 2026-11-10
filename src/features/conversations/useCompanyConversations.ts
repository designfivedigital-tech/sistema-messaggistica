import { useQuery } from "@tanstack/react-query";

import { supabase } from "../../lib/supabase";
import type {
  CompanyConversation,
  ConversationStatus,
} from "./types";

type CompanyConversationRow = {
  id: string;
  customer_id: string;
  status: ConversationStatus;

  is_favorite: boolean;
  archived_at: string | null;

  created_at: string;
  updated_at: string;

  customer_display_name: string | null;
  customer_email: string | null;
  customer_avatar_url: string | null;
  customer_website_url: string | null;

  last_message_body: string | null;
  last_message_created_at: string | null;
  last_message_sender_id: string | null;

  unread_count: number | string | null;
};

type CustomerEmailRow = {
  customer_id: string;
  email: string | null;
};

/*
 * Le email stanno in auth.users: le recupera una
 * funzione dedicata. Un suo errore non deve
 * bloccare l'elenco delle conversazioni.
 */
async function getCustomerEmails(): Promise<
  Map<string, string>
> {
  const { data, error } = await supabase.rpc(
    "get_company_customer_emails",
  );

  if (error) {
    console.error(
      "Errore recupero email clienti:",
      error,
    );

    return new Map();
  }

  const emails = new Map<string, string>();

  for (const row of (data as CustomerEmailRow[] | null) ??
    []) {
    if (row.email) {
      emails.set(row.customer_id, row.email);
    }
  }

  return emails;
}

async function getCompanyConversations(): Promise<
  CompanyConversation[]
> {
  const [{ data, error }, customerEmails] =
    await Promise.all([
      supabase.rpc("get_company_conversations"),
      getCustomerEmails(),
    ]);

  if (error) {
    console.error(
      "Errore recupero conversazioni aziendali:",
      error,
    );

    throw error;
  }

  const rows =
    (data as CompanyConversationRow[] | null) ?? [];

  return rows.map(
    (row): CompanyConversation => ({
      id: row.id,
      customer_id: row.customer_id,
      status: row.status,

      is_favorite: row.is_favorite ?? false,
      archived_at: row.archived_at ?? null,

      created_at: row.created_at,
      updated_at: row.updated_at,

      customer: {
      id: row.customer_id,
      display_name:
        row.customer_display_name ??
        "Cliente",
      email:
        row.customer_email ??
        customerEmails.get(row.customer_id) ??
        null,
      avatar_url:
        row.customer_avatar_url ?? null,
      website_url:
        row.customer_website_url ?? null,
    },

      last_message_body:
        row.last_message_body ?? null,

      last_message_created_at:
        row.last_message_created_at ?? null,

      last_message_sender_id:
        row.last_message_sender_id ?? null,

      unread_count: Number(
        row.unread_count ?? 0,
      ),
    }),
  );
}

export function useCompanyConversations() {
  return useQuery({
    queryKey: ["company-conversations"],
    queryFn: getCompanyConversations,
    staleTime: 10_000,
    retry: 1,
  });
}